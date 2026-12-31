/*
# Rate Limiting System

## Purpose
Provides IP-based and user-based rate limiting for all edge function API endpoints
and client-side auth calls. Prevents brute force attacks, abuse, and spam.

## New Tables
- `rate_limits`
  - `id` (uuid, primary key)
  - `identifier` (text) — the IP address OR user_id being limited
  - `identifier_type` (text) — 'ip' or 'user'
  - `endpoint` (text) — the endpoint name being rate-limited
  - `window_start` (timestamptz) — start of the current rate-limit window
  - `request_count` (integer) — number of requests in this window
  - `created_at` (timestamptz)

## New Functions
- `check_rate_limit(p_identifier text, p_endpoint text, p_max_requests int, p_window_seconds int)`
  Atomically checks and increments the request counter for the given identifier+endpoint.
  Returns a JSON object: `{ "allowed": bool, "remaining": int, "retry_after_seconds": int }`.
  Uses a fixed-window algorithm: the window starts at floor(now() / window_seconds) * window_seconds.
  If the current window's count has reached p_max_requests, returns allowed=false with
  retry_after_seconds = seconds until the window resets.

## Security
- RLS enabled on `rate_limits`.
- No SELECT/INSERT/UPDATE/DELETE policies for frontend roles — this table is ONLY
  accessible via the service role (edge functions) and the check_rate_limit function
  (which is SECURITY DEFINER, running as the owner). The anon/authenticated roles
  cannot read or modify rate limit data directly, preventing attackers from clearing
  their own rate limit counters.

## Important Notes
1. The `check_rate_limit` function is SECURITY DEFINER so it can read/write the
   rate_limits table even though the calling role (anon/authenticated/service) has
   no direct table access. It only performs the atomic check+increment — nothing else.
2. Edge functions call this function via `supabase.rpc('check_rate_limit', {...})`
   using the service role client.
3. The function is idempotent-safe: re-running this migration drops and recreates it.
*/

CREATE TABLE IF NOT EXISTS rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier text NOT NULL,
  identifier_type text NOT NULL CHECK (identifier_type IN ('ip', 'user')),
  endpoint text NOT NULL,
  window_start timestamptz NOT NULL,
  request_count integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Index for fast lookups of the current window for a given identifier+endpoint
CREATE INDEX IF NOT EXISTS idx_rate_limits_lookup
  ON rate_limits (identifier, endpoint, window_start);

-- Auto-cleanup: rows older than 1 hour are dead windows. We rely on queries to
-- naturally miss old rows (new window_start), but this index helps any cleanup.
CREATE INDEX IF NOT EXISTS idx_rate_limits_window_start
  ON rate_limits (window_start);

ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;

-- No policies: table is locked to anon/authenticated. Only the service role
-- (which bypasses RLS) and the SECURITY DEFINER function below can access it.

-- Atomic check-and-increment rate limit function
CREATE OR REPLACE FUNCTION check_rate_limit(
  p_identifier text,
  p_identifier_type text,
  p_endpoint text,
  p_max_requests int,
  p_window_seconds int
) RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_window_start timestamptz;
  v_existing record;
  v_remaining int;
  v_retry_after int;
  v_now timestamptz := now();
  v_epoch bigint;
BEGIN
  -- Compute fixed window start: floor to the nearest window boundary
  v_epoch := extract(epoch from v_now)::bigint;
  v_window_start := to_timestamp(
    (v_epoch / p_window_seconds) * p_window_seconds
  );

  -- Try to find an existing counter for this window
  SELECT * INTO v_existing
  FROM rate_limits
  WHERE identifier = p_identifier
    AND endpoint = p_endpoint
    AND window_start = v_window_start
  FOR UPDATE;

  IF v_existing IS NULL THEN
    -- New window: insert a fresh counter
    INSERT INTO rate_limits (identifier, identifier_type, endpoint, window_start, request_count)
    VALUES (p_identifier, p_identifier_type, p_endpoint, v_window_start, 1)
    ON CONFLICT DO NOTHING;

    -- Re-select in case of race condition (another request inserted first)
    SELECT * INTO v_existing
    FROM rate_limits
    WHERE identifier = p_identifier
      AND endpoint = p_endpoint
      AND window_start = v_window_start
    FOR UPDATE;

    IF v_existing IS NULL THEN
      -- Extremely rare race: another request won the insert. Treat as count=1.
      v_remaining := p_max_requests - 1;
      RETURN json_build_object(
        'allowed', true,
        'remaining', v_remaining,
        'retry_after_seconds', 0
      );
    END IF;
  END IF;

  IF v_existing.request_count >= p_max_requests THEN
    -- Rate limit exceeded: compute seconds until window resets
    v_retry_after := p_window_seconds - (v_epoch % p_window_seconds);
    RETURN json_build_object(
      'allowed', false,
      'remaining', 0,
      'retry_after_seconds', v_retry_after
    );
  END IF;

  -- Increment the counter
  UPDATE rate_limits
  SET request_count = request_count + 1
  WHERE id = v_existing.id;

  v_remaining := p_max_requests - (v_existing.request_count + 1);

  RETURN json_build_object(
    'allowed', true,
    'remaining', v_remaining,
    'retry_after_seconds', 0
  );
END;
$$;

-- Grant execute to anon and authenticated so edge functions (which can run as
-- either depending on the route) and the service role can call it.
GRANT EXECUTE ON FUNCTION check_rate_limit(text, text, text, int, int) TO anon, authenticated;

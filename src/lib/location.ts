const COOKIE_NAME = 'kreedanika_loc';
const COOKIE_TTL_DAYS = 30;

export interface UserLocation {
  city?: string;
  region?: string;
  country?: string;
  countryCode?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  ip?: string;
  cachedAt: number;
}

function setCookie(name: string, value: string, days: number): void {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

export function getCachedLocation(): UserLocation | null {
  const raw = getCookie(COOKIE_NAME);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserLocation;
  } catch {
    return null;
  }
}

export async function detectUserLocation(): Promise<UserLocation | null> {
  const cached = getCachedLocation();
  if (cached) return cached;

  try {
    const res = await fetch('https://ipapi.co/json/');
    if (!res.ok) throw new Error('geolocation request failed');
    const data = await res.json();

    const loc: UserLocation = {
      city: data.city,
      region: data.region,
      country: data.country_name,
      countryCode: data.country,
      latitude: data.latitude,
      longitude: data.longitude,
      timezone: data.timezone,
      ip: data.ip,
      cachedAt: Date.now(),
    };

    setCookie(COOKIE_NAME, JSON.stringify(loc), COOKIE_TTL_DAYS);
    return loc;
  } catch {
    try {
      const res = await fetch('https://ipwho.is/');
      if (!res.ok) return null;
      const data = await res.json();
      if (!data.success) return null;

      const loc: UserLocation = {
        city: data.city,
        region: data.region,
        country: data.country,
        countryCode: data.country_code,
        latitude: data.latitude,
        longitude: data.longitude,
        timezone: data.timezone?.id,
        ip: data.ip,
        cachedAt: Date.now(),
      };

      setCookie(COOKIE_NAME, JSON.stringify(loc), COOKIE_TTL_DAYS);
      return loc;
    } catch {
      return null;
    }
  }
}

export function clearLocation(): void {
  document.cookie = `${COOKIE_NAME}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
}

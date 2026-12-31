import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const CLOUD_NAME = Deno.env.get("CLOUDINARY_CLOUD_NAME")!;
const API_KEY = Deno.env.get("CLOUDINARY_API_KEY")!;
const API_SECRET = Deno.env.get("CLOUDINARY_API_SECRET")!;

function isVideoFile(name: string, type: string): boolean {
  if (type.startsWith("video/")) return true;
  const lower = name.toLowerCase();
  return [".mov", ".mp4", ".avi", ".mkv", ".webm", ".flv", ".wmv", ".m4v", ".ogg", ".3gp"].some((ext) => lower.endsWith(ext));
}

async function generateSignature(params: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(params + API_SECRET));
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function uploadToCloudinary(file: File | { data: Uint8Array; name: string; type: string }, folder: string): Promise<{ secure_url: string; public_id: string }> {
  const timestamp = Math.round(Date.now() / 1000);
  const sigHex = await generateSignature(`folder=${folder}&timestamp=${timestamp}`);

  const formData = new FormData();
  if (file instanceof File) {
    formData.append("file", file);
  } else {
    formData.append("file", new Blob([file.data], { type: file.type }), file.name);
  }
  formData.append("api_key", API_KEY);
  formData.append("timestamp", String(timestamp));
  formData.append("signature", sigHex);
  formData.append("folder", folder);

  const fileName = file instanceof File ? file.name : file.name;
  const fileType = file instanceof File ? file.type : file.type;
  const resourceType = isVideoFile(fileName, fileType) ? "video" : "auto";

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Cloudinary upload failed (${res.status}): ${text}`);
  }

  const json = await res.json();
  if (!json.secure_url) throw new Error("Cloudinary response missing secure_url");
  return { secure_url: json.secure_url, public_id: json.public_id };
}

async function deleteFromCloudinary(publicId: string): Promise<void> {
  const timestamp = Math.round(Date.now() / 1000);
  const sigHex = await generateSignature(`public_id=${publicId}&timestamp=${timestamp}`);

  const formData = new FormData();
  formData.append("public_id", publicId);
  formData.append("api_key", API_KEY);
  formData.append("timestamp", String(timestamp));
  formData.append("signature", sigHex);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/destroy`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Cloudinary delete failed (${res.status}): ${text}`);
  }
}

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const contentType = req.headers.get("content-type") || "";

    // JSON body requests: signature, base64 upload, or delete
    if (contentType.includes("application/json")) {
      const body = await req.json();

      if (body.action === "get_signature") {
        const folder = body.folder || "toy-store";
        const timestamp = Math.round(Date.now() / 1000);
        const sigHex = await generateSignature(`folder=${folder}&timestamp=${timestamp}`);
        return jsonResponse({
          signature: sigHex,
          timestamp: String(timestamp),
          api_key: API_KEY,
          cloud_name: CLOUD_NAME,
          folder,
        });
      }

      if (body.action === "delete") {
        if (!body.public_id) return jsonResponse({ error: "No public_id provided" }, 400);
        await deleteFromCloudinary(body.public_id);
        return jsonResponse({ success: true });
      }

      if (body.action === "upload_base64") {
        if (!body.base64_data) return jsonResponse({ error: "No base64_data provided" }, 400);
        const raw = atob(body.base64_data);
        const bytes = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
        const folder = body.folder || "toy-store";
        const result = await uploadToCloudinary(
          { data: bytes, name: body.filename || "upload.mov", type: body.content_type || "video/quicktime" },
          folder
        );
        return jsonResponse({ url: result.secure_url, public_id: result.public_id });
      }

      // Legacy base64 upload (file field)
      if (body.file) {
        const base64 = body.file.split(",")[1] || body.file;
        const ext = body.filename?.split(".").pop() || "jpg";
        const file = new File(
          [Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))],
          body.filename || `upload.${ext}`,
          { type: body.content_type || "image/jpeg" }
        );
        const folder = body.folder || "toy-store";
        const result = await uploadToCloudinary(file, folder);
        return jsonResponse({ url: result.secure_url, public_id: result.public_id });
      }

      return jsonResponse({ error: "Unknown action" }, 400);
    }

    // DELETE method (legacy)
    if (req.method === "DELETE") {
      const url = new URL(req.url);
      const publicId = url.searchParams.get("public_id");
      if (!publicId) return jsonResponse({ error: "No public_id provided" }, 400);
      await deleteFromCloudinary(publicId);
      return jsonResponse({ success: true });
    }

    // Multipart file upload
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const f = formData.get("file");
      const folder = (formData.get("folder") as string) || "toy-store";
      if (!f || !(f instanceof File)) {
        return jsonResponse({ error: "No file provided" }, 400);
      }
      if (!f.type.startsWith("image/") && !f.type.startsWith("video/") && !isVideoFile(f.name, f.type)) {
        return jsonResponse({ error: `Only image or video files are allowed (got type: ${f.type}, name: ${f.name})` }, 400);
      }
      if (f.size > 100 * 1024 * 1024) {
        return jsonResponse({ error: "File size must be under 100MB" }, 400);
      }
      const result = await uploadToCloudinary(f, folder);
      return jsonResponse({ url: result.secure_url, public_id: result.public_id });
    }

    return jsonResponse({ error: "Unsupported content type" }, 400);
  } catch (err) {
    console.error("Edge function error:", err);
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});

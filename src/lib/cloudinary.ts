import { supabase } from './supabase';

const VIDEO_EXTENSIONS = ['.mov', '.mp4', '.avi', '.mkv', '.webm', '.flv', '.wmv', '.m4v', '.ogg', '.3gp'];

function isVideoFile(file: File): boolean {
  if (file.type.startsWith('video/')) return true;
  const name = file.name.toLowerCase();
  return VIDEO_EXTENSIONS.some((ext) => name.endsWith(ext));
}

export async function uploadToCloudinary(file: File, folder = 'toy-store'): Promise<string> {
  const uploadFile = isVideoFile(file) && !file.type.startsWith('video/')
    ? new File([file], file.name, { type: 'video/quicktime' })
    : file;

  if (isVideoFile(uploadFile) || uploadFile.size > 4 * 1024 * 1024) {
    return await uploadDirectToCloudinary(uploadFile, folder);
  }

  const formData = new FormData();
  formData.append('file', uploadFile);
  formData.append('folder', folder);

  const { data, error } = await supabase.functions.invoke('cloudinary-upload', {
    body: formData,
  });

  if (error) {
    console.error('Cloudinary upload failed:', error);
    throw new Error(`Upload failed: ${error.message}`);
  }

  if (!data?.url) {
    throw new Error('Upload response missing url');
  }
  return data.url as string;
}

async function uploadDirectToCloudinary(file: File, folder: string): Promise<string> {
  // Step 1: Get a signed upload signature from the edge function
  let signature: string, timestamp: string, api_key: string, cloud_name: string;
  try {
    const { data, error } = await supabase.functions.invoke('cloudinary-upload', {
      body: { action: 'get_signature', folder },
    });
    if (error) throw new Error(`Signature error: ${error.message}`);
    if (!data?.signature) throw new Error('Signature response missing fields');
    ({ signature, timestamp, api_key, cloud_name } = data);
  } catch (err) {
    console.error('Step 1 (signature) failed:', err);
    throw new Error(`Could not get upload signature: ${err instanceof Error ? err.message : String(err)}`);
  }

  // Step 2: Upload directly to Cloudinary from the browser
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', api_key);
    formData.append('timestamp', timestamp);
    formData.append('signature', signature);
    formData.append('folder', folder);

    const resourceType = isVideoFile(file) ? 'video' : 'auto';
    const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${cloud_name}/${resourceType}/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      console.error('Cloudinary upload response:', uploadRes.status, errText);
      throw new Error(`Cloudinary rejected upload (${uploadRes.status})`);
    }

    const json = await uploadRes.json();
    if (!json.secure_url) {
      throw new Error('Cloudinary response missing secure_url');
    }
    return json.secure_url as string;
  } catch (err) {
    // If direct upload fails (e.g. network restriction), fall back to server-side upload
    if (err instanceof TypeError && err.message === 'Failed to fetch') {
      console.warn('Direct Cloudinary upload blocked, falling back to server-side upload...');
      return await uploadViaEdgeFunction(file, folder);
    }
    console.error('Step 2 (Cloudinary upload) failed:', err);
    throw err;
  }
}

async function uploadViaEdgeFunction(file: File, folder: string): Promise<string> {
  const CHUNK_SIZE = 4 * 1024 * 1024; // 4MB chunks

  if (file.size <= CHUNK_SIZE) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);

    const { data, error } = await supabase.functions.invoke('cloudinary-upload', {
      body: formData,
    });

    if (error) throw new Error(`Server upload failed: ${error.message}`);
    if (!data?.url) throw new Error('Server upload response missing url');
    return data.url as string;
  }

  // For large files, convert to base64 and send in chunks via the edge function
  // which reassembles and uploads to Cloudinary server-side
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  let base64 = '';
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    base64 += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  base64 = btoa(base64);

  const { data, error } = await supabase.functions.invoke('cloudinary-upload', {
    body: {
      action: 'upload_base64',
      base64_data: base64,
      filename: file.name,
      content_type: file.type || 'video/quicktime',
      folder,
    },
  });

  if (error) throw new Error(`Server upload failed: ${error.message}`);
  if (!data?.url) throw new Error('Server upload response missing url');
  return data.url as string;
}

export async function deleteFromCloudinary(publicId: string): Promise<boolean> {
  try {
    const { error } = await supabase.functions.invoke('cloudinary-upload', {
      method: 'DELETE',
      body: { action: 'delete', public_id: publicId },
    });
    return !error;
  } catch (error) {
    console.error('Error deleting from Cloudinary:', error);
    return false;
  }
}

export function extractCloudinaryPublicId(url: string): string | null {
  if (!url || !url.includes('cloudinary.com')) return null;
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+)$/);
  return match ? match[1].replace(/\.[^.]+$/, '') : null;
}

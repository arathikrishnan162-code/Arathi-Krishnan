import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseClientConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return cachedClient;
}

export async function uploadToSupabaseStorage(
  bucket: 'product-images' | 'seller-samples',
  folder: string,
  file: File
): Promise<{ publicUrl: string | null; path: string | null; error: string | null }> {
  const client = getSupabaseClient();
  if (!client) {
    return { publicUrl: null, path: null, error: 'Supabase Storage is not configured.' };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const objectPath = `${folder}/${safeName}`;

  const { error } = await client.storage.from(bucket).upload(objectPath, file, {
    cacheControl: '3600',
    upsert: false,
  });

  if (error) {
    return { publicUrl: null, path: null, error: error.message };
  }

  if (bucket === 'product-images') {
    const { data } = client.storage.from(bucket).getPublicUrl(objectPath);
    return { publicUrl: data.publicUrl, path: objectPath, error: null };
  }

  return { publicUrl: objectPath, path: objectPath, error: null };
}

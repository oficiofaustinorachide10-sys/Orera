import { createClient, type SupabaseClient, type Session } from '@supabase/supabase-js';

const buildUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const buildAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

let client: SupabaseClient | null = null;
let runtimeInitPromise: Promise<SupabaseClient | null> | null = null;

function createSupabaseInstance(url: string, anonKey: string): SupabaseClient | null {
  if (!url || !anonKey) return null;
  try {
    return createClient(url, anonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
  } catch (err) {
    console.warn('Supabase initialization failed:', err);
    return null;
  }
}

if (buildUrl && buildAnonKey) {
  client = createSupabaseInstance(buildUrl, buildAnonKey);
}

export function getSupabaseClient(): SupabaseClient | null {
  return client;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(client);
}

export async function ensureSupabaseClient(): Promise<SupabaseClient | null> {
  if (client) return client;
  if (runtimeInitPromise) return runtimeInitPromise;

  runtimeInitPromise = (async () => {
    try {
      const res = await fetch('./api/auth/config');
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        return null;
      }
      const data = (await res.json()) as {
        configured?: boolean;
        supabaseUrl?: string | null;
        supabaseAnonKey?: string | null;
      };
      if (data.configured && data.supabaseUrl && data.supabaseAnonKey) {
        client = createSupabaseInstance(data.supabaseUrl, data.supabaseAnonKey);
      }
      return client;
    } catch {
      return null;
    } finally {
      runtimeInitPromise = null;
    }
  })();

  return runtimeInitPromise;
}

export function isInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export type SupabaseGoogleSignInResult =
  | { status: 'signed-in' }
  | { status: 'redirecting' }
  | { status: 'needs-new-tab'; redirectUrl: string };

export async function signInWithGoogleSupabase(): Promise<SupabaseGoogleSignInResult> {
  const sb = client ?? (await ensureSupabaseClient());
  if (!sb) {
    const err = new Error(
      'Supabase Auth ainda não está configurado neste ambiente. Configure SUPABASE_URL / VITE_SUPABASE_URL e SUPABASE_ANON_KEY / VITE_SUPABASE_ANON_KEY.',
    ) as Error & { code?: string };
    err.code = 'supabase/not-configured';
    throw err;
  }

  const existing = await getSupabaseSession();
  if (existing) {
    return { status: 'signed-in' };
  }

  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const embedded = isInIframe();

  const { data, error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: embedded,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    throw error;
  }

  if (embedded && data?.url) {
    return { status: 'needs-new-tab', redirectUrl: data.url };
  }

  return { status: 'redirecting' };
}

export async function getSupabaseSession(): Promise<Session | null> {
  const sb = client ?? (await ensureSupabaseClient());
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session ?? null;
}

export async function getSupabaseAccessToken(): Promise<string | null> {
  const session = await getSupabaseSession();
  return session?.access_token ?? null;
}

export async function signOutSupabase(): Promise<void> {
  const sb = client ?? (await ensureSupabaseClient());
  if (!sb) return;
  await sb.auth.signOut();
}

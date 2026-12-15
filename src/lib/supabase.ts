import { createClient, type SupabaseClient, type Session } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let client: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  try {
    client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
  } catch (err) {
    console.warn('Supabase initialization failed:', err);
    client = null;
  }
}

export const supabase = client;

function isInIframe(): boolean {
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
  if (!supabase) {
    throw new Error(
      'Supabase Auth não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY nas variáveis de ambiente.',
    );
  }

  const existing = await getSupabaseSession();
  if (existing) {
    return { status: 'signed-in' };
  }

  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const inIframe = isInIframe();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: inIframe,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    throw error;
  }

  if (inIframe && data?.url) {
    return { status: 'needs-new-tab', redirectUrl: data.url };
  }

  return { status: 'redirecting' };
}

export async function getSupabaseSession(): Promise<Session | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session ?? null;
}

export async function getSupabaseAccessToken(): Promise<string | null> {
  const session = await getSupabaseSession();
  return session?.access_token ?? null;
}

export async function signOutSupabase(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

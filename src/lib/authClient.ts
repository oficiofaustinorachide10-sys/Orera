import { onAuthStateChanged } from 'firebase/auth';
import {
  auth as firebaseAuth,
  logOut as logOutFirebase,
  signInWithGoogle as signInWithGoogleFirebase,
} from './firebase';
import {
  getSupabaseAccessToken,
  isSupabaseConfigured,
  signInWithGoogleSupabase,
  signOutSupabase,
  supabase,
} from './supabase';

export const activeGoogleAuthProvider: 'supabase' | 'firebase-fallback' = isSupabaseConfigured
  ? 'supabase'
  : 'firebase-fallback';

export async function signInWithGoogle(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await signInWithGoogleSupabase();
    return;
  }
  await signInWithGoogleFirebase();
}

export async function logOut(): Promise<void> {
  await Promise.allSettled([signOutSupabase(), logOutFirebase()]);
}

export async function getCurrentAccessToken(): Promise<string | null> {
  if (isSupabaseConfigured && supabase) {
    const supaToken = await getSupabaseAccessToken();
    if (supaToken) return supaToken;
  }
  if (firebaseAuth) {
    await firebaseAuth.authStateReady();
    if (firebaseAuth.currentUser) {
      return firebaseAuth.currentUser.getIdToken();
    }
  }
  return null;
}

export async function hasActiveAuthSession(): Promise<boolean> {
  const token = await getCurrentAccessToken();
  return Boolean(token);
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const token = await getCurrentAccessToken();
  if (!token) {
    throw new Error('É necessário iniciar sessão para continuar.');
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}

export function subscribeAuthChanges(callback: (signedIn: boolean) => void): () => void {
  let active = true;

  const emit = async () => {
    const ok = await hasActiveAuthSession();
    if (active) callback(ok);
  };

  const unsubs: Array<() => void> = [];

  if (supabase) {
    const { data } = supabase.auth.onAuthStateChange(() => {
      void emit();
    });
    unsubs.push(() => data.subscription.unsubscribe());
  }

  if (firebaseAuth) {
    const unsubFb = onAuthStateChanged(firebaseAuth, () => {
      void emit();
    });
    unsubs.push(unsubFb);
  }

  void emit();

  return () => {
    active = false;
    for (const u of unsubs) u();
  };
}

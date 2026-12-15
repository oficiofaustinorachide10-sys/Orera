import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  inMemoryPersistence,
  initializeAuth,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type UserCredential,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;

const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.addScope('email');
googleAuthProvider.addScope('profile');
googleAuthProvider.setCustomParameters({
  prompt: 'select_account',
});

try {
  if (firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId) {
    app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    try {
      authInstance = initializeAuth(app, {
        persistence: [
          indexedDBLocalPersistence,
          browserLocalPersistence,
          browserSessionPersistence,
          inMemoryPersistence,
        ],
        popupRedirectResolver: browserPopupRedirectResolver,
      });
    } catch {
      authInstance = getAuth(app);
    }
  }
} catch (err) {
  console.warn('Firebase Auth initialization skipped or unavailable:', err);
  authInstance = null;
}

export const auth = authInstance;

let redirectResultPromise: Promise<UserCredential | null> | null = null;
let redirectError: unknown = null;

if (authInstance && typeof window !== 'undefined') {
  redirectResultPromise = getRedirectResult(authInstance, browserPopupRedirectResolver).catch(
    (err) => {
      redirectError = err;
      return null;
    },
  );
}

export async function waitForRedirectSignIn(): Promise<{
  credential: UserCredential | null;
  error: unknown;
}> {
  if (!redirectResultPromise) {
    return { credential: null, error: null };
  }
  const credential = await redirectResultPromise;
  return { credential, error: redirectError };
}

export function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export type FirebaseGoogleSignInResult =
  | { status: 'signed-in' }
  | { status: 'redirecting' }
  | { status: 'needs-new-tab' };

let activePopupPromise: Promise<FirebaseGoogleSignInResult> | null = null;

export function signInWithGoogle(): Promise<FirebaseGoogleSignInResult> {
  if (!authInstance) {
    return Promise.reject(new Error('Autenticação não configurada neste ambiente.'));
  }

  if (authInstance.currentUser) {
    return Promise.resolve({ status: 'signed-in' });
  }

  if (activePopupPromise) {
    return activePopupPromise;
  }

  const currentAuth = authInstance;
  const startedAt = Date.now();

  // Trigger signInWithPopup synchronously inside the user gesture to avoid popup blockers
  const attempt = signInWithPopup(
    currentAuth,
    googleAuthProvider,
    browserPopupRedirectResolver,
  )
    .then((): FirebaseGoogleSignInResult => ({ status: 'signed-in' }))
    .catch(async (err: unknown): Promise<FirebaseGoogleSignInResult> => {
      await currentAuth.authStateReady();
      if (currentAuth.currentUser) {
        return { status: 'signed-in' };
      }

      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';

      const closedImmediately =
        code === 'auth/popup-closed-by-user' && Date.now() - startedAt < 450;

      const isPopupOrStorageBlocked =
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/web-storage-unsupported' ||
        code === 'auth/internal-error' ||
        closedImmediately;

      if (isPopupOrStorageBlocked) {
        if (!isRunningInIframe()) {
          await signInWithRedirect(
            currentAuth,
            googleAuthProvider,
            browserPopupRedirectResolver,
          );
          return { status: 'redirecting' };
        }
        return { status: 'needs-new-tab' };
      }

      throw err;
    })
    .finally(() => {
      activePopupPromise = null;
    });

  activePopupPromise = attempt;
  return attempt;
}

export async function signInWithGoogleRedirect(): Promise<void> {
  if (!authInstance) {
    throw new Error('Autenticação não configurada neste ambiente.');
  }
  await signInWithRedirect(authInstance, googleAuthProvider, browserPopupRedirectResolver);
}

export const logOut = () => {
  if (!auth) return Promise.resolve();
  return signOut(auth);
};

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  if (!auth) {
    throw new Error('Autenticação não disponível neste ambiente.');
  }
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('É necessário iniciar sessão para continuar.');
  }
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}

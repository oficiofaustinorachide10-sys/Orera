import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, type Auth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

let authInstance: Auth | null = null;
const googleAuthProvider = new GoogleAuthProvider();

try {
  if (firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId) {
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    authInstance = getAuth(app);
  }
} catch (err) {
  console.warn('Firebase Auth initialization skipped or unavailable:', err);
  authInstance = null;
}

export const auth = authInstance;

export const signInWithGoogle = () => {
  if (!auth) {
    return Promise.reject(new Error('Autenticação não configurada neste ambiente.'));
  }
  return signInWithPopup(auth, googleAuthProvider);
};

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

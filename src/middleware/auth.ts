import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export const INITIAL_ADMIN_EMAIL = 'oficiorachide2003@gmail.com';

export const ALL_ROLES = [
  'visitante',
  'membro',
  'voluntario',
  'coordenador',
  'parceiro',
  'editor',
  'administrador',
  'superadministrador',
] as const;

export type AppRole = (typeof ALL_ROLES)[number];

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  phone: string | null;
  province: string | null;
  district: string | null;
  bio: string | null;
  role: string;
  photoConsent: boolean;
  isMinor: boolean;
  guardianConsent: boolean;
  notificationPrefs: {
    emailAlerts: boolean;
    eventAlerts: boolean;
    activityAlerts: boolean;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface VerifiedIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  avatarUrl: string | null;
  provider: 'supabase' | 'firebase';
}

export interface AuthRequest extends Request {
  authIdentity?: VerifiedIdentity;
  dbUser?: DbUser;
}

const supabaseTokenCache = new Map<string, { identity: VerifiedIdentity; expiresAt: number }>();

function getValidatedSupabaseConfig(): { origin: string; anonKey: string } | null {
  const rawUrl = (process.env['SUPABASE_URL'] || process.env['VITE_SUPABASE_URL'] || '').trim();
  const anonKey = (
    process.env['SUPABASE_ANON_KEY'] ||
    process.env['VITE_SUPABASE_ANON_KEY'] ||
    ''
  ).trim();

  if (!rawUrl || !anonKey) return null;

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return { origin: parsed.origin, anonKey };
  } catch {
    return null;
  }
}

async function verifySupabaseToken(token: string): Promise<VerifiedIdentity | null> {
  const cfg = getValidatedSupabaseConfig();
  if (!cfg) return null;

  const cacheKey = crypto.createHash('sha256').update(token).digest('hex');
  const cached = supabaseTokenCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.identity;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${cfg.origin}/auth/v1/user`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: cfg.anonKey,
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const data = (await res.json()) as {
      id?: string;
      email?: string;
      email_confirmed_at?: string | null;
      user_metadata?: {
        full_name?: string;
        name?: string;
        avatar_url?: string;
        picture?: string;
        email_verified?: boolean;
      };
    };

    if (!data?.id) return null;

    const email = (data.email ?? '').trim().toLowerCase();
    const displayName =
      (typeof data.user_metadata?.full_name === 'string' && data.user_metadata.full_name.trim()) ||
      (typeof data.user_metadata?.name === 'string' && data.user_metadata.name.trim()) ||
      email.split('@')[0] ||
      'Utilizador ORERA';
    const avatarUrl =
      (typeof data.user_metadata?.avatar_url === 'string' && data.user_metadata.avatar_url) ||
      (typeof data.user_metadata?.picture === 'string' && data.user_metadata.picture) ||
      null;

    const identity: VerifiedIdentity = {
      uid: `sb:${data.id}`,
      email,
      emailVerified: Boolean(data.email_confirmed_at || data.user_metadata?.email_verified),
      displayName,
      avatarUrl,
      provider: 'supabase',
    };

    if (supabaseTokenCache.size > 500) {
      supabaseTokenCache.clear();
    }
    supabaseTokenCache.set(cacheKey, { identity, expiresAt: Date.now() + 20_000 });
    return identity;
  } catch {
    return null;
  }
}

async function verifyBearerToken(token: string): Promise<VerifiedIdentity | null> {
  const supaIdentity = await verifySupabaseToken(token);
  if (supaIdentity) {
    return supaIdentity;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email ?? '').trim().toLowerCase();
    const displayName =
      (typeof decoded.name === 'string' && decoded.name.trim()) ||
      email.split('@')[0] ||
      'Utilizador ORERA';
    const avatarUrl = typeof decoded.picture === 'string' ? decoded.picture : null;
    return {
      uid: decoded.uid,
      email,
      emailVerified: Boolean(decoded.email_verified),
      displayName,
      avatarUrl,
      provider: 'firebase',
    };
  } catch {
    return null;
  }
}

export async function syncAuthenticatedUser(identity: VerifiedIdentity): Promise<DbUser> {
  const email = identity.email;
  const isOwnerAdmin = email === INITIAL_ADMIN_EMAIL.toLowerCase();

  let existing = await db
    .select()
    .from(users)
    .where(eq(users.uid, identity.uid))
    .limit(1);

  if (existing.length === 0 && email && identity.emailVerified) {
    existing = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
  }

  if (existing.length > 0) {
    const current = existing[0];
    const nextRole =
      isOwnerAdmin && current.role !== 'superadministrador'
        ? 'superadministrador'
        : current.role;

    const [updated] = await db
      .update(users)
      .set({
        uid: identity.uid,
        email: email || current.email,
        avatarUrl: current.avatarUrl || identity.avatarUrl,
        role: nextRole,
        updatedAt: new Date(),
      })
      .where(eq(users.id, current.id))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(users)
    .values({
      uid: identity.uid,
      email: email || `${identity.uid}@orera.local`,
      displayName: identity.displayName,
      avatarUrl: identity.avatarUrl,
      role: isOwnerAdmin ? 'superadministrador' : 'visitante',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: email || `${identity.uid}@orera.local`,
        updatedAt: new Date(),
      },
    })
    .returning();

  return created;
}

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next();
    return;
  }
  try {
    const identity = await verifyBearerToken(token);
    if (identity) {
      req.authIdentity = identity;
      req.dbUser = await syncAuthenticatedUser(identity);
    }
  } catch {
    // Optional auth ignores invalid/expired tokens for public endpoints
  }
  next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Autenticação necessária.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Token de sessão inválido.' });
    return;
  }

  const identity = await verifyBearerToken(token);
  if (!identity) {
    res.status(401).json({ error: 'Sessão expirada ou inválida. Por favor, inicie sessão novamente.' });
    return;
  }

  try {
    req.authIdentity = identity;
    req.dbUser = await syncAuthenticatedUser(identity);
    next();
  } catch (error) {
    console.error('Error syncing authenticated user:', error);
    res.status(500).json({ error: 'Erro interno ao sincronizar conta autenticada.' });
  }
};

export const requireRole = (allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.dbUser) {
      res.status(401).json({ error: 'Autenticação necessária.' });
      return;
    }
    if (!allowedRoles.includes(req.dbUser.role)) {
      res.status(403).json({
        error: 'Acesso negado: não tem permissão para executar esta operação.',
      });
      return;
    }
    next();
  };
};

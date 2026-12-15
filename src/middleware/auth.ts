import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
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
  'formador',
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
    trainingAlerts: boolean;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  dbUser?: DbUser;
}

export async function syncFirebaseUser(decoded: DecodedIdToken): Promise<DbUser> {
  const email = (decoded.email ?? '').trim().toLowerCase();
  const displayName =
    (typeof decoded.name === 'string' && decoded.name.trim()) ||
    email.split('@')[0] ||
    'Utilizador ORERA';
  const avatarUrl = typeof decoded.picture === 'string' ? decoded.picture : null;

  const isOwnerAdmin = email === INITIAL_ADMIN_EMAIL.toLowerCase();

  const existing = await db
    .select()
    .from(users)
    .where(eq(users.uid, decoded.uid))
    .limit(1);

  if (existing.length > 0) {
    const current = existing[0];
    const nextRole =
      isOwnerAdmin && current.role !== 'superadministrador'
        ? 'superadministrador'
        : current.role;

    const [updated] = await db
      .update(users)
      .set({
        email: email || current.email,
        avatarUrl: current.avatarUrl || avatarUrl,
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
      uid: decoded.uid,
      email: email || `${decoded.uid}@orera.local`,
      displayName,
      avatarUrl,
      role: isOwnerAdmin ? 'superadministrador' : 'visitante',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: email || `${decoded.uid}@orera.local`,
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
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    req.dbUser = await syncFirebaseUser(decoded);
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

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    req.dbUser = await syncFirebaseUser(decoded);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Sessão expirada ou inválida. Por favor, inicie sessão novamente.' });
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

import type { NextFunction, Request, Response } from 'express';
import type { User } from '@supabase/supabase-js';
import { getSupabaseAdmin } from './supabaseAdmin.ts';
import { isAdminSessionToken, verifyAdminSessionToken } from './adminAuth.ts';

export type AppRole = 'customer' | 'seller' | 'admin';

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: AppRole;
  is_active: boolean;
}

export interface SellerProfileRow {
  id: string;
  user_id: string | null;
  business_name: string;
  slug: string;
  seller_type: string;
  contact_person: string;
  phone: string;
  email: string;
  location: string;
  primary_category: string;
  description: string;
  sample_image_url: string | null;
  verification_status: 'pending' | 'approved' | 'suspended';
}

export interface AuthContextData {
  user: User;
  profile: ProfileRow;
  sellerProfile: SellerProfileRow | null;
  permissions: string[];
}

export interface AuthenticatedRequest extends Request {
  auth?: AuthContextData;
  adminEmail?: string;
  adminActorId?: string | null;
}

export async function syncAuthenticatedProfile(user: User): Promise<AuthContextData> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    throw new Error('Supabase server configuration is missing.');
  }

  const normalizedEmail = (user.email || '').trim().toLowerCase();
  const primaryAdminEmail = (process.env.PRIMARY_ADMIN_EMAIL || '').trim().toLowerCase();
  const isPrimaryAdmin =
    Boolean(primaryAdminEmail) &&
    normalizedEmail === primaryAdminEmail &&
    Boolean(user.email_confirmed_at);

  const metaName =
    typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name.trim() : '';
  const metaPhone =
    typeof user.user_metadata?.phone === 'string' ? user.user_metadata.phone.trim() : '';

  const { data: existingProfile } = await admin
    .from('profiles')
    .select('id, email, full_name, phone, role, is_active')
    .eq('id', user.id)
    .maybeSingle();

  let profile: ProfileRow;

  if (!existingProfile) {
    const initialRole: AppRole = isPrimaryAdmin ? 'admin' : 'customer';
    const { data: inserted, error: insertErr } = await admin
      .from('profiles')
      .upsert(
        {
          id: user.id,
          email: normalizedEmail,
          full_name: metaName || normalizedEmail.split('@')[0] || 'Customer',
          phone: metaPhone,
          role: initialRole,
          is_active: true,
        },
        { onConflict: 'id' }
      )
      .select('id, email, full_name, phone, role, is_active')
      .single();

    if (insertErr || !inserted) {
      throw new Error('Unable to initialize user profile.');
    }
    profile = inserted as ProfileRow;
  } else {
    profile = existingProfile as ProfileRow;
    if (isPrimaryAdmin && profile.role !== 'admin') {
      const { data: promoted, error: promoteErr } = await admin
        .from('profiles')
        .update({ role: 'admin', updated_at: new Date().toISOString() })
        .eq('id', user.id)
        .select('id, email, full_name, phone, role, is_active')
        .single();
      if (!promoteErr && promoted) {
        profile = promoted as ProfileRow;
      }
    }
  }

  await admin
    .from('customer_profiles')
    .upsert({ user_id: user.id }, { onConflict: 'user_id', ignoreDuplicates: true });

  const { data: sellerProfile } = await admin
    .from('seller_profiles')
    .select(
      'id, user_id, business_name, slug, seller_type, contact_person, phone, email, location, primary_category, description, sample_image_url, verification_status'
    )
    .eq('user_id', user.id)
    .maybeSingle();

  const { data: perms } = await admin
    .from('role_permissions')
    .select('permission')
    .eq('role', profile.role);

  return {
    user,
    profile,
    sellerProfile: (sellerProfile as SellerProfileRow | null) || null,
    permissions: (perms || []).map((p: { permission: string }) => p.permission),
  };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    res.status(503).json({ error: 'Supabase backend is not configured yet.' });
    return;
  }

  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication token is required.' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is empty.' });
    return;
  }

  try {
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) {
      res.status(401).json({ error: 'Invalid or expired session token.' });
      return;
    }

    const authContext = await syncAuthenticatedProfile(data.user);
    if (!authContext.profile.is_active) {
      res.status(403).json({ error: 'This account has been deactivated.' });
      return;
    }

    req.auth = authContext;
    next();
  } catch (err) {
    console.error('Auth verification error:', err);
    res.status(401).json({ error: 'Unable to verify authentication session.' });
  }
}

export function requireRole(...allowedRoles: AppRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.auth.profile.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action.' });
      return;
    }
    next();
  };
}

export async function requireAdminAccess(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authentication token is required.' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Admin authentication token is empty.' });
    return;
  }

  if (isAdminSessionToken(token)) {
    const verified = verifyAdminSessionToken(token);
    if (!verified.valid) {
      res.status(401).json({ error: 'Invalid or expired admin session token.' });
      return;
    }
    req.adminEmail = verified.email;
    req.adminActorId = null;

    const admin = getSupabaseAdmin();
    if (admin) {
      try {
        const { data: matchingProfile } = await admin
          .from('profiles')
          .select('id')
          .eq('email', verified.email)
          .maybeSingle();
        if (matchingProfile?.id) {
          req.adminActorId = matchingProfile.id;
        }
      } catch {
        req.adminActorId = null;
      }
    }
    next();
    return;
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    res.status(401).json({ error: 'Invalid or expired admin session token.' });
    return;
  }

  try {
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) {
      res.status(401).json({ error: 'Invalid or expired session token.' });
      return;
    }
    const authContext = await syncAuthenticatedProfile(data.user);
    if (!authContext.profile.is_active) {
      res.status(403).json({ error: 'This account has been deactivated.' });
      return;
    }
    if (authContext.profile.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    req.auth = authContext;
    req.adminEmail = authContext.profile.email;
    req.adminActorId = authContext.profile.id;
    next();
  } catch (err) {
    console.error('Admin auth verification error:', err);
    res.status(401).json({ error: 'Unable to verify admin session.' });
  }
}

import { NextResponse } from 'next/server';
import {
  MAX_HYPE,
  PROFILE_ARCHETYPES,
  PROFILE_ROLES,
  STARTING_COINS,
  type ProfileArchetype,
  type ProfileRecord,
  type ProfileRole,
} from '@/types/profile';
import { getAdminSession, getBackendUrl } from '@/lib/adminSession';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[A-Za-z0-9._]{3,30}$/;

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const backendUrl = getBackendUrl();
  try {
    const res = await fetch(`${backendUrl}/api/admin/profiles`, {
      headers: { Authorization: `Bearer ${session.accessToken}` },
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { error: data.message || data.error || 'Failed to load profiles from backend.' },
        { status: res.status },
      );
    }
    return NextResponse.json({ profiles: data as ProfileRecord[] });
  } catch {
    return NextResponse.json({ error: `Cannot reach backend at ${backendUrl}.` }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  try {
    const body = await request.json();

    const email = String(body?.email ?? '').trim().toLowerCase();
    if (!email || !EMAIL_REGEX.test(email) || email.length > 254) {
      return NextResponse.json({ error: 'Enter a valid email address (max 254 characters).' }, { status: 400 });
    }

    const username = String(body?.username ?? '').trim().toLowerCase();
    if (!USERNAME_REGEX.test(username)) {
      return NextResponse.json(
        { error: 'Username must be 3-30 letters, digits, dots, or underscores.' },
        { status: 400 },
      );
    }

    const displayName = String(body?.displayName ?? '').trim();
    if (!displayName || displayName.length > 60) {
      return NextResponse.json({ error: 'Display name is required (max 60 characters).' }, { status: 400 });
    }

    const password = String(body?.password ?? '');
    if (password.length < 8 || password.length > 72) {
      return NextResponse.json({ error: 'Password must be between 8 and 72 characters.' }, { status: 400 });
    }

    const rawRole = String(body?.role ?? 'USER').trim().toUpperCase();
    const role = PROFILE_ROLES.find((r) => r === rawRole) as ProfileRole | undefined;
    if (!role) {
      return NextResponse.json(
        { error: `Invalid role. Allowed values: ${PROFILE_ROLES.join(', ')}.` },
        { status: 400 },
      );
    }

    const rawOrg = body?.organizationName;
    const organizationName =
      rawOrg === null || rawOrg === undefined || String(rawOrg).trim() === '' ? null : String(rawOrg).trim();
    if (organizationName && organizationName.length > 80) {
      return NextResponse.json({ error: 'Organization name must be at most 80 characters.' }, { status: 400 });
    }
    if (role === 'ORGANIZATION_MEMBER' && !organizationName) {
      return NextResponse.json(
        { error: 'Organization name is required when role is Org / Staff.' },
        { status: 400 },
      );
    }

    const rawAvatar = body?.avatarUrl;
    const avatarUrl =
      rawAvatar === null || rawAvatar === undefined || String(rawAvatar).trim() === ''
        ? null
        : String(rawAvatar).trim();
    if (avatarUrl && avatarUrl.length > 500) {
      return NextResponse.json({ error: 'Avatar URL must be at most 500 characters.' }, { status: 400 });
    }

    let profileType: ProfileArchetype | null = null;
    if (body?.profileType !== null && body?.profileType !== undefined && String(body.profileType).trim() !== '') {
      const candidate = String(body.profileType).trim().toUpperCase();
      const matched = PROFILE_ARCHETYPES.find((a) => a === candidate);
      if (!matched) {
        return NextResponse.json(
          { error: `Invalid profile archetype. Allowed values: ${PROFILE_ARCHETYPES.join(', ')}.` },
          { status: 400 },
        );
      }
      profileType = matched;
    }

    const xp = Number(body?.xp ?? 0);
    if (!Number.isInteger(xp) || xp < 0) {
      return NextResponse.json({ error: 'XP must be a whole number (0 or greater).' }, { status: 400 });
    }

    const coins = Number(body?.coins ?? STARTING_COINS);
    if (!Number.isInteger(coins) || coins < 0) {
      return NextResponse.json({ error: 'Coins must be a whole number (0 or greater).' }, { status: 400 });
    }

    const hypeLevel = Number(body?.hypeLevel ?? 0);
    if (!Number.isInteger(hypeLevel) || hypeLevel < 0 || hypeLevel > MAX_HYPE) {
      return NextResponse.json({ error: `Hype level must be an integer between 0 and ${MAX_HYPE}.` }, { status: 400 });
    }

    const sponsorOrganization = body?.sponsorOrganization === true;
    const backendUrl = getBackendUrl();

    let res: Response;
    try {
      res = await fetch(`${backendUrl}/api/admin/profiles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({
          email,
          username,
          displayName,
          password,
          avatarUrl,
          role,
          organizationName,
          sponsorOrganization,
          profileType,
          xp,
          coins,
          hypeLevel,
        }),
        cache: 'no-store',
      });
    } catch {
      return NextResponse.json({ error: `Cannot reach backend at ${backendUrl}.` }, { status: 502 });
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { error: data.message || data.error || 'Failed to insert profile into backend.' },
        { status: res.status },
      );
    }

    return NextResponse.json({ profile: data as ProfileRecord }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to parse request payload.' }, { status: 400 });
  }
}

// app/api/customer-profile/route.ts
import {NextResponse} from 'next/server';
import {eq} from 'drizzle-orm';

import {auth} from '@/lib/auth/server';
import {db} from '@/db/index';
import {customerProfiles} from '@/db/schema';

export async function POST(request: Request) {
  // Reads the Neon Auth session from the secure cookie
  const {data: session, error: sessionError} =
    await auth.getSession();

  if (sessionError || !session?.user) {
    return NextResponse.json(
      {error: 'You must be logged in to create a profile.'},
      {status: 401},
    );
  }

  const body = await request.json();

  const firstName = String(body.firstName ?? '').trim();
  const lastName = String(body.lastName ?? '').trim();
  const dateOfBirth = String(body.dateOfBirth ?? '').trim();
  const phone = String(body.phone ?? '').trim();

  if (!firstName || !lastName || !dateOfBirth || !phone) {
    return NextResponse.json(
      {
        error:
          'First name, last name, date of birth, and phone are required.',
      },
      {status: 400},
    );
  }

  // This is the Neon Auth user ID.
  const neonAuthUserId = session.user.id;
  const email = String(session.user.email ?? '').trim().toLowerCase();

  // Already completed: return the existing profile instead of hitting the
  // auth_user_id unique constraint on a retry/double-submit.
  const [existingProfile] = await db
    .select()
    .from(customerProfiles)
    .where(eq(customerProfiles.authUserId, neonAuthUserId))
    .limit(1);

  if (existingProfile) {
    return NextResponse.json({
      success: true,
      profile: existingProfile,
    });
  }

  // Guest checkout profiles are keyed by email. Claim the guest row for
  // this account: re-keying auth_user_id carries over hq_id, billing
  // addresses, saved carts and bookings, since they all reference the
  // profile's stable id.
  if (email) {
    const [guestProfile] = await db
      .select()
      .from(customerProfiles)
      .where(eq(customerProfiles.authUserId, email))
      .limit(1);

    if (guestProfile) {
      const [claimedProfile] = await db
        .update(customerProfiles)
        .set({
          authUserId: neonAuthUserId,
          firstName,
          lastName,
          dateOfBirth,
          phone,
        })
        .where(eq(customerProfiles.id, guestProfile.id))
        .returning();

      return NextResponse.json({
        success: true,
        profile: claimedProfile,
      });
    }
  }

  const [profile] = await db
    .insert(customerProfiles)
    .values({
      authUserId: neonAuthUserId,
      firstName,
      lastName,
      dateOfBirth,
      phone,
    })
    .returning();

  return NextResponse.json({
    success: true,
    profile,
  });
}

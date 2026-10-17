import {NextResponse} from 'next/server';
import {and, eq} from 'drizzle-orm';

import {auth} from '@/lib/auth/server';
import {db} from '@/db/index';
import {claimAccount} from '@/db/schema';

/**
 * POST /api/auth/claim-account
 *
 * Called after a force-created user (guest checkout / HQ webhook) sets
 * their first password through the claim flow: marks their pending
 * claim_account record as used so check-email stops offering the flow.
 */
export async function POST() {
  const {data: session, error: sessionError} = await auth.getSession();

  if (sessionError || !session?.user) {
    return NextResponse.json(
      {error: 'You must be signed in.'},
      {status: 401},
    );
  }

  const updated = await db
    .update(claimAccount)
    .set({status: 'used'})
    .where(
      and(
        eq(claimAccount.neonAuthUserId, session.user.id),
        eq(claimAccount.status, 'pending'),
      ),
    )
    .returning({id: claimAccount.id});

  return NextResponse.json({
    success: true,
    updated: updated.length,
  });
}

// app/api/auth/check-email/route.ts
import {NextResponse} from 'next/server';
import {eq} from 'drizzle-orm';

import {db} from '@/db/index';
import {neonAuthUsers} from '@/db/schema';

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const email = String(body.email ?? '')
      .trim()
      .toLowerCase();

    if (!email || !email.includes('@')) {
      return NextResponse.json(
        {error: 'A valid email address is required.'},
        {status: 400},
      );
    }

    const result = await db
      .select({
        id: neonAuthUsers.id,
      })
      .from(neonAuthUsers)
      .where(eq(neonAuthUsers.email, email))
      .limit(1);

    return NextResponse.json({
      exists: result.length > 0,
    });
  } catch (error) {
    console.error('Email lookup failed:', error);

    return NextResponse.json(
      {error: 'Unable to check the email address.'},
      {status: 500},
    );
  }
}

// components/account/customer-profile-section.tsx
import {eq} from 'drizzle-orm';

import {auth} from '@/lib/auth/server';
import {db} from '@/db/index';
import {customerProfiles} from '@/db/schema';

export const dynamic = 'force-dynamic';

export default async function CustomerProfileSection() {
  const {data: session} = await auth.getSession();

  // Do not render anything for unauthenticated users.
  if (!session?.user) {
    return null;
  }

  const authUserId = session.user.id;

  const [profile] = await db
    .select({
      firstName: customerProfiles.firstName,
      lastName: customerProfiles.lastName,
      phone: customerProfiles.phone,
    })
    .from(customerProfiles)
    .where(eq(customerProfiles.authUserId, authUserId))
    .limit(1);

  // The user is authenticated, but may not have completed their profile yet.
  if (!profile) {
    return (
      <section>
        <h2>Profile</h2>
        <p>Your profile has not been completed yet.</p>
      </section>
    );
  }

  return (
    <section>
      <h2>Profile</h2>

      <dl>
        <div>
          <dt>First name</dt>
          <dd>{profile.firstName}</dd>
        </div>

        <div>
          <dt>Last name</dt>
          <dd>{profile.lastName}</dd>
        </div>

        <div>
          <dt>Phone number</dt>
          <dd>{profile.phone}</dd>
        </div>
      </dl>
    </section>
  );
}

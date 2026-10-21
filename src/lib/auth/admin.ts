import { auth } from "@/lib/auth/server";

function hasAdminRole(role: unknown): boolean {
    if (role === "admin") return true;
    if (Array.isArray(role) && role.includes("admin")) return true;
    return false;
}

export type AdminCheck =
    | { status: "anonymous" }
    | { status: "forbidden" }
    | {
          status: "admin";
          user: Record<string, unknown> & {
              name: string;
              email: string;
              image?: string | null;
          };
      };

/**
 * Checks the signed-in user's Neon Auth role. Roles are managed from
 * the Neon console; depending on the payload shape the role can live
 * in `user.role` or `user.metadata.role` (string or array).
 */
export async function checkAdmin(): Promise<AdminCheck> {
    const { data: session } = await auth.getSession();

    const user = session?.user as
        | (Record<string, unknown> & {
              name: string;
              email: string;
              image?: string | null;
          })
        | null
        | undefined;

    if (!user) return { status: "anonymous" };

    const metadata = user.metadata as { role?: unknown } | undefined;

    if (hasAdminRole(user.role) || hasAdminRole(metadata?.role)) {
        return { status: "admin", user };
    }

    return { status: "forbidden" };
}

/** True when the current session belongs to a Neon Auth admin. */
export async function isAdmin(): Promise<boolean> {
    return (await checkAdmin()).status === "admin";
}

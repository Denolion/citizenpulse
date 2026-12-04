import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component — safe to ignore because
            // middleware refreshes sessions.
          }
        },
      },
    }
  );
}

export type Profile = {
  id: string;
  full_name: string | null;
  username: string | null;
  country: string | null;
  role: "user" | "admin";
  status: "active" | "suspended";
  created_at: string;
};

export type CurrentUser = {
  id: string;
  email: string | null;
  profile: Profile | null;
};

/** Get the signed-in user with their profile row, or null. */
export async function getUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .maybeSingle();

  return { id: data.user.id, email: data.user.email ?? null, profile };
}

/** Require a signed-in user; null when not signed in. */
export async function requireUser() {
  const user = await getUser();
  return user;
}

/** Require an active admin; returns the user or null. */
export async function requireAdmin() {
  const user = await getUser();
  if (!user) return null;
  if (user.profile?.role !== "admin") return null;
  if (user.profile?.status === "suspended") return null;
  return user;
}

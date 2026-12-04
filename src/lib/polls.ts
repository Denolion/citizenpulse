import { createClient } from "./supabase/server";
import { countryFlag } from "./countries";

export type PollOptionData = {
  id: string;
  label: string;
  image_url: string | null;
  color: string;
  votes_count: number;
  position: number;
};

export type PollData = {
  id: string;
  question: string;
  description: string;
  cover_image_url: string | null;
  country: string;
  poll_type: "single_choice" | "multiple_choice";
  poll_kind: "yes_no" | "candidate" | "opinion";
  visibility: "public" | "private";
  status: "draft" | "active" | "closed";
  starts_at: string | null;
  expires_at: string | null;
  votes_count: number;
  created_at: string;
  creator_id: string;
  category_id: string | null;
  category?: { id: string; name: string; slug: string } | null;
  profiles?: { full_name: string | null; username: string | null } | null;
  poll_options?: PollOptionData[];
};

export type CategoryData = {
  id: string;
  name: string;
  slug: string;
  description: string;
};

export async function getPolls(options?: {
  status?: "active" | "closed";
  categorySlug?: string;
  country?: string;
  search?: string;
  limit?: number;
}): Promise<PollData[]> {
  const supabase = await createClient();

  let query = supabase
    .from("polls")
    .select(
      `id, question, description, cover_image_url, country, poll_type, poll_kind, visibility,
       status, starts_at, expires_at, votes_count, created_at, creator_id, category_id,
       category:categories(id, name, slug),
       profiles(full_name, username),
       poll_options(id, label, image_url, color, votes_count, position)`
    )
    .eq("visibility", "public")
    .in("status", ["active", "closed"])
    .order("created_at", { ascending: false });

  if (options?.status) query = query.eq("status", options.status);
  if (options?.country) query = query.eq("country", options.country);
  if (options?.limit) query = query.limit(options.limit);

  const { data, error } = await query;

  if (error) return [];

  let polls = (data as unknown as PollData[]) ?? [];

  if (options?.categorySlug) {
    polls = polls.filter((p) => p.category?.slug === options.categorySlug);
  }
  if (options?.search) {
    const q = options.search.toLowerCase();
    polls = polls.filter(
      (p) =>
        p.question.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q)
    );
  }

  return polls;
}

export async function getPoll(id: string): Promise<PollData | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("polls")
    .select(
      `id, question, description, country, poll_type, poll_kind, visibility,
       status, starts_at, expires_at, votes_count, created_at, creator_id, category_id,
       category:categories(id, name, slug),
       profiles(full_name, username),
       poll_options(id, label, image_url, color, votes_count, position)`
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;
  return data as unknown as PollData;
}

export async function getCategories(): Promise<CategoryData[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id, name, slug, description")
    .order("name");
  return (data as CategoryData[]) ?? [];
}

export { countryFlag };

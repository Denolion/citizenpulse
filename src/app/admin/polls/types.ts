export type AdminPollRowData = {
  id: string;
  question: string;
  status: "draft" | "active" | "closed";
  visibility: "public" | "private";
  country: string;
  votes_count: number;
  created_at: string;
  expires_at: string | null;
  category: { name: string } | null;
  profiles: { full_name: string | null; username: string | null } | null;
  poll_options: { id: string }[];
};

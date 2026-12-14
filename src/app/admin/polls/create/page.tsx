import { requireAdmin } from "@/lib/supabase/server";
import { getCategories } from "@/lib/polls";
import { CreatePollForm } from "./create-form";

export const dynamic = "force-dynamic";

export default async function AdminCreatePollPage() {
  await requireAdmin();
  const categories = await getCategories();

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Create Poll
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Admins create polls for free. Publish immediately or save as a draft.
        </p>
      </div>
      <CreatePollForm categories={categories} isAdmin />
    </div>
  );
}

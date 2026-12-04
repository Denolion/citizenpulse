import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const pollId: string | undefined = body?.pollId;
    const optionId: string | undefined = body?.optionId;

    if (!pollId || !optionId || typeof pollId !== "string" || typeof optionId !== "string") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    // Privacy-preserving voter fingerprint: salted hash of the requester's
    // IP + user agent, scoped to this poll so votes can't be linked across
    // polls. The raw IP is never stored or exposed.
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      "unknown";
    const userAgent = request.headers.get("user-agent") ?? "unknown";
    const salt = process.env.VOTER_HASH_SALT ?? "citizenpulse-default-salt";
    const voterKey = createHash("sha256")
      .update(`${ip}:${userAgent}:${pollId}:${salt}`)
      .digest("hex");

    const supabase = await createClient();
    const { data, error } = await supabase.rpc("cast_vote", {
      p_poll_id: pollId,
      p_option_id: optionId,
      p_voter_key: voterKey,
    });

    if (error) {
      const friendly = error.message.includes("already voted")
        ? "You have already voted on this poll."
        : error.message.includes("expired")
          ? "This poll has closed."
          : error.message.includes("not open")
            ? "This poll is not open for voting yet."
            : error.message.includes("payment")
              ? "Voting is unavailable."
              : "Your vote could not be recorded. Please try again.";
      return NextResponse.json({ error: friendly }, { status: 400 });
    }

    return NextResponse.json({ ok: true, voteId: data });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

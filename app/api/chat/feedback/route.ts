import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/workspace";
import { z } from "zod";

const feedbackSchema = z.object({
  queryId: z.string().uuid(),
  feedback: z.enum(["up", "down"]),
});

export async function POST(req: Request) {
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const supabase = createServiceRoleClient();
  await supabase
    .from("search_queries")
    .update({ feedback: parsed.data.feedback === "up" ? 1 : -1 })
    .eq("id", parsed.data.queryId)
    .eq("workspace_id", ctx.workspaceId);

  return NextResponse.json({ success: true });
}

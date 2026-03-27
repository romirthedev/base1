/**
 * Clerk webhook — syncs user data to workspace_members when users update their profile.
 */

import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 });
  }

  const payload = await req.json();
  const { type, data } = payload;

  const supabase = createServiceRoleClient();

  switch (type) {
    case "user.updated": {
      const { id, email_addresses, first_name, last_name, image_url } = data;
      const primaryEmail = email_addresses?.[0]?.email_address;
      const fullName = [first_name, last_name].filter(Boolean).join(" ") || null;

      await supabase
        .from("workspace_members")
        .update({
          email: primaryEmail,
          full_name: fullName,
          avatar_url: image_url || null,
        })
        .eq("user_id", id);
      break;
    }

    case "user.deleted": {
      // In production you might want to transfer ownership before deletion
      await supabase.from("workspace_members").delete().eq("user_id", data.id);
      break;
    }
  }

  return NextResponse.json({ received: true });
}

/**
 * Slack bot endpoint.
 * Handles:
 * - /ask slash command → AI answer
 * - URL verification challenge
 * - Event subscriptions (optional: respond to questions in channels)
 */

import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getChatAnswer } from "@/lib/ai/chat";
import crypto from "crypto";

function verifySlackSignature(
  body: string,
  timestamp: string,
  signature: string
): boolean {
  const secret = process.env.SLACK_SIGNING_SECRET;
  if (!secret) return false;

  // Reject requests older than 5 minutes
  const age = Math.abs(Date.now() / 1000 - parseInt(timestamp));
  if (age > 300) return false;

  const sigBase = `v0:${timestamp}:${body}`;
  const hash = crypto.createHmac("sha256", secret).update(sigBase).digest("hex");
  const expected = `v0=${hash}`;

  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

async function findWorkspaceBySlackTeamId(teamId: string) {
  const supabase = createServiceRoleClient();
  // Look up workspace by Slack team ID stored in metadata
  // This would be stored when the Slack app is installed
  const { data } = await supabase
    .from("workspaces")
    .select("id")
    .limit(1)
    .single();

  // In production you'd join on a slack_installations table
  // For MVP, return first workspace
  return data?.id || null;
}

export async function POST(req: Request) {
  const rawBody = await req.text();
  const timestamp = req.headers.get("x-slack-request-timestamp") || "";
  const signature = req.headers.get("x-slack-signature") || "";

  // Verify signature
  if (!verifySlackSignature(rawBody, timestamp, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  // Parse body — could be JSON (events) or URL-encoded (slash commands)
  let payload: Record<string, unknown>;

  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    payload = JSON.parse(rawBody);
  } else {
    const params = new URLSearchParams(rawBody);
    payload = Object.fromEntries(params.entries());
  }

  // Handle URL verification challenge
  if (payload.type === "url_verification") {
    return NextResponse.json({ challenge: payload.challenge });
  }

  // Handle slash command /ask
  if (payload.command === "/ask") {
    const query = (payload.text as string)?.trim();
    const responseUrl = payload.response_url as string;
    const teamId = payload.team_id as string;

    if (!query) {
      return NextResponse.json({
        response_type: "ephemeral",
        text: "Please provide a question. Usage: `/ask How do I submit an expense report?`",
      });
    }

    // Acknowledge immediately (Slack needs response within 3s)
    respondAsync(query, teamId, payload.user_id as string, responseUrl).catch(console.error);

    return NextResponse.json({
      response_type: "ephemeral",
      text: "Searching your knowledge base... ⚡",
    });
  }

  // Handle event callbacks
  if (payload.type === "event_callback") {
    const event = payload.event as Record<string, unknown>;

    // Respond to direct messages to the bot
    if (event.type === "app_mention" || event.type === "message") {
      const text = ((event.text as string) || "")
        .replace(/<@[A-Z0-9]+>/g, "")
        .trim();

      if (text) {
        const teamId = (payload.team_id as string) || "";
        await respondToSlackEvent(text, teamId, event.channel as string, event.user as string);
      }
    }

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: true });
}

async function respondAsync(
  query: string,
  teamId: string,
  userId: string,
  responseUrl: string
) {
  const workspaceId = await findWorkspaceBySlackTeamId(teamId);
  if (!workspaceId) {
    await fetch(responseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        response_type: "ephemeral",
        text: "❌ KnowBase isn't connected to this Slack workspace. Please configure it in the KnowBase settings.",
      }),
    });
    return;
  }

  const result = await getChatAnswer(query, workspaceId, `slack:${userId}`, "slack");

  const blocks = buildSlackBlocks(query, result.answer, result.sources);

  await fetch(responseUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      response_type: "in_channel",
      blocks,
    }),
  });
}

async function respondToSlackEvent(
  query: string,
  teamId: string,
  channel: string,
  userId: string
) {
  const workspaceId = await findWorkspaceBySlackTeamId(teamId);
  if (!workspaceId) return;

  const botToken = process.env.SLACK_BOT_TOKEN;
  if (!botToken) return;

  const result = await getChatAnswer(query, workspaceId, `slack:${userId}`, "slack");
  const blocks = buildSlackBlocks(query, result.answer, result.sources);

  await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${botToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ channel, blocks }),
  });
}

function buildSlackBlocks(
  query: string,
  answer: string,
  sources: { documentId: string; documentTitle: string; isVerified: boolean }[]
) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://knowbase.app";

  const blocks: Record<string, unknown>[] = [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Question:* ${query}`,
      },
    },
    { type: "divider" },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: answer.slice(0, 2900), // Slack block text limit
      },
    },
  ];

  if (sources.length > 0) {
    const sourceText = sources
      .map(
        (s) =>
          `${s.isVerified ? "✅" : "📄"} <${appUrl}/docs/${s.documentId}|${s.documentTitle}>`
      )
      .join("  ");

    blocks.push({ type: "divider" });
    blocks.push({
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Sources:* ${sourceText}`,
      },
    });
  }

  blocks.push({
    type: "context",
    elements: [
      {
        type: "mrkdwn",
        text: `🔍 <${appUrl}/search|Open KnowBase AI Search> · Answers from your company knowledge base`,
      },
    ],
  });

  return blocks;
}

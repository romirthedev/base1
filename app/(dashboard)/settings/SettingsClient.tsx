"use client";

import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatRelativeDate, formatDate } from "@/lib/utils";
import {
  Users,
  Key,
  Webhook,
  Settings,
  Copy,
  Trash2,
  Plus,
  Check,
  Shield,
  Crown,
  User,
  ExternalLink,
  Slack,
} from "lucide-react";

type Tab = "general" | "members" | "api" | "webhooks" | "integrations";

interface WorkspaceData {
  id: string;
  name: string;
  slug: string;
  plan: string;
  max_members: number;
  ai_queries_used: number;
  ai_queries_limit: number;
}

interface MemberData {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string;
  created_at: string;
}

interface ApiKeyData {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  last_used_at: string | null;
  expires_at: string | null;
  created_at: string;
}

interface WebhookData {
  id: string;
  url: string;
  events: string[];
  is_active: boolean;
  last_triggered_at: string | null;
  failure_count: number;
}

interface SettingsClientProps {
  workspace: WorkspaceData;
  members: MemberData[];
  apiKeys: ApiKeyData[];
  webhooks: WebhookData[];
  currentUserId: string;
  currentUserRole: string;
}

const ROLE_ICONS: Record<string, React.ReactNode> = {
  owner: <Crown className="w-3.5 h-3.5 text-yellow-500" />,
  admin: <Shield className="w-3.5 h-3.5 text-blue-500" />,
  member: <User className="w-3.5 h-3.5 text-gray-400" />,
};

export function SettingsClient({
  workspace,
  members,
  apiKeys,
  webhooks,
  currentUserId,
  currentUserRole,
}: SettingsClientProps) {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("general");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [newApiKeyName, setNewApiKeyName] = useState("");
  const [newApiKeyScopes, setNewApiKeyScopes] = useState(["read"]);
  const [newWebhookUrl, setNewWebhookUrl] = useState("");
  const [generatedApiKey, setGeneratedApiKey] = useState("");
  const [copiedKey, setCopiedKey] = useState(false);

  const isAdmin = currentUserRole === "owner" || currentUserRole === "admin";

  async function inviteMember(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/workspace/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
    });
    if (res.ok) {
      toast({ title: "Invitation sent!", description: `Invite sent to ${inviteEmail}` });
      setInviteEmail("");
    } else {
      toast({ title: "Failed to send invite", variant: "destructive" });
    }
  }

  async function createApiKey(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/workspace/api-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newApiKeyName, scopes: newApiKeyScopes }),
    });
    if (res.ok) {
      const { key } = await res.json();
      setGeneratedApiKey(key);
      setNewApiKeyName("");
    } else {
      toast({ title: "Failed to create key", variant: "destructive" });
    }
  }

  async function deleteApiKey(id: string) {
    if (!confirm("Delete this API key? Any integrations using it will break.")) return;
    await fetch(`/api/workspace/api-keys/${id}`, { method: "DELETE" });
    toast({ title: "API key deleted" });
  }

  async function createWebhook(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/workspace/webhooks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: newWebhookUrl,
        events: ["document.created", "document.updated", "document.deleted"],
      }),
    });
    if (res.ok) {
      toast({ title: "Webhook created" });
      setNewWebhookUrl("");
    } else {
      toast({ title: "Failed to create webhook", variant: "destructive" });
    }
  }

  function copyKey() {
    navigator.clipboard.writeText(generatedApiKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "general", label: "General", icon: <Settings className="w-4 h-4" /> },
    { id: "members", label: "Members", icon: <Users className="w-4 h-4" /> },
    { id: "api", label: "API Keys", icon: <Key className="w-4 h-4" /> },
    { id: "webhooks", label: "Webhooks", icon: <Webhook className="w-4 h-4" /> },
    { id: "integrations", label: "Integrations", icon: <ExternalLink className="w-4 h-4" /> },
  ];

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Settings sidebar */}
      <div className="w-48 flex-shrink-0 border-r border-gray-100 bg-gray-50 p-4">
        <nav className="space-y-0.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                tab === t.id
                  ? "bg-blue-50 text-blue-700 font-medium"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-8">
        {/* General */}
        {tab === "general" && (
          <div className="max-w-lg space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Workspace settings</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Workspace name
                  </label>
                  <Input defaultValue={workspace.name} disabled={!isAdmin} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Workspace URL
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-400">knowbase.app/</span>
                    <Input defaultValue={workspace.slug} disabled={!isAdmin} className="flex-1" />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Plan & usage</h3>
              <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Current plan</span>
                  <Badge variant="secondary" className="capitalize">{workspace.plan}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">AI queries used</span>
                  <span className="text-sm font-medium">
                    {workspace.ai_queries_used} / {workspace.ai_queries_limit}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, (workspace.ai_queries_used / workspace.ai_queries_limit) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Members */}
        {tab === "members" && (
          <div className="max-w-2xl space-y-6">
            <h2 className="text-lg font-semibold text-gray-900">Team members</h2>

            {isAdmin && (
              <form onSubmit={inviteMember} className="flex items-end gap-3 p-4 bg-blue-50 rounded-xl">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Invite by email
                  </label>
                  <Input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="colleague@company.com"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Role</label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="h-10 px-3 border border-input rounded-md text-sm bg-background"
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <Button type="submit" className="gap-2 mb-0">
                  <Plus className="w-4 h-4" />
                  Invite
                </Button>
              </form>
            )}

            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
              <div className="divide-y divide-gray-50">
                {members.map((member) => (
                  <div key={member.id} className="flex items-center gap-4 px-4 py-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-sm flex-shrink-0">
                      {(member.full_name || member.email).charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm text-gray-900">
                        {member.full_name || member.email}
                      </div>
                      <div className="text-xs text-gray-400">{member.email}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {ROLE_ICONS[member.role]}
                      <span className="text-xs text-gray-500 capitalize">{member.role}</span>
                    </div>
                    {member.user_id === currentUserId && (
                      <Badge variant="secondary" className="text-xs">You</Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* API Keys */}
        {tab === "api" && (
          <div className="max-w-2xl space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-1">API Keys</h2>
              <p className="text-sm text-gray-500">
                Use API keys to integrate KnowBase with external systems. Base URL:{" "}
                <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">
                  {process.env.NEXT_PUBLIC_APP_URL}/api/public/v1
                </code>
              </p>
            </div>

            {generatedApiKey && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                <p className="text-sm font-medium text-green-900 mb-2">
                  New API key created — copy it now. You won&apos;t see it again.
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs font-mono bg-white border border-green-200 rounded px-3 py-2 break-all">
                    {generatedApiKey}
                  </code>
                  <Button size="sm" variant="outline" onClick={copyKey} className="flex-shrink-0 gap-1.5">
                    {copiedKey ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey ? "Copied!" : "Copy"}
                  </Button>
                </div>
              </div>
            )}

            {isAdmin && (
              <form onSubmit={createApiKey} className="flex items-end gap-3 p-4 bg-gray-50 rounded-xl">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Key name</label>
                  <Input
                    value={newApiKeyName}
                    onChange={(e) => setNewApiKeyName(e.target.value)}
                    placeholder="e.g. Zapier integration"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Scope</label>
                  <select
                    value={newApiKeyScopes[0]}
                    onChange={(e) => setNewApiKeyScopes([e.target.value])}
                    className="h-10 px-3 border border-input rounded-md text-sm bg-background"
                  >
                    <option value="read">Read only</option>
                    <option value="write">Read + Write</option>
                  </select>
                </div>
                <Button type="submit" className="gap-2">
                  <Plus className="w-4 h-4" />
                  Create key
                </Button>
              </form>
            )}

            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
              {apiKeys.length === 0 ? (
                <div className="px-4 py-8 text-center text-gray-400 text-sm">
                  No API keys yet
                </div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {apiKeys.map((key) => (
                    <div key={key.id} className="flex items-center gap-4 px-4 py-3">
                      <Key className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-gray-900">{key.name}</div>
                        <div className="text-xs text-gray-400">
                          <code>{key.key_prefix}...</code> ·{" "}
                          {key.scopes.join(", ")} ·{" "}
                          {key.last_used_at
                            ? `Used ${formatRelativeDate(key.last_used_at)}`
                            : "Never used"}
                        </div>
                      </div>
                      {isAdmin && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteApiKey(key.id)}
                          className="text-red-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Webhooks */}
        {tab === "webhooks" && (
          <div className="max-w-2xl space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-1">Webhooks</h2>
              <p className="text-sm text-gray-500">
                Receive HTTP POST notifications when documents are created, updated, or deleted.
                Each webhook includes an <code className="text-xs bg-gray-100 px-1 rounded">X-KnowBase-Signature</code> header for verification.
              </p>
            </div>

            {isAdmin && (
              <form onSubmit={createWebhook} className="flex items-end gap-3 p-4 bg-gray-50 rounded-xl">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Endpoint URL
                  </label>
                  <Input
                    type="url"
                    value={newWebhookUrl}
                    onChange={(e) => setNewWebhookUrl(e.target.value)}
                    placeholder="https://hooks.example.com/knowbase"
                    required
                  />
                </div>
                <Button type="submit" className="gap-2">
                  <Plus className="w-4 h-4" />
                  Add webhook
                </Button>
              </form>
            )}

            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
              {webhooks.length === 0 ? (
                <div className="px-4 py-8 text-center text-gray-400 text-sm">No webhooks yet</div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {webhooks.map((wh) => (
                    <div key={wh.id} className="px-4 py-3">
                      <div className="flex items-center gap-3 mb-1">
                        <div
                          className={`w-2 h-2 rounded-full flex-shrink-0 ${
                            wh.is_active ? "bg-green-500" : "bg-gray-300"
                          }`}
                        />
                        <code className="text-xs font-mono text-gray-700 flex-1 truncate">
                          {wh.url}
                        </code>
                        {wh.failure_count > 0 && (
                          <Badge variant="destructive" className="text-xs">
                            {wh.failure_count} failures
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-gray-400 pl-5">
                        Events: {wh.events.join(", ")} ·{" "}
                        {wh.last_triggered_at
                          ? `Last triggered ${formatRelativeDate(wh.last_triggered_at)}`
                          : "Never triggered"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Integrations */}
        {tab === "integrations" && (
          <div className="max-w-2xl space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Integrations</h2>

            {[
              {
                name: "Slack",
                icon: <Slack className="w-6 h-6" />,
                description:
                  "Connect Slack so your team can search the knowledge base with /ask right from any channel.",
                connected: false,
                badge: "Popular",
              },
            ].map((integration) => (
              <div
                key={integration.name}
                className="flex items-center gap-4 p-5 bg-white rounded-xl border border-gray-100 shadow-sm"
              >
                <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center flex-shrink-0">
                  {integration.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-900">{integration.name}</span>
                    {integration.badge && (
                      <Badge variant="secondary" className="text-xs">{integration.badge}</Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">{integration.description}</p>
                </div>
                <Button variant="outline" size="sm" className="flex-shrink-0 gap-1.5">
                  <ExternalLink className="w-3.5 h-3.5" />
                  {integration.connected ? "Configure" : "Connect"}
                </Button>
              </div>
            ))}

            <div className="bg-blue-50 rounded-xl p-5">
              <h3 className="font-medium text-blue-900 mb-1">Build your own integration</h3>
              <p className="text-sm text-blue-700 mb-3">
                Use our REST API and webhooks to connect KnowBase to any tool your team uses.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTab("api")}
                className="gap-1.5"
              >
                <Key className="w-3.5 h-3.5" />
                Manage API keys
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

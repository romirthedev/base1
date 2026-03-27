import Link from "next/link";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import { ArrowRight, Search, FileText, Zap, Users, Shield, BarChart3 } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-gray-900">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white text-sm font-bold">K</div>
            KnowBase
          </Link>
          <div className="flex items-center gap-4">
            <SignedOut>
              <Link href="/sign-in" className="text-sm text-gray-600 hover:text-gray-900 font-medium">
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="text-sm bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors"
              >
                Start free
              </Link>
            </SignedOut>
            <SignedIn>
              <Link
                href="/dashboard"
                className="text-sm bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors"
              >
                Go to app
              </Link>
            </SignedIn>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6 text-center max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 text-sm font-medium px-4 py-2 rounded-full mb-8">
          <Zap className="w-4 h-4" />
          AI answers from your own docs — not the internet
        </div>
        <h1 className="text-5xl font-bold text-gray-900 mb-6 leading-tight tracking-tight">
          The knowledge base your team<br />
          will actually use
        </h1>
        <p className="text-xl text-gray-500 mb-10 leading-relaxed max-w-2xl mx-auto">
          Ask any question and get an instant answer pulled from your team&apos;s docs.
          No more digging through Notion, pinging on Slack, or starting over.
          Replaces Guru, Tettra, and Slite — at half the price.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link
            href="/sign-up"
            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors text-base"
          >
            Get started free
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="#features"
            className="text-gray-600 hover:text-gray-900 font-medium text-base transition-colors"
          >
            See how it works
          </Link>
        </div>
        <p className="text-sm text-gray-400 mt-4">Free for up to 5 users · No credit card required</p>
      </section>

      {/* Demo preview */}
      <section className="px-6 max-w-5xl mx-auto mb-24">
        <div className="bg-gray-900 rounded-2xl overflow-hidden shadow-2xl border border-gray-800">
          <div className="px-4 py-3 bg-gray-800 flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="text-gray-400 text-xs ml-2 font-mono">knowbase.app/search</span>
          </div>
          <div className="p-8">
            <div className="flex items-center gap-3 bg-gray-800 rounded-xl px-4 py-3 mb-6">
              <Search className="w-5 h-5 text-gray-400" />
              <span className="text-gray-300 text-base">How do I submit a PTO request?</span>
              <div className="ml-auto flex items-center gap-1 bg-blue-600 px-3 py-1.5 rounded-lg">
                <Zap className="w-3.5 h-3.5 text-white" />
                <span className="text-white text-xs font-medium">Ask AI</span>
              </div>
            </div>
            <div className="bg-gray-800 rounded-xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center">
                  <span className="text-white text-xs font-bold">K</span>
                </div>
                <span className="text-gray-400 text-sm">KnowBase AI</span>
                <span className="ml-auto text-xs text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full">0.8s</span>
              </div>
              <p className="text-gray-200 leading-relaxed mb-4">
                To submit a PTO request, follow these steps:
              </p>
              <ol className="text-gray-300 space-y-2 text-sm pl-4">
                <li>1. Log into BambooHR at hr.company.com</li>
                <li>2. Click <strong className="text-white">Time Off</strong> in the left sidebar</li>
                <li>3. Select the dates and type (vacation, sick, personal)</li>
                <li>4. Add a note if needed and submit for manager approval</li>
                <li>5. You&apos;ll get an email confirmation within 24 hours</li>
              </ol>
              <div className="mt-4 pt-4 border-t border-gray-700 flex items-center gap-3">
                <span className="text-xs text-gray-500">Sources:</span>
                <span className="text-xs text-blue-400 bg-blue-400/10 px-2 py-1 rounded-full flex items-center gap-1">
                  <Shield className="w-3 h-3" /> HR Handbook
                </span>
                <span className="text-xs text-gray-400 px-2 py-1 rounded-full border border-gray-700">
                  PTO Policy 2024
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 bg-gray-50 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-4">
            Everything your team needs. Nothing they don&apos;t.
          </h2>
          <p className="text-gray-500 text-center mb-16 max-w-xl mx-auto">
            Three things done really well: a place to write docs, AI that answers questions from them, and ways to get your existing knowledge in.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: FileText,
                title: "Beautiful editor",
                description:
                  "Rich text with slash commands, tables, code blocks, and drag-and-drop. Feels like Notion — but faster.",
              },
              {
                icon: Search,
                title: "AI that actually works",
                description:
                  "Ask natural language questions. Get answers with citations that link back to the original doc. No hallucinations.",
              },
              {
                icon: Zap,
                title: "Instant imports",
                description:
                  "Pull in everything from Notion, Google Docs, Confluence, or plain markdown. One click, fully indexed.",
              },
              {
                icon: Users,
                title: "Slack integration",
                description:
                  "/ask in any channel and get an answer from your KB without leaving Slack. Meets people where they work.",
              },
              {
                icon: Shield,
                title: "Verified docs",
                description:
                  "Mark authoritative content as verified. AI search surfaces official docs first so the answer is always trustworthy.",
              },
              {
                icon: BarChart3,
                title: "Analytics that justify ROI",
                description:
                  "See what people search for, which questions go unanswered, and which docs are stale. Show the VP the receipts.",
              },
            ].map((f) => (
              <div key={f.title} className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Simple pricing</h2>
          <p className="text-gray-500 mb-12">Cheaper than Guru. Better than Notion wiki.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: "Free",
                price: "$0",
                period: "forever",
                description: "For small teams trying it out",
                features: [
                  "Up to 5 users",
                  "100 documents",
                  "100 AI queries/month",
                  "Basic search",
                  "Community support",
                ],
                cta: "Start free",
                href: "/sign-up",
                highlighted: false,
              },
              {
                name: "Starter",
                price: "$150",
                period: "per month",
                description: "For teams up to 20",
                features: [
                  "Up to 20 users",
                  "Unlimited documents",
                  "2,000 AI queries/month",
                  "Slack integration",
                  "Notion & Google Docs import",
                  "Analytics dashboard",
                  "Email support",
                ],
                cta: "Start free trial",
                href: "/sign-up",
                highlighted: true,
              },
              {
                name: "Pro",
                price: "$12",
                period: "per seat/month",
                description: "For larger teams",
                features: [
                  "Unlimited users",
                  "Unlimited documents",
                  "Unlimited AI queries",
                  "SSO (Google, Okta)",
                  "API access + webhooks",
                  "Browser extension",
                  "Priority support",
                ],
                cta: "Contact sales",
                href: "/sign-up",
                highlighted: false,
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl p-6 border text-left ${
                  plan.highlighted
                    ? "bg-blue-600 border-blue-600 text-white"
                    : "bg-white border-gray-200"
                }`}
              >
                <div className="mb-6">
                  <div className={`text-sm font-medium mb-1 ${plan.highlighted ? "text-blue-200" : "text-gray-500"}`}>
                    {plan.name}
                  </div>
                  <div className={`text-4xl font-bold mb-1 ${plan.highlighted ? "text-white" : "text-gray-900"}`}>
                    {plan.price}
                  </div>
                  <div className={`text-sm ${plan.highlighted ? "text-blue-200" : "text-gray-400"}`}>
                    {plan.period}
                  </div>
                </div>
                <ul className="space-y-2.5 mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className={`text-sm flex items-start gap-2 ${plan.highlighted ? "text-blue-100" : "text-gray-600"}`}>
                      <span className={`mt-0.5 ${plan.highlighted ? "text-blue-300" : "text-green-500"}`}>✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href={plan.href}
                  className={`block w-full text-center py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors ${
                    plan.highlighted
                      ? "bg-white text-blue-600 hover:bg-blue-50"
                      : "bg-gray-900 text-white hover:bg-gray-700"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-blue-600 px-6 text-center">
        <h2 className="text-3xl font-bold text-white mb-4">Stop letting knowledge get lost in Slack</h2>
        <p className="text-blue-200 mb-8 max-w-xl mx-auto">
          Get your team&apos;s knowledge organized and searchable in minutes. Import from Notion, Google Docs, or start fresh.
        </p>
        <Link
          href="/sign-up"
          className="inline-flex items-center gap-2 bg-white text-blue-600 px-6 py-3 rounded-lg font-semibold hover:bg-blue-50 transition-colors"
        >
          Start for free
          <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-gray-100 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between text-sm text-gray-400">
          <div className="flex items-center gap-2 font-medium text-gray-600">
            <div className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center text-white text-xs font-bold">K</div>
            KnowBase
          </div>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-gray-600 transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-gray-600 transition-colors">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

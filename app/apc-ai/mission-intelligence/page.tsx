import Link from "next/link";

export const MISSION_INTELLIGENCE_PROTOTYPE_META = {
  companion: "Mission Intelligence™",
  status: "DRAFT",
  connectionState: "NOT_CONNECTED",
  isSimulatedDemo: true,
} as const;

const SIMULATED_DOMAINS = [
  {
    title: "Mission Alignment & Charter Coherence (Simulated)",
    detail: "Evaluates strategic initiatives against APC long-term mission goals and ethical guardrails with zero live system mutations.",
  },
  {
    title: "Strategic Impact & Cross-Unit Synthesis (Simulated)",
    detail: "Simulated multi-horizon impact modeling, milestone readiness reviews, and strategic trade-off briefs.",
  },
  {
    title: "Executive Governance & Human Sign-Off Queue (Simulated)",
    detail: "Draft strategic advisories and simulated audit records requiring explicit human executive approval before action.",
  },
];

export default function MissionIntelligencePrototypePage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <section className="apc-card border border-amber-500/40 bg-amber-500/5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-black uppercase tracking-wide text-[#c1121f]">
            {MISSION_INTELLIGENCE_PROTOTYPE_META.status} • {MISSION_INTELLIGENCE_PROTOTYPE_META.connectionState} • isSimulatedDemo: {String(MISSION_INTELLIGENCE_PROTOTYPE_META.isSimulatedDemo)}
          </span>
          <Link href="/apc-ai" className="text-sm font-bold text-[#c1121f] hover:underline">
            ← Back to APC AI
          </Link>
        </div>
        <h1 className="mt-2 text-3xl font-black">Mission Intelligence™ — Strategic Alignment &amp; Impact Sandbox</h1>
        <p className="mt-2 text-zinc-600">
          Nonconnected prototype for mission alignment, strategic impact analysis, and executive governance readiness. No live external APIs, automated policy changes, financial execution, or database writes are active.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {SIMULATED_DOMAINS.map((item) => (
          <article key={item.title} className="apc-card p-5">
            <div className="text-xs font-bold uppercase text-amber-700">isSimulatedDemo: true</div>
            <h2 className="mt-1 text-lg font-black">{item.title}</h2>
            <p className="mt-2 text-sm text-zinc-600">{item.detail}</p>
          </article>
        ))}
      </section>

      <section className="apc-card p-6">
        <h2 className="text-xl font-black">Strict Scope &amp; Companion Boundaries</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-zinc-600">
          <li><strong>Mission Intelligence™:</strong> Mission alignment, strategic impact synthesis, and human-gated governance advisories.</li>
          <li><strong>LHM™ (Logical Human Mentor):</strong> Separate personal and organizational development companion (APC Leadership pilot, 8 interaction modes).</li>
          <li><strong>HERMES™:</strong> Separate enterprise resource coordination, logistics, and operational workflow planner.</li>
          <li><strong>APC Command AI:</strong> Separate companion framework orchestration layer.</li>
          <li><strong>Human Authority Gate:</strong> Mission Intelligence™ cannot autonomously execute strategic directives, financial actions, or permission/RLS changes.</li>
        </ul>
      </section>
    </main>
  );
}

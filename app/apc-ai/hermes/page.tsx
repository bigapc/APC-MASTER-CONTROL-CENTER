import Link from "next/link";

export const HERMES_PROTOTYPE_META = {
  companion: "HERMES™",
  status: "DRAFT",
  connectionState: "NOT_CONNECTED",
  isSimulatedDemo: true,
} as const;

const SIMULATED_DOMAINS = [
  {
    title: "Resource Overview (Simulated)",
    detail: "Unit capacity, operational readiness, and cross-entity resource allocation snapshots with zero live system mutations.",
  },
  {
    title: "Operations & Workflow Planner (Simulated)",
    detail: "Structured checklists, bottleneck identification, and resource trade-off options across approved APC workflows.",
  },
  {
    title: "Human Approval & Audit Queue (Simulated)",
    detail: "Draft recommendations and simulated audit records requiring explicit human sign-off before any action.",
  },
];

export default function HermesPrototypePage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <section className="apc-card border border-amber-500/40 bg-amber-500/5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-black uppercase tracking-wide text-[#c1121f]">
            {HERMES_PROTOTYPE_META.status} • {HERMES_PROTOTYPE_META.connectionState} • isSimulatedDemo: {String(HERMES_PROTOTYPE_META.isSimulatedDemo)}
          </span>
          <Link href="/apc-ai" className="text-sm font-bold text-[#c1121f] hover:underline">
            ← Back to APC AI
          </Link>
        </div>
        <h1 className="mt-2 text-3xl font-black">HERMES™ — Enterprise Resource &amp; Operations Sandbox</h1>
        <p className="mt-2 text-zinc-600">
          Nonconnected prototype for enterprise resource coordination, operational planning, and human-approved workflow readiness. No live external APIs, financial execution, role changes, or database writes are active.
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
          <li><strong>HERMES™:</strong> Enterprise and resource management, logistics coordination, and human-gated operational planning.</li>
          <li><strong>LHM™ (Logical Human Mentor):</strong> Separate personal and organizational development companion (APC Leadership pilot, 8 interaction modes).</li>
          <li><strong>APC Command AI &amp; Mission Intelligence™:</strong> Separate framework orchestration and strategic mission alignment systems.</li>
          <li><strong>Human Authority Gate:</strong> HERMES™ cannot autonomously execute financial actions, alter permissions/RLS policies, or modify live systems.</li>
        </ul>
      </section>
    </main>
  );
}

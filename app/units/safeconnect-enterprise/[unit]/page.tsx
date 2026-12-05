import AuthGuard from "@/components/AuthGuard";
import ExecutiveLayout from "@/components/layouts/ExecutiveLayout";
import Link from "next/link";
import {
  SAFECONNECT_ACADEMY_MANUALS,
  getSafeConnectEnterpriseWorkspace,
  SAFECONNECT_ENTERPRISE_UNITS,
} from "@/lib/safeconnectEnterprise";

export function generateStaticParams() {
  return SAFECONNECT_ENTERPRISE_UNITS.map((unit) => ({ unit: unit.routeSegment }));
}

export default async function SafeConnectEnterpriseUnitPage({
  params,
}: {
  params: Promise<{ unit: string }>;
}) {
  const { unit } = await params;
  const workspace = getSafeConnectEnterpriseWorkspace(unit);

  return (
    <AuthGuard>
      <ExecutiveLayout>
        {workspace ? (
          <div className="space-y-8">
            <section className="apc-card-dark p-8">
              <Link href="/units/safeconnect-enterprise" className="text-sm font-black text-red-200 hover:underline">
                ← SafeConnect Enterprise
              </Link>
              <p className="apc-badge mt-5">SafeConnect Family Unit</p>
              <h1 className="mt-4 text-4xl font-black text-white">{workspace.name}</h1>
              <p className="mt-4 max-w-3xl text-zinc-300">{workspace.summary}</p>
            </section>

            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {[
                ["Unit ID", workspace.unitId],
                ["Development", workspace.developmentStatus],
                ["Integration", workspace.integrationStatus.replaceAll("_", " ")],
                ["Permission", workspace.permissionScope.replaceAll("_", " ")],
              ].map(([label, value]) => (
                <article key={label} className="apc-card p-5">
                  <p className="text-xs font-black uppercase tracking-wide text-zinc-500">{label}</p>
                  <p className="mt-3 font-black">{value}</p>
                </article>
              ))}
            </section>

            {workspace.unitId === "SAFECONNECT" ? (
              <section className="grid gap-4 md:grid-cols-3">
                {[
                  ["Dispatcher Control", "/dispatch", "Proof, status, and queue architecture"],
                  ["Incident Routing", "/incidents", "Authorized incident review and routing"],
                  ["Proof Audit", "/units/safeconnect-enterprise/safeconnect", "Court-compliant proof framework"],
                ].map(([title, route, detail]) => (
                  <Link key={title} href={route} className="apc-card p-5 hover:border-red-300">
                    <h2 className="font-black">{title}</h2>
                    <p className="mt-2 text-sm text-zinc-600">{detail}</p>
                  </Link>
                ))}
              </section>
            ) : null}

            <section className="grid gap-4 lg:grid-cols-2">
              <article className="apc-card p-6">
                <h2 className="text-xl font-black">Operating Capabilities</h2>
                <ul className="mt-4 space-y-2 text-sm text-zinc-600">
                  {workspace.capabilities.map((capability) => (
                    <li key={capability}>• {capability}</li>
                  ))}
                </ul>
              </article>
              <article className="apc-card p-6">
                <h2 className="text-xl font-black">Integration Blockers</h2>
                <ul className="mt-4 space-y-2 text-sm text-zinc-600">
                  {workspace.blockers.map((blocker) => (
                    <li key={blocker}>• {blocker}</li>
                  ))}
                </ul>
              </article>
            </section>

            {workspace.unitId === "SAFECONNECT_ACADEMY" ? (
              <section className="apc-card p-6">
                <h2 className="text-xl font-black">Planned Training Manuals</h2>
                <p className="mt-2 text-sm text-zinc-600">
                  Curriculum items are planned only. No completions or certifications are represented.
                </p>
                <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {SAFECONNECT_ACADEMY_MANUALS.map((manual, index) => (
                    <article key={manual} className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                      <p className="text-xs font-black uppercase tracking-wide text-[#c1121f]">Manual {index + 1}</p>
                      <p className="mt-2 text-sm font-bold">{manual}</p>
                      <p className="mt-2 text-xs text-zinc-500">PLANNED · NOT PUBLISHED</p>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}

            {workspace.unitId === "SAFECONNECT_JOBS" ? (
              <section className="apc-card border-yellow-200 bg-yellow-50 p-6">
                <h2 className="text-xl font-black text-yellow-950">Hiring Activation Blocked</h2>
                <p className="mt-2 text-sm text-yellow-900">
                  Real listings, applicant collection, background screening, and external
                  employment integrations are not active.
                </p>
              </section>
            ) : null}

            <section className="apc-card p-6">
              <h2 className="text-xl font-black">Audit and Access Reference</h2>
              <p className="mt-3 break-all text-sm text-zinc-600">{workspace.auditReference}</p>
              <p className="mt-3 text-xs font-bold uppercase tracking-wide text-zinc-500">
                No live production data or new access grants are associated with this workspace.
              </p>
            </section>
          </div>
        ) : (
          <section className="apc-card p-8">
            <h1 className="text-3xl font-black">Unit workspace not found</h1>
            <Link href="/units/safeconnect-enterprise" className="mt-4 inline-block font-black text-[#c1121f]">
              Return to SafeConnect Enterprise
            </Link>
          </section>
        )}
      </ExecutiveLayout>
    </AuthGuard>
  );
}

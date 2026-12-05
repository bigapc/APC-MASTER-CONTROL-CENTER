import Link from "next/link";
import {
  buildSafeConnectEnterpriseOverview,
  SAFECONNECT_ENTERPRISE_UNITS,
} from "@/lib/safeconnectEnterprise";

export default function SafeConnectEnterpriseDashboard() {
  const overview = buildSafeConnectEnterpriseOverview();

  return (
    <div className="space-y-8">
      <section className="apc-card-dark p-8">
        <Link href="/units" className="text-sm font-black text-red-200 hover:underline">
          ← APC Unit Registry
        </Link>
        <p className="apc-badge mt-5">SafeConnect Family</p>
        <h1 className="mt-4 text-4xl font-black text-white">SafeConnect Enterprise</h1>
        <p className="mt-4 max-w-3xl text-zinc-300">
          Enterprise oversight for five independent operating units. Shared oversight does not
          grant shared unrestricted data access.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {[
          ["Family Units", overview.familyUnitCount, "Verified registry count"],
          ["System Health", "Unknown", "No live source connected"],
          ["Pending Approvals", overview.pendingApprovals, "No verified approval queue"],
          ["Authorized Activity", overview.authorizedActivityCount, "No verified activity source"],
          ["Unit Alerts", overview.unitAlertCount, overview.unitAlertStatus.replaceAll("_", " ")],
        ].map(([label, value, detail]) => (
          <article key={String(label)} className="apc-card p-5">
            <p className="text-xs font-black uppercase tracking-wide text-zinc-500">{label}</p>
            <p className="mt-3 text-3xl font-black">{value}</p>
            <p className="mt-2 text-xs text-zinc-500">{detail}</p>
          </article>
        ))}
      </section>

      <section>
        <h2 className="text-2xl font-black">Five Operating Units</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {SAFECONNECT_ENTERPRISE_UNITS.map((unit) => (
            <article key={unit.unitId} className="apc-card p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-black">{unit.name}</h3>
                <span className="rounded-full bg-zinc-900 px-2 py-1 text-[10px] font-black text-white">
                  {unit.developmentStatus}
                </span>
              </div>
              <p className="mt-3 text-sm leading-6 text-zinc-600">{unit.summary}</p>
              <dl className="mt-4 space-y-2 text-xs text-zinc-500">
                <div><dt className="inline font-black">Unit ID: </dt><dd className="inline">{unit.unitId}</dd></div>
                <div><dt className="inline font-black">Integration: </dt><dd className="inline">{unit.integrationStatus.replaceAll("_", " ")}</dd></div>
                <div><dt className="inline font-black">Permission: </dt><dd className="inline">{unit.permissionScope}</dd></div>
                <div><dt className="inline font-black">Audit: </dt><dd className="inline break-all">{unit.auditReference}</dd></div>
              </dl>
              <Link
                href={`/units/safeconnect-enterprise/${unit.routeSegment}`}
                className="mt-5 inline-flex rounded-lg bg-[#c1121f] px-4 py-2 text-sm font-black text-white"
              >
                Open workspace
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="apc-card p-6">
          <p className="apc-badge">Shared Enterprise Services</p>
          <h2 className="mt-4 text-xl font-black">Authorized Oversight Only</h2>
          <ul className="mt-4 space-y-2 text-sm text-zinc-600">
            <li>Unit directory and registered audit references</li>
            <li>Approved organizational standards</li>
            <li>Authorized partner references</li>
            <li>Training standards and completion architecture</li>
            <li>Enterprise reporting with verified sources</li>
          </ul>
        </article>
        <article className="apc-card p-6">
          <p className="apc-badge">Data Boundary Control</p>
          <h2 className="mt-4 text-xl font-black">Independent Unit Records</h2>
          <p className="mt-3 text-sm leading-6 text-zinc-600">
            No new production grants or cross-unit access are implied. Shared oversight
            requires existing authorization and an approved audit source.
          </p>
        </article>
      </section>
    </div>
  );
}

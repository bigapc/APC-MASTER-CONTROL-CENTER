import Link from "next/link";
import {
  APC_OFFICIAL_CATEGORIES,
  buildOfficialRegistryOverview,
  getOfficialUnitsByCategory,
} from "@/lib/apcOfficialRegistry";

function statusClass(status: string) {
  if (status === "ACTIVE") return "apc-status-green";
  if (status === "DEMO") return "apc-status-yellow";
  if (status === "PLANNED") return "border border-zinc-300 bg-zinc-100 text-zinc-700";
  return "apc-status-black";
}

export default function OfficialRegistryDashboard({
  compact = false,
}: {
  compact?: boolean;
}) {
  const overview = buildOfficialRegistryOverview();

  return (
    <section className="apc-card p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="apc-badge">Official APC Registry</p>
          <h2 className="mt-3 text-2xl font-black">Six-Category Enterprise Overview</h2>
          <p className="mt-2 max-w-3xl text-sm text-zinc-600">
            Verified directory structure with separate unit IDs, development states,
            integration boundaries, permission classifications, and audit references.
          </p>
        </div>
        {compact ? (
          <Link href="/units" className="font-bold text-[#c1121f] hover:underline">
            Open full registry
          </Link>
        ) : null}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        {[
          ["Categories", overview.categoryCount],
          ["Units", overview.unitCount],
          ["Active", overview.activeCount],
          ["Prototype", overview.prototypeCount],
          ["Planned", overview.plannedCount],
          ["Demo", overview.demoCount],
          ["Not connected", overview.notConnectedCount],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">{label}</p>
            <p className="mt-2 text-3xl font-black">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {APC_OFFICIAL_CATEGORIES.map((category) => {
          const units = getOfficialUnitsByCategory(category.id);
          return (
            <article key={category.id} className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-wide text-[#c1121f]">
                    {units.length} unit{units.length === 1 ? "" : "s"}
                  </p>
                  <h3 className="mt-2 font-black">{category.name}</h3>
                </div>
                <Link
                  href={category.route}
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-black"
                >
                  Open
                </Link>
              </div>
              <p className="mt-3 text-sm leading-6 text-zinc-600">{category.description}</p>
              {!compact ? (
                <div className="mt-4 space-y-2">
                  {units.map((unit) => (
                    <div key={unit.id} className="rounded-xl border border-zinc-200 bg-white p-3">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-black">{unit.name}</p>
                        <span className={`rounded-full px-2 py-1 text-[10px] font-black ${statusClass(unit.developmentStatus)}`}>
                          {unit.developmentStatus.replaceAll("_", " ")}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-zinc-600">{unit.description}</p>
                      <p className="mt-2 text-xs text-zinc-500">
                        Owner: {unit.ownerAdministrator} · Integration: {unit.integrationStatus.replaceAll("_", " ")}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        Permission: {unit.permissionClassification.replaceAll("_", " ")}
                      </p>
                      <p className="mt-1 break-all text-xs text-zinc-400">
                        Audit: {unit.auditHistoryReference}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}

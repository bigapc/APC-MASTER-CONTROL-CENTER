import AuthGuard from "@/components/AuthGuard";
import ExecutiveLayout from "@/components/layouts/ExecutiveLayout";
import Link from "next/link";
import {
  getOfficialCategory,
  getOfficialUnitsByCategory,
  type APCOfficialCategoryId,
} from "@/lib/apcOfficialRegistry";

export function generateStaticParams() {
  return [
    { category: "safeconnect-enterprise" },
    { category: "apc-media-entertainment-creative" },
    { category: "apc-printing-apparel" },
    { category: "ecochain-gamify" },
    { category: "apc-financial-payment-concepts" },
    { category: "apc-intelligence-technology" },
  ];
}

export default async function OfficialCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const categoryId = category as APCOfficialCategoryId;
  const categoryDetails = getOfficialCategory(categoryId);
  const units = getOfficialUnitsByCategory(categoryId);

  return (
    <AuthGuard>
      <ExecutiveLayout>
        <div className="space-y-8">
          <section className="apc-card-dark p-8">
            <Link href="/units" className="text-sm font-black text-red-200 hover:underline">
              ← APC Unit Registry
            </Link>
            {categoryDetails ? (
              <>
                <p className="apc-badge mt-5">Official Category</p>
                <h1 className="mt-4 text-4xl font-black text-white">{categoryDetails.name}</h1>
                <p className="mt-4 max-w-3xl text-zinc-300">{categoryDetails.description}</p>
              </>
            ) : (
              <>
                <p className="apc-badge mt-5">Registry Validation</p>
                <h1 className="mt-4 text-4xl font-black text-white">Category Not Found</h1>
                <p className="mt-4 text-zinc-300">
                  This category is not part of the official APC six-category registry.
                </p>
              </>
            )}
          </section>

          {categoryDetails ? (
            units.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {units.map((unit) => (
                  <article key={unit.id} className="apc-card p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-black">{unit.name}</h2>
                      <span className="rounded-full bg-zinc-900 px-2 py-1 text-[10px] font-black uppercase text-white">
                        {unit.developmentStatus.replaceAll("_", " ")}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-zinc-600">{unit.description}</p>
                    <dl className="mt-5 space-y-3 text-sm">
                      <div>
                        <dt className="text-xs font-black uppercase tracking-wide text-zinc-400">Owner / Administrator</dt>
                        <dd className="mt-1 font-bold">{unit.ownerAdministrator}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-black uppercase tracking-wide text-zinc-400">Development Status</dt>
                        <dd className="mt-1">{unit.developmentStatus.replaceAll("_", " ")}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-black uppercase tracking-wide text-zinc-400">Integration Status</dt>
                        <dd className="mt-1">{unit.integrationStatus.replaceAll("_", " ")}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-black uppercase tracking-wide text-zinc-400">Permission Classification</dt>
                        <dd className="mt-1">{unit.permissionClassification.replaceAll("_", " ")}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-black uppercase tracking-wide text-zinc-400">Audit History Reference</dt>
                        <dd className="mt-1 break-all text-zinc-600">{unit.auditHistoryReference}</dd>
                      </div>
                    </dl>
                    {categoryId === "apc-financial-payment-concepts" ? (
                      <p className="mt-5 rounded-xl border border-yellow-300 bg-yellow-50 p-3 text-xs font-bold text-yellow-900">
                        Planned concept only. No financial service or payment processing is active.
                      </p>
                    ) : null}
                    {unit.permissionClassification === "HUMAN_APPROVAL_REQUIRED" ? (
                      <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-900">
                        Human approval required. No autonomous dispatch or execution.
                      </p>
                    ) : null}
                  </article>
                ))}
              </div>
            ) : (
              <section className="apc-card p-6">
                <h2 className="text-xl font-black">No units registered</h2>
                <p className="mt-2 text-sm text-zinc-600">
                  New units must be approved and added through the controlled registry process.
                </p>
              </section>
            )
          ) : null}
        </div>
      </ExecutiveLayout>
    </AuthGuard>
  );
}

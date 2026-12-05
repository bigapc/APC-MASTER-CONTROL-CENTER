"use client";

import Link from "next/link";

const links = [
  ["/dashboard", "Dashboard"],
  ["/executive-command", "Executive Command"],
  ["/units", "APC Unit Registry"],
  ["/units/safeconnect-enterprise", "SafeConnect Enterprise"],
  ["/units/apc-media-entertainment-creative", "APC Media & Creative"],
  ["/units/apc-printing-apparel", "APC Printing & Apparel"],
  ["/units/ecochain-gamify", "EcoChain Gamify"],
  ["/units/apc-financial-payment-concepts", "APC Financial & Payments"],
  ["/units/apc-intelligence-technology", "APC Intelligence & Technology"],
  ["/apc-ai", "APC AI"],
  ["/academy", "APC Academy"],
  ["/work", "Work Management"],
  ["/incidents", "Incident Command"],
  ["/gateway", "Integration Gateway"],
  ["/access-management", "Access Management"],
  ["/access-audit", "Access Audit"],
  ["/governance", "Governance"],
  ["/organization", "Organization"],
  ["/personnel", "Personnel"],
  ["/integrations", "Integrations"],
  ["/operations", "Operations"],
  ["/communications", "Communications"],
  ["/admin-roles", "Admin Roles"],
  ["/apps", "Applications"],
  ["/dispatch", "Dispatch"],
  ["/analytics", "Analytics"],
  ["/organizations", "Organizations"],
  ["/audit-logs", "Audit Logs"],
  ["/settings", "Settings"],
];

export default function CommandSidebar() {
  return (
    <aside className="w-72 bg-black text-white">
      <div className="border-b border-white/10 p-6">
        <h2 className="text-2xl font-black tracking-tight">APC</h2>
        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#c1121f]">
          Master Control
        </p>
      </div>

      <nav className="space-y-2 p-4">
        {links.map(([link, label]) => (
          <Link
            key={link}
            href={link}
            className="block rounded-xl p-3 hover:bg-zinc-900"
          >
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

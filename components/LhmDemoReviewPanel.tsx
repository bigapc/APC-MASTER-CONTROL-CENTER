import React from "react";
import { buildLhmDemoReviewSnapshot } from "@/lib/ai/lhm/demo-review-snapshot";

export interface LhmDemoReviewPanelProps {
  readonly className?: string;
}

export const LhmDemoReviewPanel: React.FC<LhmDemoReviewPanelProps> = ({
  className = "",
}) => {
  const snapshot = buildLhmDemoReviewSnapshot();

  return (
    <section
      aria-label="LHM Simulated Demo Review"
      className={className}
      data-simulated-demo="true"
      data-connection-status="NOT_CONNECTED"
    >
      <header>
        <h2>LHM™ Demo Review (Simulated / Read-Only)</h2>
        <p>
          Status: <strong>DRAFT</strong> · Connection:{" "}
          <strong>{snapshot.connectionStatus}</strong> · Simulated Demo:{" "}
          <strong>{String(snapshot.isSimulatedDemo)}</strong> · Human Approval
          Required: <strong>{String(snapshot.requiresHumanApproval)}</strong>
        </p>
      </header>

      <div>
        <h3>Knowledge Registry ({snapshot.knowledgeCount} Sources)</h3>
        <p>IDs: {snapshot.knowledgeIds.join(", ")}</p>
        <p>Classifications: {snapshot.classifications.join(", ")}</p>
      </div>

      <div>
        <h3>Draft Subscription Tiers (Non-Binding)</h3>
        <ul>
          {snapshot.catalogTiers.map((tier) => (
            <li key={tier.tierId}>
              <strong>{tier.tierId}</strong> ({tier.sku}) — $
              {tier.simulatedMonthlyUsd}/mo or ${tier.simulatedAnnualUsd}/yr ·{" "}
              {tier.lifecycleStatus} · {tier.connectionStatus} · Binding:{" "}
              {String(tier.isBindingOffer)}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

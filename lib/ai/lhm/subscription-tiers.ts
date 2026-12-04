export const LHM_SUBSCRIPTION_TIERS = [
  {
    "id": "tier-unit-starter",
    "name": "Unit Starter",
    "audience": "Single-unit operators & pilot teams",
    "billingModel": "DRAFT_PLACEHOLDER",
    "features": [
      "LHM leadership pilot access",
      "Basic draft SOP lookup",
      "Nonconnected sandbox simulation"
    ],
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "tier-franchise-pro",
    "name": "Franchise Pro",
    "audience": "Multi-unit franchise operators",
    "billingModel": "DRAFT_PLACEHOLDER",
    "features": [
      "Franchise brand & ops playbooks",
      "Scoped team training modes",
      "Draft compliance checklists"
    ],
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "tier-platform-suite",
    "name": "Platform Suite",
    "audience": "Enterprise APC control-plane leadership",
    "billingModel": "DRAFT_PLACEHOLDER",
    "features": [
      "Full APC-KNOW governance registry",
      "Cross-module leadership workspaces",
      "Audit & escalation workflows (simulated)"
    ],
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "tier-paycard-connect",
    "name": "PayCard Connect",
    "audience": "APC Daily PayCard program partners",
    "billingModel": "DRAFT_PLACEHOLDER",
    "features": [
      "PayCard onboarding & program guide",
      "Partner readiness workflows",
      "Nonconnected demo support"
    ],
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  }
] as const;

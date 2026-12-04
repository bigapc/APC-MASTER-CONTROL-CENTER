import type { LhmKnowledgeSource } from './types.ts';

export const LHM_KNOWLEDGE_REGISTRY: readonly LhmKnowledgeSource[] = [
  {
    "id": "APC-KNOW-001",
    "title": "APC Mission, Core Values & Philosophy",
    "domain": "governance",
    "classification": "public_approved",
    "permittedConsumers": [
      "LHM",
      "APC Academy",
      "Public Bot"
    ],
    "summary": "Draft placeholder for APC mission, core values, and operating principles.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "APC-KNOW-002",
    "title": "APC Leadership & Executive Playbook",
    "domain": "leadership",
    "classification": "leadership_restricted",
    "permittedConsumers": [
      "LHM (apc_leadership)",
      "APC Command AI"
    ],
    "summary": "Draft placeholder for leadership alignment and executive decision guardrails.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "APC-KNOW-003",
    "title": "SafeConnect & CSC 2.0 Operational SOPs",
    "domain": "operations",
    "classification": "operator_scoped",
    "permittedConsumers": [
      "LHM",
      "SafeConnect Ops Bot",
      "HERMES"
    ],
    "summary": "Draft placeholder for SafeConnect and CSC 2.0 courier and proof-of-service SOPs.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "APC-KNOW-004",
    "title": "APC Academy Bot Governance & Compliance Manual",
    "domain": "academy",
    "classification": "academy_certified",
    "permittedConsumers": [
      "LHM",
      "APC Academy",
      "Bot Studio"
    ],
    "summary": "Draft placeholder for APC Academy bot governance, certification, and compliance.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "APC-KNOW-005",
    "title": "APC Daily PayCard Program & Onboarding Guide",
    "domain": "operations",
    "classification": "partner_approved",
    "permittedConsumers": [
      "LHM",
      "PayCard Support Bot",
      "Partner Portal"
    ],
    "summary": "Draft placeholder for APC Daily PayCard program rules and partner onboarding.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "APC-KNOW-006",
    "title": "APC Employee Handbook & Workplace Conduct Standards",
    "domain": "governance",
    "classification": "internal_staff",
    "permittedConsumers": [
      "LHM (apc_leadership)",
      "HR Compliance Bot"
    ],
    "summary": "Draft placeholder for internal workplace conduct, policies, and HR standards.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "APC-KNOW-007",
    "title": "APC Franchise Operations & Brand Standards Guide",
    "domain": "operations",
    "classification": "franchise_approved",
    "permittedConsumers": [
      "LHM",
      "Franchise Ops Bot",
      "Brand Portal"
    ],
    "summary": "Draft placeholder for franchise operations, territory rules, and brand standards.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "APC-KNOW-008",
    "title": "APC Data Privacy, Incident Escalation & Audit Policy",
    "domain": "governance",
    "classification": "leadership_restricted",
    "permittedConsumers": [
      "LHM (apc_leadership)",
      "Mission Intelligence",
      "Audit Bot"
    ],
    "summary": "Draft placeholder for data privacy boundaries, incident escalation, and audit rules.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  }
] as const;

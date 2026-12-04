import type { LhmKnowledgeSource } from './types';

export const LHM_KNOWLEDGE_REGISTRY: readonly LhmKnowledgeSource[] = [
  {
    "id": "APC-KNOW-001",
    "title": "APC Mission, Core Values & Philosophy",
    "domain": "governance",
    "summary": "Draft placeholder for APC mission, core values, and operating principles.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "APC-KNOW-002",
    "title": "APC Leadership & Executive Playbook",
    "domain": "leadership",
    "summary": "Draft placeholder for leadership alignment and decision guardrails.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "APC-KNOW-003",
    "title": "SafeConnect & CSC 2.0 Operational SOPs",
    "domain": "operations",
    "summary": "Draft placeholder for SafeConnect and CSC 2.0 operational procedures.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "APC-KNOW-004",
    "title": "APC Academy Bot Governance & Compliance Manual",
    "domain": "academy",
    "summary": "Draft placeholder for APC Academy bot governance and compliance.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "APC-KNOW-005",
    "title": "APC Daily PayCard Program & Onboarding Guide",
    "domain": "operations",
    "summary": "Draft placeholder for APC Daily PayCard program onboarding.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "APC-KNOW-006",
    "title": "APC Employee Handbook & Workplace Conduct Standards",
    "domain": "governance",
    "summary": "Draft placeholder for internal workplace conduct and HR standards.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "APC-KNOW-007",
    "title": "APC Franchise Operations & Brand Standards Guide",
    "domain": "operations",
    "summary": "Draft placeholder for franchise operations and brand standards.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "APC-KNOW-008",
    "title": "APC Data Privacy, Incident Escalation & Audit Policy",
    "domain": "governance",
    "summary": "Draft placeholder for privacy boundaries, incident escalation, and audit rules.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  }
] as const;

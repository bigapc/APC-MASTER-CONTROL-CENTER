import type { AccessClassification } from '../../bot-studio/catalog.ts';

export type LhmAccessClassification = AccessClassification;
export type LhmDraftLifecycleStatus =
  | 'DRAFT'
  | 'NOT_CONNECTED'
  | 'PENDING_HUMAN_REVIEW';
export type LhmConnectionBoundaryStatus = 'NOT_CONNECTED';

export interface LhmSimulatedBoundary {
  readonly isSimulatedDemo: true;
  readonly environment: 'DEMO_SANDBOX';
  readonly connectionStatus: LhmConnectionBoundaryStatus;
  readonly requiresHumanApproval: true;
  readonly liveMutationBlocked: true;
}

export interface LhmKnowledgeSourceRecord {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly owner: string;
  readonly accessClassification: LhmAccessClassification;
  readonly lifecycleStatus: LhmDraftLifecycleStatus;
  readonly connectionStatus: LhmConnectionBoundaryStatus;
  readonly summary: string;
  readonly tags: readonly string[];
  readonly requiresHumanApproval: true;
  readonly updatedAt: string;
  readonly boundary: LhmSimulatedBoundary;
}

export interface LhmKnowledgeQueryFilter {
  accessClassification?: LhmAccessClassification;
  lifecycleStatus?: LhmDraftLifecycleStatus;
  owner?: string;
  tag?: string;
  search?: string;
}

export const LHM_SIMULATED_BOUNDARY: LhmSimulatedBoundary = Object.freeze({
  isSimulatedDemo: true,
  environment: 'DEMO_SANDBOX',
  connectionStatus: 'NOT_CONNECTED',
  requiresHumanApproval: true,
  liveMutationBlocked: true,
});

function freezeSource(
  source: LhmKnowledgeSourceRecord,
): LhmKnowledgeSourceRecord {
  return Object.freeze({
    ...source,
    tags: Object.freeze([...source.tags]),
    boundary: Object.freeze({ ...source.boundary }),
  });
}

const draftSources: LhmKnowledgeSourceRecord[] = [
  {
    id: 'APC-KNOW-001',
    slug: 'apc-mcc-public-platform-overview',
    title: 'APC Master Control Center — Public Platform Overview',
    owner: 'APC Platform Governance',
    accessClassification: 'public_approved',
    lifecycleStatus: 'DRAFT',
    connectionStatus: 'NOT_CONNECTED',
    summary:
      'Draft public-approved overview of APC-MCC architecture, modular governance, and simulated demo boundaries.',
    tags: ['apc-mcc', 'public', 'overview', 'draft'],
    requiresHumanApproval: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
    boundary: LHM_SIMULATED_BOUNDARY,
  },
  {
    id: 'APC-KNOW-002',
    slug: 'lhm-leadership-pilot-charter',
    title: 'LHM™ Leadership Pilot Charter & Guardrails',
    owner: 'APC Executive Leadership',
    accessClassification: 'leadership_restricted',
    lifecycleStatus: 'DRAFT',
    connectionStatus: 'NOT_CONNECTED',
    summary:
      'Leadership-restricted draft charter governing LHM™ pilot boundaries and explicit human sign-off rules.',
    tags: ['lhm', 'leadership', 'pilot', 'restricted'],
    requiresHumanApproval: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
    boundary: LHM_SIMULATED_BOUNDARY,
  },
  {
    id: 'APC-KNOW-003',
    slug: 'safeconnect-operator-dispatch-protocol',
    title: 'SafeConnect Operator & Dispatch Protocol',
    owner: 'SafeConnect Operations',
    accessClassification: 'operator_scoped',
    lifecycleStatus: 'DRAFT',
    connectionStatus: 'NOT_CONNECTED',
    summary:
      'Operator-scoped draft protocol for dispatch handoffs, proof-of-service workflows, and human verification.',
    tags: ['safeconnect', 'operator', 'dispatch', 'protocol'],
    requiresHumanApproval: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
    boundary: LHM_SIMULATED_BOUNDARY,
  },
  {
    id: 'APC-KNOW-004',
    slug: 'apc-academy-certification-matrix',
    title: 'APC Academy Certification & Curriculum Matrix',
    owner: 'APC Academy',
    accessClassification: 'academy_certified',
    lifecycleStatus: 'DRAFT',
    connectionStatus: 'NOT_CONNECTED',
    summary:
      'Academy-certified draft curriculum reference scoped to certified training modules and evaluation standards.',
    tags: ['academy', 'certification', 'curriculum', 'training'],
    requiresHumanApproval: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
    boundary: LHM_SIMULATED_BOUNDARY,
  },
  {
    id: 'APC-KNOW-005',
    slug: 'apc-daily-paycard-partner-brief',
    title: 'APC Daily PayCard Partner Integration Brief',
    owner: 'APC FinOps & Partnerships',
    accessClassification: 'partner_approved',
    lifecycleStatus: 'DRAFT',
    connectionStatus: 'NOT_CONNECTED',
    summary:
      'Partner-approved draft brief covering APC Daily PayCard sandbox boundaries and non-connected status.',
    tags: ['paycard', 'partner', 'integration', 'sandbox'],
    requiresHumanApproval: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
    boundary: LHM_SIMULATED_BOUNDARY,
  },
  {
    id: 'APC-KNOW-006',
    slug: 'apc-internal-incident-triage-runbook',
    title: 'APC Internal Staff Incident & Triage Runbook',
    owner: 'APC Internal Operations',
    accessClassification: 'internal_staff',
    lifecycleStatus: 'DRAFT',
    connectionStatus: 'NOT_CONNECTED',
    summary:
      'Internal-staff draft runbook for simulated incident triage, audit checks, and human escalation.',
    tags: ['internal', 'staff', 'incident', 'runbook'],
    requiresHumanApproval: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
    boundary: LHM_SIMULATED_BOUNDARY,
  },
  {
    id: 'APC-KNOW-007',
    slug: 'apc-franchise-onboarding-standards',
    title: 'APC Franchise Onboarding & Compliance Standards',
    owner: 'APC Franchise & Field Ops',
    accessClassification: 'franchise_approved',
    lifecycleStatus: 'DRAFT',
    connectionStatus: 'NOT_CONNECTED',
    summary:
      'Franchise-approved draft standards outline kept in DRAFT and NOT_CONNECTED demo mode pending review.',
    tags: ['franchise', 'onboarding', 'standards', 'compliance'],
    requiresHumanApproval: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
    boundary: LHM_SIMULATED_BOUNDARY,
  },
  {
    id: 'APC-KNOW-008',
    slug: 'ecochain-operator-sustainability-guide',
    title: 'EcoChain Operator & Sustainability Playbook',
    owner: 'EcoChain Operations',
    accessClassification: 'operator_scoped',
    lifecycleStatus: 'DRAFT',
    connectionStatus: 'NOT_CONNECTED',
    summary:
      'Operator-scoped draft playbook for EcoChain program workflows and simulated demo checkpoints.',
    tags: ['ecochain', 'operator', 'sustainability', 'playbook'],
    requiresHumanApproval: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
    boundary: LHM_SIMULATED_BOUNDARY,
  },
];

export const LHM_DRAFT_KNOWLEDGE_SOURCES: readonly LhmKnowledgeSourceRecord[] =
  Object.freeze(draftSources.map(freezeSource));

export class LhmKnowledgeRegistry {
  private readonly recordsById: Map<string, LhmKnowledgeSourceRecord>;

  constructor(
    initialSources: readonly LhmKnowledgeSourceRecord[] =
      LHM_DRAFT_KNOWLEDGE_SOURCES,
  ) {
    this.recordsById = new Map<string, LhmKnowledgeSourceRecord>();

    for (const source of initialSources) {
      this.assertSafeDemoBoundary(source);
      this.recordsById.set(source.id, freezeSource(source));
    }
  }

  private assertSafeDemoBoundary(source: LhmKnowledgeSourceRecord): void {
    if (
      source.lifecycleStatus !== 'DRAFT' ||
      source.boundary.isSimulatedDemo !== true ||
      source.boundary.environment !== 'DEMO_SANDBOX' ||
      source.boundary.connectionStatus !== 'NOT_CONNECTED' ||
      source.boundary.requiresHumanApproval !== true ||
      source.boundary.liveMutationBlocked !== true ||
      source.connectionStatus !== 'NOT_CONNECTED' ||
      source.requiresHumanApproval !== true
    ) {
      throw new Error(
        `[LHM_KNOWLEDGE_BOUNDARY_ERROR] Knowledge source "${source.id}" must remain simulated, DRAFT, human-reviewed, and NOT_CONNECTED.`,
      );
    }
  }

  getAll(): readonly LhmKnowledgeSourceRecord[] {
    return Array.from(this.recordsById.values());
  }

  getById(id: string): LhmKnowledgeSourceRecord | undefined {
    return this.recordsById.get(id);
  }

  query(
    filter: LhmKnowledgeQueryFilter = {},
  ): readonly LhmKnowledgeSourceRecord[] {
    const normalizedOwner = filter.owner?.trim().toLowerCase();
    const normalizedTag = filter.tag?.trim().toLowerCase();
    const normalizedSearch = filter.search?.trim().toLowerCase();

    return this.getAll().filter((source) => {
      if (
        filter.accessClassification &&
        source.accessClassification !== filter.accessClassification
      ) {
        return false;
      }
      if (
        filter.lifecycleStatus &&
        source.lifecycleStatus !== filter.lifecycleStatus
      ) {
        return false;
      }
      if (
        normalizedOwner &&
        !source.owner.toLowerCase().includes(normalizedOwner)
      ) {
        return false;
      }
      if (
        normalizedTag &&
        !source.tags.some((tag) => tag.toLowerCase() === normalizedTag)
      ) {
        return false;
      }
      if (normalizedSearch) {
        const corpus = [
          source.id,
          source.slug,
          source.title,
          source.owner,
          source.summary,
          source.accessClassification,
          ...source.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!corpus.includes(normalizedSearch)) {
          return false;
        }
      }
      return true;
    });
  }

  getAllowedClassifications(): readonly LhmAccessClassification[] {
    return Object.freeze([
      'public_approved',
      'leadership_restricted',
      'operator_scoped',
      'academy_certified',
      'partner_approved',
      'internal_staff',
      'franchise_approved',
    ]);
  }
}

export const LHM_KNOWLEDGE_REGISTRY = new LhmKnowledgeRegistry().getAll();

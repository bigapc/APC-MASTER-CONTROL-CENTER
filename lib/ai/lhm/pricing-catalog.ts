import {
  LHM_SIMULATED_BOUNDARY,
  type LhmAccessClassification,
  type LhmConnectionBoundaryStatus,
  type LhmDraftLifecycleStatus,
  type LhmSimulatedBoundary,
} from './knowledge-registry.ts';

export type LhmCatalogTierId =
  | 'tier-unit-starter'
  | 'tier-franchise-pro'
  | 'tier-platform-suite'
  | 'tier-paycard-connect';

export interface LhmPricingCatalogEntry {
  readonly sku: string;
  readonly tierId: LhmCatalogTierId;
  readonly tierName: string;
  readonly lifecycleStatus: LhmDraftLifecycleStatus;
  readonly connectionStatus: LhmConnectionBoundaryStatus;
  readonly simulatedMonthlyUsd: number;
  readonly simulatedAnnualUsd: number;
  readonly billingUnit: 'simulated_seat' | 'simulated_workspace';
  readonly accessScope: readonly LhmAccessClassification[];
  readonly requiresHumanApproval: true;
  readonly isBindingOffer: false;
  readonly summary: string;
  readonly boundary: LhmSimulatedBoundary;
}

export interface LhmHumanApprovalRequest {
  readonly requestId: string;
  readonly sku: string;
  readonly tierId: LhmCatalogTierId;
  readonly requestedBy: string;
  readonly reason: string;
  readonly status: 'REQUIRES_HUMAN_APPROVAL';
  readonly autoExecuted: false;
  readonly boundary: LhmSimulatedBoundary;
}

export const LHM_DRAFT_PRICING_CATALOG: readonly LhmPricingCatalogEntry[] =
  Object.freeze([
    {
      sku: 'LHM-UNIT-STARTER-001',
      tierId: 'tier-unit-starter',
      tierName: 'Unit Starter',
      lifecycleStatus: 'DRAFT',
      connectionStatus: 'NOT_CONNECTED',
      simulatedMonthlyUsd: 99,
      simulatedAnnualUsd: 990,
      billingUnit: 'simulated_workspace',
      accessScope: ['public_approved'],
      requiresHumanApproval: true,
      isBindingOffer: false,
      summary:
        'Simulated starter tier for draft LHM access and non-connected sandbox exploration.',
      boundary: LHM_SIMULATED_BOUNDARY,
    },
    {
      sku: 'LHM-FRANCHISE-PRO-002',
      tierId: 'tier-franchise-pro',
      tierName: 'Franchise Pro',
      lifecycleStatus: 'DRAFT',
      connectionStatus: 'NOT_CONNECTED',
      simulatedMonthlyUsd: 299,
      simulatedAnnualUsd: 2990,
      billingUnit: 'simulated_workspace',
      accessScope: [
        'public_approved',
        'franchise_approved',
      ],
      requiresHumanApproval: true,
      isBindingOffer: false,
      summary:
        'Simulated franchise tier with draft onboarding and compliance scopes, pending human approval.',
      boundary: LHM_SIMULATED_BOUNDARY,
    },
    {
      sku: 'LHM-PLATFORM-SUITE-003',
      tierId: 'tier-platform-suite',
      tierName: 'Platform Suite',
      lifecycleStatus: 'DRAFT',
      connectionStatus: 'NOT_CONNECTED',
      simulatedMonthlyUsd: 149,
      simulatedAnnualUsd: 1490,
      billingUnit: 'simulated_seat',
      accessScope: [
        'public_approved',
        'leadership_restricted',
        'operator_scoped',
        'academy_certified',
        'partner_approved',
        'internal_staff',
        'franchise_approved',
      ],
      requiresHumanApproval: true,
      isBindingOffer: false,
      summary:
        'Full simulated catalog scope across all seven access classifications; no live billing or external connection.',
      boundary: LHM_SIMULATED_BOUNDARY,
    },
    {
      sku: 'LHM-PAYCARD-CONNECT-004',
      tierId: 'tier-paycard-connect',
      tierName: 'PayCard Connect',
      lifecycleStatus: 'DRAFT',
      connectionStatus: 'NOT_CONNECTED',
      simulatedMonthlyUsd: 199,
      simulatedAnnualUsd: 1990,
      billingUnit: 'simulated_workspace',
      accessScope: ['public_approved', 'partner_approved'],
      requiresHumanApproval: true,
      isBindingOffer: false,
      summary:
        'Simulated PayCard partner tier for draft onboarding and non-connected sandbox support.',
      boundary: LHM_SIMULATED_BOUNDARY,
    },
  ]);

export class LhmPricingCatalog {
  private readonly entriesBySku: Map<string, LhmPricingCatalogEntry>;

  constructor(
    initialEntries: readonly LhmPricingCatalogEntry[] = LHM_DRAFT_PRICING_CATALOG,
  ) {
    this.entriesBySku = new Map<string, LhmPricingCatalogEntry>();

    for (const entry of initialEntries) {
      this.assertCatalogEntrySafe(entry);
      this.entriesBySku.set(
        entry.sku,
        Object.freeze({
          ...entry,
          accessScope: Object.freeze([...entry.accessScope]),
          boundary: Object.freeze({ ...entry.boundary }),
        }),
      );
    }
  }

  private assertCatalogEntrySafe(entry: LhmPricingCatalogEntry): void {
    if (
      entry.boundary.isSimulatedDemo !== true ||
      entry.boundary.connectionStatus !== 'NOT_CONNECTED' ||
      entry.connectionStatus !== 'NOT_CONNECTED' ||
      entry.isBindingOffer !== false ||
      entry.requiresHumanApproval !== true
    ) {
      throw new Error(
        `[LHM_PRICING_BOUNDARY_ERROR] Catalog SKU "${entry.sku}" violates simulated demo or human-approval boundaries.`,
      );
    }
  }

  listEntries(): readonly LhmPricingCatalogEntry[] {
    return Array.from(this.entriesBySku.values());
  }

  getBySku(sku: string): LhmPricingCatalogEntry | undefined {
    return this.entriesBySku.get(sku);
  }

  getByTierId(tierId: LhmCatalogTierId): LhmPricingCatalogEntry | undefined {
    return this.listEntries().find((entry) => entry.tierId === tierId);
  }

  getEntriesForClassification(
    classification: LhmAccessClassification,
  ): readonly LhmPricingCatalogEntry[] {
    return this.listEntries().filter((entry) =>
      entry.accessScope.includes(classification),
    );
  }

  createHumanApprovalPacket(params: {
    requestId: string;
    sku: string;
    requestedBy: string;
    reason: string;
  }): LhmHumanApprovalRequest {
    const entry = this.getBySku(params.sku);
    if (!entry) {
      throw new Error(
        `[LHM_PRICING_CATALOG_ERROR] Unknown catalog SKU "${params.sku}".`,
      );
    }

    if (!params.reason.trim()) {
      throw new Error(
        '[LHM_PRICING_CATALOG_ERROR] A review reason is required for human approval.',
      );
    }

    return Object.freeze({
      requestId: params.requestId,
      sku: entry.sku,
      tierId: entry.tierId,
      requestedBy: params.requestedBy,
      reason: params.reason.trim(),
      status: 'REQUIRES_HUMAN_APPROVAL',
      autoExecuted: false,
      boundary: LHM_SIMULATED_BOUNDARY,
    });
  }
}

import {
  LhmKnowledgeRegistry,
  type LhmAccessClassification,
} from './knowledge-registry.ts';
import {
  LhmPricingCatalog,
  type LhmCatalogTierId,
} from './pricing-catalog.ts';

export interface DraftCatalogSnapshotItem {
  readonly tierId: LhmCatalogTierId;
  readonly sku: string;
  readonly simulatedMonthlyUsd: number;
  readonly simulatedAnnualUsd: number;
  readonly lifecycleStatus: 'DRAFT';
  readonly connectionStatus: 'NOT_CONNECTED';
  readonly isBindingOffer: false;
  readonly requiresHumanApproval: true;
  readonly isSimulatedDemo: true;
}

export interface LhmDemoReviewSnapshot {
  readonly knowledgeCount: number;
  readonly knowledgeIds: readonly string[];
  readonly classifications: readonly LhmAccessClassification[];
  readonly catalogTiers: readonly DraftCatalogSnapshotItem[];
  readonly isSimulatedDemo: true;
  readonly connectionStatus: 'NOT_CONNECTED';
  readonly requiresHumanApproval: true;
}

export function buildLhmDemoReviewSnapshot(
  registry = new LhmKnowledgeRegistry(),
  catalog = new LhmPricingCatalog(),
): LhmDemoReviewSnapshot {
  const sources = registry.getAll();
  const entries = catalog.listEntries();

  return {
    knowledgeCount: sources.length,
    knowledgeIds: sources.map((source) => source.id),
    classifications: registry.getAllowedClassifications(),
    catalogTiers: entries.map((entry) => ({
      tierId: entry.tierId,
      sku: entry.sku,
      simulatedMonthlyUsd: entry.simulatedMonthlyUsd,
      simulatedAnnualUsd: entry.simulatedAnnualUsd,
      lifecycleStatus: 'DRAFT',
      connectionStatus: 'NOT_CONNECTED',
      isBindingOffer: false,
      requiresHumanApproval: true,
      isSimulatedDemo: true,
    })),
    isSimulatedDemo: true,
    connectionStatus: 'NOT_CONNECTED',
    requiresHumanApproval: true,
  };
}

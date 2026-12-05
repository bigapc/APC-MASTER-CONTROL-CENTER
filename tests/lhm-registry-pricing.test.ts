import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  LHM_DRAFT_KNOWLEDGE_SOURCES,
  LhmKnowledgeRegistry,
  type LhmAccessClassification,
  type LhmKnowledgeSourceRecord,
} from '../lib/ai/lhm/knowledge-registry.ts';
import {
  LHM_DRAFT_PRICING_CATALOG,
  LhmPricingCatalog,
  type LhmCatalogTierId,
  type LhmPricingCatalogEntry,
} from '../lib/ai/lhm/pricing-catalog.ts';
import { buildLhmDemoReviewSnapshot } from '../lib/ai/lhm/demo-review-snapshot.ts';

const ALL_SEVEN_CLASSIFICATIONS: readonly LhmAccessClassification[] = [
  'public_approved',
  'leadership_restricted',
  'operator_scoped',
  'academy_certified',
  'partner_approved',
  'internal_staff',
  'franchise_approved',
];

const EXPECTED_KNOWLEDGE_SOURCES = [
  ['APC-KNOW-001', 'APC Platform Governance', 'public_approved'],
  ['APC-KNOW-002', 'APC Executive Leadership', 'leadership_restricted'],
  ['APC-KNOW-003', 'SafeConnect Operations', 'operator_scoped'],
  ['APC-KNOW-004', 'APC Academy', 'academy_certified'],
  ['APC-KNOW-005', 'APC FinOps & Partnerships', 'partner_approved'],
  ['APC-KNOW-006', 'APC Internal Operations', 'internal_staff'],
  ['APC-KNOW-007', 'APC Franchise & Field Ops', 'franchise_approved'],
  ['APC-KNOW-008', 'EcoChain Operations', 'operator_scoped'],
] as const;

const EXPECTED_CATALOG_TIERS: readonly {
  tierId: LhmCatalogTierId;
  sku: string;
  simulatedMonthlyUsd: number;
  simulatedAnnualUsd: number;
}[] = [
  {
    tierId: 'tier-unit-starter',
    sku: 'LHM-UNIT-STARTER-001',
    simulatedMonthlyUsd: 99,
    simulatedAnnualUsd: 990,
  },
  {
    tierId: 'tier-franchise-pro',
    sku: 'LHM-FRANCHISE-PRO-002',
    simulatedMonthlyUsd: 299,
    simulatedAnnualUsd: 2990,
  },
  {
    tierId: 'tier-platform-suite',
    sku: 'LHM-PLATFORM-SUITE-003',
    simulatedMonthlyUsd: 149,
    simulatedAnnualUsd: 1490,
  },
  {
    tierId: 'tier-paycard-connect',
    sku: 'LHM-PAYCARD-CONNECT-004',
    simulatedMonthlyUsd: 199,
    simulatedAnnualUsd: 1990,
  },
];

describe('LhmKnowledgeRegistry', () => {
  it('contains all eight APC-KNOW sources with their expected owners and classifications', () => {
    const registry = new LhmKnowledgeRegistry();
    const classifications = registry.getAllowedClassifications();

    assert.equal(classifications.length, 7);
    assert.deepEqual(classifications, ALL_SEVEN_CLASSIFICATIONS);

    const allSources = registry.getAll();
    assert.equal(allSources.length, 8);
    assert.deepEqual(
      allSources.map((source) => [
        source.id,
        source.owner,
        source.accessClassification,
      ]),
      EXPECTED_KNOWLEDGE_SOURCES,
    );

    for (const classification of ALL_SEVEN_CLASSIFICATIONS) {
      const matches = registry.query({ accessClassification: classification });
      assert.ok(matches.length > 0);
      assert.ok(
        matches.every((source) => source.accessClassification === classification),
      );
    }
  });

  it('enforces simulated demo boundaries and NOT_CONNECTED status on every source', () => {
    const registry = new LhmKnowledgeRegistry();

    for (const source of registry.getAll()) {
      assert.equal(source.lifecycleStatus, 'DRAFT');
      assert.equal(source.connectionStatus, 'NOT_CONNECTED');
      assert.equal(source.requiresHumanApproval, true);
      assert.equal(source.boundary.isSimulatedDemo, true);
      assert.equal(source.boundary.environment, 'DEMO_SANDBOX');
      assert.equal(source.boundary.connectionStatus, 'NOT_CONNECTED');
      assert.equal(source.boundary.requiresHumanApproval, true);
      assert.equal(source.boundary.liveMutationBlocked, true);
    }
  });

  it('filters by access classification, tag, and search term', () => {
    const registry = new LhmKnowledgeRegistry();

    const restrictedOnly = registry.query({
      accessClassification: 'leadership_restricted',
    });
    assert.equal(restrictedOnly.length, 1);
    assert.equal(restrictedOnly[0]?.id, 'APC-KNOW-002');

    const byTag = registry.query({ tag: 'operator' });
    assert.ok(byTag.some((source) => source.id === 'APC-KNOW-003'));
    assert.ok(byTag.some((source) => source.id === 'APC-KNOW-008'));
    assert.ok(
      registry.query({ tag: 'paycard' }).some((source) => source.id === 'APC-KNOW-005'),
    );

    const bySearch = registry.query({ search: 'franchise' });
    assert.ok(bySearch.some((source) => source.id === 'APC-KNOW-007'));

    assert.equal(
      registry.getById('APC-KNOW-001')?.slug,
      'apc-mcc-public-platform-overview',
    );
    assert.deepEqual(
      registry.query({ owner: 'apc academy' }).map((source) => source.id),
      ['APC-KNOW-004'],
    );
    assert.equal(registry.getById('non-existent-id'), undefined);
  });

  it('rejects sources that violate demo or human-approval boundaries', () => {
    const invalidDemoSource: LhmKnowledgeSourceRecord = {
      ...LHM_DRAFT_KNOWLEDGE_SOURCES[0]!,
      id: 'APC-KNOW-INVALID-DEMO',
      boundary: {
        ...LHM_DRAFT_KNOWLEDGE_SOURCES[0]!.boundary,
        isSimulatedDemo: false as unknown as true,
      },
    };
    const invalidApprovalSource: LhmKnowledgeSourceRecord = {
      ...LHM_DRAFT_KNOWLEDGE_SOURCES[1]!,
      id: 'APC-KNOW-INVALID-APPROVAL',
      requiresHumanApproval: false as unknown as true,
    };

    assert.throws(
      () => new LhmKnowledgeRegistry([invalidDemoSource]),
      /LHM_KNOWLEDGE_BOUNDARY_ERROR/,
    );
    assert.throws(
      () => new LhmKnowledgeRegistry([invalidApprovalSource]),
      /LHM_KNOWLEDGE_BOUNDARY_ERROR/,
    );
  });
});

describe('LhmPricingCatalog', () => {
  it('contains four draft tiers with the expected SKUs and simulated prices', () => {
    const catalog = new LhmPricingCatalog();
    const entries = catalog.listEntries();

    assert.equal(entries.length, 4);
    assert.deepEqual(
      entries.map((entry) => entry.tierId),
      EXPECTED_CATALOG_TIERS.map((entry) => entry.tierId),
    );

    for (const expected of EXPECTED_CATALOG_TIERS) {
      const byTier = catalog.getByTierId(expected.tierId);
      const bySku = catalog.getBySku(expected.sku);

      assert.ok(byTier);
      assert.deepEqual(bySku, byTier);
      assert.equal(byTier?.sku, expected.sku);
      assert.equal(byTier?.simulatedMonthlyUsd, expected.simulatedMonthlyUsd);
      assert.equal(byTier?.simulatedAnnualUsd, expected.simulatedAnnualUsd);
    }
  });

  it('enforces simulated and non-binding boundaries on every tier', () => {
    const catalog = new LhmPricingCatalog();
    for (const entry of catalog.listEntries()) {
      assert.equal(entry.lifecycleStatus, 'DRAFT');
      assert.equal(entry.connectionStatus, 'NOT_CONNECTED');
      assert.equal(entry.requiresHumanApproval, true);
      assert.equal(entry.isBindingOffer, false);
      assert.equal(entry.boundary.isSimulatedDemo, true);
      assert.equal(entry.boundary.environment, 'DEMO_SANDBOX');
      assert.equal(entry.boundary.connectionStatus, 'NOT_CONNECTED');
      assert.equal(entry.boundary.liveMutationBlocked, true);
    }
  });

  it('maps all classes and scopes franchise, partner, and leadership tiers', () => {
    const catalog = new LhmPricingCatalog();

    for (const classification of ALL_SEVEN_CLASSIFICATIONS) {
      const scopedEntries = catalog.getEntriesForClassification(classification);
      assert.ok(scopedEntries.length > 0);
    }

    const starterEntries = catalog
      .getEntriesForClassification('public_approved')
      .filter((entry) => entry.tierId === 'tier-unit-starter');
    assert.equal(starterEntries.length, 1);

    const leadershipEntries =
      catalog.getEntriesForClassification('leadership_restricted');
    assert.deepEqual(
      leadershipEntries.map((entry) => entry.tierId),
      ['tier-platform-suite'],
    );
    assert.ok(
      !leadershipEntries.some((entry) => entry.tierId === 'tier-unit-starter'),
    );

    assert.deepEqual(
      catalog
        .getEntriesForClassification('franchise_approved')
        .map((entry) => entry.tierId),
      ['tier-franchise-pro', 'tier-platform-suite'],
    );
    assert.deepEqual(
      catalog
        .getEntriesForClassification('partner_approved')
        .map((entry) => entry.tierId),
      ['tier-platform-suite', 'tier-paycard-connect'],
    );
    assert.equal(catalog.getBySku('LHM-UNKNOWN-SKU'), undefined);
  });

  it('creates human-approval packets without auto-execution', () => {
    const catalog = new LhmPricingCatalog();

    const packet = catalog.createHumanApprovalPacket({
      requestId: 'req-demo-001',
      sku: 'LHM-PAYCARD-CONNECT-004',
      requestedBy: 'operator-demo',
      reason: '  Draft review for PayCard Connect tier scope  ',
    });

    assert.deepEqual(packet, {
      requestId: 'req-demo-001',
      sku: 'LHM-PAYCARD-CONNECT-004',
      tierId: 'tier-paycard-connect',
      requestedBy: 'operator-demo',
      reason: 'Draft review for PayCard Connect tier scope',
      status: 'REQUIRES_HUMAN_APPROVAL',
      autoExecuted: false,
      boundary: {
        isSimulatedDemo: true,
        environment: 'DEMO_SANDBOX',
        connectionStatus: 'NOT_CONNECTED',
        requiresHumanApproval: true,
        liveMutationBlocked: true,
      },
    });

    assert.throws(
      () =>
        catalog.createHumanApprovalPacket({
          requestId: 'req-demo-002',
          sku: 'LHM-UNIT-STARTER-001',
          requestedBy: 'operator-demo',
          reason: '   ',
        }),
      /A review reason is required for human approval/,
    );

    assert.throws(
      () =>
        catalog.createHumanApprovalPacket({
          requestId: 'req-demo-003',
          sku: 'MISSING-SKU',
          requestedBy: 'operator-demo',
          reason: 'Test unknown SKU',
        }),
      /Unknown catalog SKU/,
    );
  });

  it('rejects binding offers and entries without a human-approval gate', () => {
    const invalidEntry: LhmPricingCatalogEntry = {
      ...LHM_DRAFT_PRICING_CATALOG[0]!,
      sku: 'LHM-INVALID-BINDING',
      isBindingOffer: true as unknown as false,
    };
    const invalidApprovalEntry: LhmPricingCatalogEntry = {
      ...LHM_DRAFT_PRICING_CATALOG[0]!,
      sku: 'LHM-INVALID-APPROVAL',
      requiresHumanApproval: false as unknown as true,
    };

    assert.throws(
      () => new LhmPricingCatalog([invalidEntry]),
      /LHM_PRICING_BOUNDARY_ERROR/,
    );
    assert.throws(
      () => new LhmPricingCatalog([invalidApprovalEntry]),
      /LHM_PRICING_BOUNDARY_ERROR/,
    );
  });
});

describe('buildLhmDemoReviewSnapshot', () => {
  it('summarizes registry and catalog data without relaxing demo boundaries', () => {
    const snapshot = buildLhmDemoReviewSnapshot();

    assert.equal(snapshot.knowledgeCount, 8);
    assert.deepEqual(
      snapshot.knowledgeIds,
      EXPECTED_KNOWLEDGE_SOURCES.map(([id]) => id),
    );
    assert.deepEqual(snapshot.classifications, ALL_SEVEN_CLASSIFICATIONS);
    assert.equal(snapshot.catalogTiers.length, EXPECTED_CATALOG_TIERS.length);

    for (const [index, expected] of EXPECTED_CATALOG_TIERS.entries()) {
      const tier = snapshot.catalogTiers[index];
      assert.ok(tier);
      assert.equal(tier.tierId, expected.tierId);
      assert.equal(tier.sku, expected.sku);
      assert.equal(tier.simulatedMonthlyUsd, expected.simulatedMonthlyUsd);
      assert.equal(tier.simulatedAnnualUsd, expected.simulatedAnnualUsd);
      assert.equal(tier.lifecycleStatus, 'DRAFT');
      assert.equal(tier.connectionStatus, 'NOT_CONNECTED');
      assert.equal(tier.isBindingOffer, false);
      assert.equal(tier.requiresHumanApproval, true);
      assert.equal(tier.isSimulatedDemo, true);
    }

    assert.equal(snapshot.isSimulatedDemo, true);
    assert.equal(snapshot.connectionStatus, 'NOT_CONNECTED');
    assert.equal(snapshot.requiresHumanApproval, true);
  });

  it('uses supplied registry and catalog instances', () => {
    const registry = new LhmKnowledgeRegistry([LHM_DRAFT_KNOWLEDGE_SOURCES[1]!]);
    const catalog = new LhmPricingCatalog([LHM_DRAFT_PRICING_CATALOG[1]!]);

    const snapshot = buildLhmDemoReviewSnapshot(registry, catalog);

    assert.equal(snapshot.knowledgeCount, 1);
    assert.deepEqual(snapshot.knowledgeIds, ['APC-KNOW-002']);
    assert.deepEqual(
      snapshot.catalogTiers.map((tier) => tier.tierId),
      ['tier-franchise-pro'],
    );
  });
});

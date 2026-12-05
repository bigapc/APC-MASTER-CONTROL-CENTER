import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildEcoChainWinterDropSummary,
  evaluateEcoChainSponsorOnboarding,
  summarizeEcoChainProgression,
  type EcoChainRecyclingEvent,
  type EcoChainSponsorOnboardingInput,
  type EcoChainWinterDropItem,
} from '../lib/ecochain/sustainability-drop-engine.ts';

describe('lib/ecochain/sustainability-drop-engine progression, onboarding, and winter drop', () => {
  it('calculates participant progression, 3D simulation bonus, workbook modules, and tiers without mutating input', () => {
    const events: readonly EcoChainRecyclingEvent[] = Object.freeze([
      {
        eventId: 'eco-evt-01',
        participantId: 'user-ap-01',
        actionType: 'ALUMINUM_RECYCLE',
        materialWeightKg: 10,
        workbookModuleId: 'mod-02-aluminum',
        recordedAtIso: '2026-12-01T10:00:00.000Z',
        verifiedIn3dSim: true,
      },
      {
        eventId: 'eco-evt-02',
        participantId: 'user-ap-01',
        actionType: 'WORKBOOK_CHAPTER_COMPLETED',
        materialWeightKg: 4,
        workbookModuleId: 'mod-01-warming-reversal',
        recordedAtIso: '2026-12-02T14:30:00.000Z',
        verifiedIn3dSim: false,
      },
      {
        eventId: 'eco-evt-03',
        participantId: 'user-ap-01',
        actionType: 'COMMUNITY_CLEANUP_LOGGED',
        materialWeightKg: 8,
        workbookModuleId: 'mod-02-aluminum',
        recordedAtIso: '2026-12-03T09:15:00.000Z',
        verifiedIn3dSim: true,
      },
      {
        eventId: 'eco-evt-04',
        participantId: 'other-user-99',
        actionType: 'PET_PLASTIC_RECYCLE',
        materialWeightKg: 50,
        recordedAtIso: '2026-12-03T11:00:00.000Z',
        verifiedIn3dSim: true,
      },
    ]);

    const snapshotIds = events.map((event) => event.eventId);
    const summary = summarizeEcoChainProgression('user-ap-01', events);

    assert.deepEqual(
      events.map((event) => event.eventId),
      snapshotIds,
    );
    assert.equal(summary.participantId, 'user-ap-01');
    assert.equal(summary.totalEvents, 3);
    assert.equal(summary.verified3dEvents, 2);
    assert.equal(summary.totalMaterialKg, 22);
    assert.equal(summary.totalEcoPoints, 783);
    assert.equal(summary.estimatedCo2eSavedKg, 100.6);
    assert.deepEqual(summary.completedWorkbookModules, [
      'mod-01-warming-reversal',
      'mod-02-aluminum',
    ]);
    assert.equal(summary.currentTier, 'TRAILBLAZER');
  });

  it('reaches CHAIN_GUARDIAN at 1000+ points and handles empty or negative weight gracefully', () => {
    const highEvents: readonly EcoChainRecyclingEvent[] = [
      {
        eventId: 'eco-high-01',
        participantId: 'guardian-01',
        actionType: 'ALUMINUM_RECYCLE',
        materialWeightKg: 40,
        recordedAtIso: '2026-12-04T08:00:00.000Z',
        verifiedIn3dSim: true,
      },
      {
        eventId: 'eco-bad-weight',
        participantId: 'guardian-01',
        actionType: 'PET_PLASTIC_RECYCLE',
        materialWeightKg: -12,
        recordedAtIso: '2026-12-04T09:00:00.000Z',
        verifiedIn3dSim: false,
      },
    ];

    const guardianSummary = summarizeEcoChainProgression(
      'guardian-01',
      highEvents,
    );
    assert.equal(guardianSummary.totalMaterialKg, 40);
    assert.equal(guardianSummary.totalEcoPoints, 1250);
    assert.equal(guardianSummary.currentTier, 'CHAIN_GUARDIAN');

    const emptySummary = summarizeEcoChainProgression('nobody', []);
    assert.equal(emptySummary.totalEvents, 0);
    assert.equal(emptySummary.totalEcoPoints, 0);
    assert.equal(emptySummary.currentTier, 'SEEDLING');
    assert.deepEqual(emptySummary.completedWorkbookModules, []);
  });

  it('evaluates sponsor onboarding completeness, minimum pledges, and merch pack allocations', () => {
    const validAnchorSponsor: EcoChainSponsorOnboardingInput = {
      sponsorId: 'sp-001',
      organizationName: '  North Star Clean Energy  ',
      tier: 'CLIMATE_ACTION_ANCHOR',
      pledgedContributionUsd: 5000,
      targetWorkbookEdition: 'BOTH',
      sustainabilityCharterAccepted: true,
      primaryContactEmail: 'partners@northstarclean.org',
    };

    const readyResult = evaluateEcoChainSponsorOnboarding(validAnchorSponsor);
    assert.equal(readyResult.isOnboardingComplete, true);
    assert.equal(readyResult.status, 'READY_FOR_ACTIVATION');
    assert.equal(readyResult.organizationName, 'North Star Clean Energy');
    assert.equal(readyResult.allocatedMerchPackUnits, 150);
    assert.deepEqual(readyResult.missingSteps, []);

    const incompleteAllySponsor: EcoChainSponsorOnboardingInput = {
      sponsorId: 'sp-002',
      organizationName: '   ',
      tier: 'REGIONAL_SUSTAINABILITY_PARTNER',
      pledgedContributionUsd: 650,
      targetWorkbookEdition: 'GLOBAL_WARMING_REVERSAL',
      sustainabilityCharterAccepted: false,
      primaryContactEmail: 'invalid-email',
    };

    const pendingResult =
      evaluateEcoChainSponsorOnboarding(incompleteAllySponsor);
    assert.equal(pendingResult.isOnboardingComplete, false);
    assert.equal(pendingResult.status, 'PENDING_REQUIREMENTS');
    assert.equal(pendingResult.allocatedMerchPackUnits, 0);
    assert.deepEqual(pendingResult.missingSteps, [
      'organization_name',
      'valid_primary_contact_email',
      'minimum_pledge_1000_usd',
      'sustainability_charter_acceptance',
    ]);
  });

  it('builds a sorted EcoChain winter drop summary with heat-press patch metrics without mutating input', () => {
    const winterItems: readonly EcoChainWinterDropItem[] = Object.freeze([
      {
        sku: 'ECO-W26-PATCH-02',
        name: 'EcoChain Heat-Press Patch - Chain Guardian',
        category: 'RECYCLED_HEAT_PRESS_PATCH',
        recycledContentPercent: 100,
        includesHeatPressPatch: true,
        patchDesignCode: 'PATCH-GUARDIAN-26',
        unitCostUsd: 2.5,
        availableUnits: 200,
      },
      {
        sku: 'ECO-W26-HOODIE-01',
        name: 'EcoChain Recycled Fleece Hoodie',
        category: 'RECYCLED_FLEECE_OUTERWEAR',
        recycledContentPercent: 80,
        includesHeatPressPatch: true,
        patchDesignCode: 'PATCH-ECO-WINTER',
        unitCostUsd: 24,
        availableUnits: 50,
      },
      {
        sku: 'ECO-W26-BOOK-03',
        name: 'EcoChain Student Sustainability Workbook',
        category: 'RECYCLED_STATIONERY_WORKBOOK',
        recycledContentPercent: 100,
        includesHeatPressPatch: false,
        unitCostUsd: 6,
        availableUnits: 120,
      },
    ]);

    const originalSkus = winterItems.map((item) => item.sku);
    const dropSummary = buildEcoChainWinterDropSummary(winterItems);

    assert.deepEqual(
      winterItems.map((item) => item.sku),
      originalSkus,
    );
    assert.deepEqual(
      dropSummary.items.map((item) => item.sku),
      [
        'ECO-W26-BOOK-03',
        'ECO-W26-HOODIE-01',
        'ECO-W26-PATCH-02',
      ],
    );
    assert.equal(dropSummary.totalSkus, 3);
    assert.equal(dropSummary.totalAvailableUnits, 370);
    assert.equal(dropSummary.heatPressPatchItemCount, 2);
    assert.equal(dropSummary.averageRecycledContentPercent, 93.33);
    assert.equal(dropSummary.totalInventoryValueUsd, 2420);
  });

  it('returns zeroed inventory totals for an empty winter drop', () => {
    assert.deepEqual(buildEcoChainWinterDropSummary([]), {
      totalSkus: 0,
      totalAvailableUnits: 0,
      heatPressPatchItemCount: 0,
      averageRecycledContentPercent: 0,
      totalInventoryValueUsd: 0,
      items: [],
    });
  });
});

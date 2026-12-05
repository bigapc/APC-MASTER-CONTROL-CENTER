import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildEcoChainCohortRollup,
  buildEcoChainWinterDropSummary,
  evaluateEcoChainSponsorOnboarding,
  summarizeEcoChainWorkbookCompletion,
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

  it('summarizes deduplicated workbook completion for a cohort', () => {
    const events: readonly EcoChainRecyclingEvent[] = [
      {
        eventId: 'eco-cohort-a-1',
        participantId: 'participant-a',
        actionType: 'ALUMINUM_RECYCLE',
        materialWeightKg: 10,
        workbookModuleId: ' module-1 ',
        recordedAtIso: '2026-12-01T10:00:00.000Z',
        verifiedIn3dSim: true,
      },
      {
        eventId: 'eco-cohort-a-2',
        participantId: 'participant-a',
        actionType: 'WORKBOOK_CHAPTER_COMPLETED',
        materialWeightKg: 1,
        workbookModuleId: 'module-2',
        recordedAtIso: '2026-12-02T10:00:00.000Z',
        verifiedIn3dSim: false,
      },
      {
        eventId: 'eco-cohort-b-1',
        participantId: 'participant-b',
        actionType: 'ALUMINUM_RECYCLE',
        materialWeightKg: 30,
        workbookModuleId: 'module-1',
        recordedAtIso: '2026-12-03T10:00:00.000Z',
        verifiedIn3dSim: false,
      },
      {
        eventId: 'eco-outside-cohort',
        participantId: 'outside-cohort',
        actionType: 'PET_PLASTIC_RECYCLE',
        materialWeightKg: 100,
        workbookModuleId: 'module-1',
        recordedAtIso: '2026-12-04T10:00:00.000Z',
        verifiedIn3dSim: true,
      },
    ];

    const participants = [
      'participant-b',
      ' participant-a ',
      'participant-a',
      ' ',
    ];
    const requiredModules = [' module-2 ', 'module-1', 'module-1', ''];
    const eventIds = events.map((event) => event.eventId);
    const completion = summarizeEcoChainWorkbookCompletion(
      'cohort-2026',
      participants,
      events,
      requiredModules,
    );

    assert.deepEqual(participants, [
      'participant-b',
      ' participant-a ',
      'participant-a',
      ' ',
    ]);
    assert.deepEqual(requiredModules, [
      ' module-2 ',
      'module-1',
      'module-1',
      '',
    ]);
    assert.deepEqual(
      events.map((event) => event.eventId),
      eventIds,
    );
    assert.deepEqual(completion, {
      cohortId: 'cohort-2026',
      requiredModuleIds: ['module-1', 'module-2'],
      totalParticipants: 2,
      completedAllModulesCount: 1,
      completionRatePercent: 50,
      averageCompletedModulesPerParticipant: 1.5,
      perParticipantModules: [
        {
          participantId: 'participant-a',
          completedModuleIds: ['module-1', 'module-2'],
          missingModuleIds: [],
          completedAllRequired: true,
        },
        {
          participantId: 'participant-b',
          completedModuleIds: ['module-1'],
          missingModuleIds: ['module-2'],
          completedAllRequired: false,
        },
      ],
    });
  });

  it('rolls up only unique cohort participants and their independent tier totals', () => {
    const events: readonly EcoChainRecyclingEvent[] = [
      {
        eventId: 'eco-rollup-a',
        participantId: 'participant-a',
        actionType: 'ALUMINUM_RECYCLE',
        materialWeightKg: 10,
        workbookModuleId: 'module-1',
        recordedAtIso: '2026-12-01T10:00:00.000Z',
        verifiedIn3dSim: true,
      },
      {
        eventId: 'eco-rollup-b',
        participantId: 'participant-b',
        actionType: 'ALUMINUM_RECYCLE',
        materialWeightKg: 30,
        workbookModuleId: 'module-1',
        recordedAtIso: '2026-12-02T10:00:00.000Z',
        verifiedIn3dSim: false,
      },
      {
        eventId: 'eco-rollup-outside',
        participantId: 'not-in-cohort',
        actionType: 'ALUMINUM_RECYCLE',
        materialWeightKg: 100,
        recordedAtIso: '2026-12-03T10:00:00.000Z',
        verifiedIn3dSim: true,
      },
    ];

    const rollup = buildEcoChainCohortRollup({
      cohortId: 'cohort-rollup',
      participantIds: ['participant-b', 'participant-a', 'participant-a'],
      events,
      requiredWorkbookModuleIds: ['module-1'],
    });

    assert.equal(rollup.participantCount, 2);
    assert.equal(rollup.totalEvents, 2);
    assert.equal(rollup.verified3dEvents, 1);
    assert.equal(rollup.totalMaterialKg, 40);
    assert.equal(rollup.totalEcoPoints, 1063);
    assert.equal(rollup.estimatedCo2eSavedKg, 324);
    assert.deepEqual(rollup.tierCounts, {
      SEEDLING: 1,
      TRAILBLAZER: 1,
      CHAIN_GUARDIAN: 0,
    });
    assert.deepEqual(
      rollup.participantSummaries.map((summary) => summary.participantId),
      ['participant-a', 'participant-b'],
    );
    assert.equal(rollup.workbookCompletion.completionRatePercent, 100);
  });

  it('rolls up cohort totals across all three progression tiers', () => {
    const events: readonly EcoChainRecyclingEvent[] = Object.freeze([
      {
        eventId: 'eco-tier-guardian',
        participantId: 'p-guardian',
        actionType: 'ALUMINUM_RECYCLE',
        materialWeightKg: 40,
        workbookModuleId: 'module-1',
        recordedAtIso: '2026-12-04T08:00:00.000Z',
        verifiedIn3dSim: true,
      },
      {
        eventId: 'eco-tier-trailblazer',
        participantId: 'p-trailblazer',
        actionType: 'ALUMINUM_RECYCLE',
        materialWeightKg: 15,
        workbookModuleId: 'module-1',
        recordedAtIso: '2026-12-04T09:00:00.000Z',
        verifiedIn3dSim: false,
      },
      {
        eventId: 'eco-tier-seedling',
        participantId: 'p-seedling',
        actionType: 'PAPER_CARDBOARD_RECYCLE',
        materialWeightKg: 5,
        recordedAtIso: '2026-12-04T10:00:00.000Z',
        verifiedIn3dSim: false,
      },
    ]);
    const eventIds = events.map((event) => event.eventId);

    const rollup = buildEcoChainCohortRollup({
      cohortId: 'cohort-winter-2026',
      participantIds: ['p-trailblazer', 'p-seedling', 'p-guardian'],
      events,
      requiredWorkbookModuleIds: ['module-1'],
    });

    assert.equal(rollup.participantCount, 3);
    assert.equal(rollup.totalEvents, 3);
    assert.equal(rollup.verified3dEvents, 1);
    assert.equal(rollup.totalMaterialKg, 60);
    assert.equal(rollup.totalEcoPoints, 1700);
    assert.equal(rollup.estimatedCo2eSavedKg, 451);
    assert.deepEqual(rollup.tierCounts, {
      SEEDLING: 1,
      TRAILBLAZER: 1,
      CHAIN_GUARDIAN: 1,
    });
    assert.deepEqual(
      rollup.participantSummaries.map((summary) => summary.participantId),
      ['p-guardian', 'p-seedling', 'p-trailblazer'],
    );
    assert.equal(rollup.workbookCompletion.completedAllModulesCount, 2);
    assert.equal(rollup.workbookCompletion.completionRatePercent, 66.67);
    assert.deepEqual(
      events.map((event) => event.eventId),
      eventIds,
    );
  });

  it('returns zeroed cohort and workbook summaries for empty participants', () => {
    assert.deepEqual(
      summarizeEcoChainWorkbookCompletion('empty-cohort', [], [], ['module-1']),
      {
        cohortId: 'empty-cohort',
        requiredModuleIds: ['module-1'],
        totalParticipants: 0,
        completedAllModulesCount: 0,
        completionRatePercent: 0,
        averageCompletedModulesPerParticipant: 0,
        perParticipantModules: [],
      },
    );

    assert.deepEqual(
      buildEcoChainCohortRollup({
        cohortId: 'empty-cohort',
        participantIds: [],
        events: [],
      }),
      {
        cohortId: 'empty-cohort',
        participantCount: 0,
        totalEvents: 0,
        verified3dEvents: 0,
        totalMaterialKg: 0,
        totalEcoPoints: 0,
        estimatedCo2eSavedKg: 0,
        tierCounts: {
          SEEDLING: 0,
          TRAILBLAZER: 0,
          CHAIN_GUARDIAN: 0,
        },
        participantSummaries: [],
        workbookCompletion: {
          cohortId: 'empty-cohort',
          requiredModuleIds: [],
          totalParticipants: 0,
          completedAllModulesCount: 0,
          completionRatePercent: 0,
          averageCompletedModulesPerParticipant: 0,
          perParticipantModules: [],
        },
      },
    );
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

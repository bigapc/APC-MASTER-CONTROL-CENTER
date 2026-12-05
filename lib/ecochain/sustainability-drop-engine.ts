export type EcoChainMaterialCategory =
  | 'ORGANIC_COTTON_APPAREL'
  | 'RECYCLED_FLEECE_OUTERWEAR'
  | 'RECYCLED_HEAT_PRESS_PATCH'
  | 'RECYCLED_STATIONERY_WORKBOOK'
  | 'REUSABLE_ACCESSORY';

export type EcoChainSponsorshipTier =
  | 'COMMUNITY_ALLY'
  | 'REGIONAL_SUSTAINABILITY_PARTNER'
  | 'CLIMATE_ACTION_ANCHOR';

export type EcoChainWorkbookEdition =
  | 'GLOBAL_WARMING_REVERSAL'
  | 'VOL_2_CLOSER_TO_VICTORY'
  | 'BOTH';

export type EcoChainActionType =
  | 'ALUMINUM_RECYCLE'
  | 'PET_PLASTIC_RECYCLE'
  | 'PAPER_CARDBOARD_RECYCLE'
  | 'WORKBOOK_CHAPTER_COMPLETED'
  | 'COMMUNITY_CLEANUP_LOGGED';

export interface EcoChainRecyclingEvent {
  readonly eventId: string;
  readonly participantId: string;
  readonly actionType: EcoChainActionType;
  readonly materialWeightKg: number;
  readonly workbookModuleId?: string;
  readonly recordedAtIso: string;
  readonly verifiedIn3dSim: boolean;
}

export interface EcoChainProgressionSummary {
  readonly participantId: string;
  readonly totalEvents: number;
  readonly verified3dEvents: number;
  readonly totalMaterialKg: number;
  readonly totalEcoPoints: number;
  readonly estimatedCo2eSavedKg: number;
  readonly completedWorkbookModules: readonly string[];
  readonly currentTier: 'SEEDLING' | 'TRAILBLAZER' | 'CHAIN_GUARDIAN';
}

export interface EcoChainSponsorOnboardingInput {
  readonly sponsorId: string;
  readonly organizationName: string;
  readonly tier: EcoChainSponsorshipTier;
  readonly pledgedContributionUsd: number;
  readonly targetWorkbookEdition: EcoChainWorkbookEdition;
  readonly sustainabilityCharterAccepted: boolean;
  readonly primaryContactEmail: string;
}

export interface EcoChainSponsorOnboardingResult {
  readonly sponsorId: string;
  readonly organizationName: string;
  readonly tier: EcoChainSponsorshipTier;
  readonly isOnboardingComplete: boolean;
  readonly missingSteps: readonly string[];
  readonly allocatedMerchPackUnits: number;
  readonly status: 'READY_FOR_ACTIVATION' | 'PENDING_REQUIREMENTS';
}

export interface EcoChainWinterDropItem {
  readonly sku: string;
  readonly name: string;
  readonly category: EcoChainMaterialCategory;
  readonly recycledContentPercent: number;
  readonly includesHeatPressPatch: boolean;
  readonly patchDesignCode?: string;
  readonly unitCostUsd: number;
  readonly availableUnits: number;
}

export interface EcoChainWinterDropSummary {
  readonly totalSkus: number;
  readonly totalAvailableUnits: number;
  readonly heatPressPatchItemCount: number;
  readonly averageRecycledContentPercent: number;
  readonly totalInventoryValueUsd: number;
  readonly items: readonly EcoChainWinterDropItem[];
}

export interface EcoChainWorkbookCompletionSummary {
  readonly cohortId: string;
  readonly requiredModuleIds: readonly string[];
  readonly totalParticipants: number;
  readonly completedAllModulesCount: number;
  readonly completionRatePercent: number;
  readonly averageCompletedModulesPerParticipant: number;
  readonly perParticipantModules: readonly {
    readonly participantId: string;
    readonly completedModuleIds: readonly string[];
    readonly missingModuleIds: readonly string[];
    readonly completedAllRequired: boolean;
  }[];
}

export interface EcoChainCohortRollup {
  readonly cohortId: string;
  readonly participantCount: number;
  readonly totalEvents: number;
  readonly verified3dEvents: number;
  readonly totalMaterialKg: number;
  readonly totalEcoPoints: number;
  readonly estimatedCo2eSavedKg: number;
  readonly tierCounts: Readonly<
    Record<EcoChainProgressionSummary['currentTier'], number>
  >;
  readonly participantSummaries: readonly EcoChainProgressionSummary[];
  readonly workbookCompletion: EcoChainWorkbookCompletionSummary;
}

const ACTION_POINTS_PER_KG: Readonly<Record<EcoChainActionType, number>> = {
  ALUMINUM_RECYCLE: 25,
  PET_PLASTIC_RECYCLE: 20,
  PAPER_CARDBOARD_RECYCLE: 15,
  WORKBOOK_CHAPTER_COMPLETED: 30,
  COMMUNITY_CLEANUP_LOGGED: 35,
};

const CO2E_SAVED_KG_PER_KG_MATERIAL: Readonly<
  Record<EcoChainActionType, number>
> = {
  ALUMINUM_RECYCLE: 8.1,
  PET_PLASTIC_RECYCLE: 1.5,
  PAPER_CARDBOARD_RECYCLE: 1.1,
  WORKBOOK_CHAPTER_COMPLETED: 0.5,
  COMMUNITY_CLEANUP_LOGGED: 2.2,
};

const SPONSOR_TIER_MINIMUM_USD: Readonly<
  Record<EcoChainSponsorshipTier, number>
> = {
  COMMUNITY_ALLY: 250,
  REGIONAL_SUSTAINABILITY_PARTNER: 1000,
  CLIMATE_ACTION_ANCHOR: 5000,
};

const SPONSOR_TIER_MERCH_UNITS: Readonly<
  Record<EcoChainSponsorshipTier, number>
> = {
  COMMUNITY_ALLY: 10,
  REGIONAL_SUSTAINABILITY_PARTNER: 40,
  CLIMATE_ACTION_ANCHOR: 150,
};

function nonNegativeFinite(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

export function summarizeEcoChainProgression(
  participantId: string,
  events: readonly EcoChainRecyclingEvent[],
): EcoChainProgressionSummary {
  const participantEvents = events.filter(
    (event) => event.participantId === participantId,
  );

  let verified3dEvents = 0;
  let totalMaterialKg = 0;
  let totalEcoPoints = 0;
  let estimatedCo2eSavedKg = 0;
  const completedModulesSet = new Set<string>();

  for (const event of participantEvents) {
    const safeWeight = nonNegativeFinite(event.materialWeightKg);
    const verificationMultiplier = event.verifiedIn3dSim ? 1.25 : 1;

    if (event.verifiedIn3dSim) {
      verified3dEvents += 1;
    }

    totalMaterialKg += safeWeight;
    totalEcoPoints += Math.round(
      safeWeight *
        ACTION_POINTS_PER_KG[event.actionType] *
        verificationMultiplier,
    );
    estimatedCo2eSavedKg +=
      safeWeight * CO2E_SAVED_KG_PER_KG_MATERIAL[event.actionType];

    if (event.workbookModuleId && event.workbookModuleId.trim().length > 0) {
      completedModulesSet.add(event.workbookModuleId.trim());
    }
  }

  let currentTier: EcoChainProgressionSummary['currentTier'] = 'SEEDLING';
  if (totalEcoPoints >= 1000) {
    currentTier = 'CHAIN_GUARDIAN';
  } else if (totalEcoPoints >= 350) {
    currentTier = 'TRAILBLAZER';
  }

  return {
    participantId,
    totalEvents: participantEvents.length,
    verified3dEvents,
    totalMaterialKg: Number(totalMaterialKg.toFixed(2)),
    totalEcoPoints,
    estimatedCo2eSavedKg: Number(estimatedCo2eSavedKg.toFixed(2)),
    completedWorkbookModules: Array.from(completedModulesSet).sort((a, b) =>
      a.localeCompare(b),
    ),
    currentTier,
  };
}

export function evaluateEcoChainSponsorOnboarding(
  input: EcoChainSponsorOnboardingInput,
): EcoChainSponsorOnboardingResult {
  const missingSteps: string[] = [];
  const minimumContribution = SPONSOR_TIER_MINIMUM_USD[input.tier];
  const organizationName = input.organizationName.trim();
  const primaryContactEmail = input.primaryContactEmail.trim();

  if (organizationName.length === 0) {
    missingSteps.push('organization_name');
  }
  if (
    !primaryContactEmail.includes('@') ||
    primaryContactEmail.length < 5
  ) {
    missingSteps.push('valid_primary_contact_email');
  }
  if (
    !Number.isFinite(input.pledgedContributionUsd) ||
    input.pledgedContributionUsd < minimumContribution
  ) {
    missingSteps.push(`minimum_pledge_${minimumContribution}_usd`);
  }
  if (!input.sustainabilityCharterAccepted) {
    missingSteps.push('sustainability_charter_acceptance');
  }

  const isOnboardingComplete = missingSteps.length === 0;

  return {
    sponsorId: input.sponsorId,
    organizationName,
    tier: input.tier,
    isOnboardingComplete,
    missingSteps,
    allocatedMerchPackUnits: isOnboardingComplete
      ? SPONSOR_TIER_MERCH_UNITS[input.tier]
      : 0,
    status: isOnboardingComplete
      ? 'READY_FOR_ACTIVATION'
      : 'PENDING_REQUIREMENTS',
  };
}

export function buildEcoChainWinterDropSummary(
  items: readonly EcoChainWinterDropItem[],
): EcoChainWinterDropSummary {
  let totalAvailableUnits = 0;
  let heatPressPatchItemCount = 0;
  let recycledContentSum = 0;
  let totalInventoryValueUsd = 0;

  for (const item of items) {
    const safeUnits = nonNegativeFinite(item.availableUnits);
    const safeCost = nonNegativeFinite(item.unitCostUsd);
    const safeRecycledPct = Math.min(
      100,
      nonNegativeFinite(item.recycledContentPercent),
    );

    totalAvailableUnits += safeUnits;
    if (item.includesHeatPressPatch) {
      heatPressPatchItemCount += 1;
    }
    recycledContentSum += safeRecycledPct;
    totalInventoryValueUsd += safeUnits * safeCost;
  }

  const averageRecycledContentPercent =
    items.length > 0
      ? Number((recycledContentSum / items.length).toFixed(2))
      : 0;

  const sortedItems: EcoChainWinterDropItem[] = [...items]
    .sort((a, b) => a.sku.localeCompare(b.sku))
    .map((item) => ({ ...item }));

  return {
    totalSkus: items.length,
    totalAvailableUnits,
    heatPressPatchItemCount,
    averageRecycledContentPercent,
    totalInventoryValueUsd: Number(totalInventoryValueUsd.toFixed(2)),
    items: sortedItems,
  };
}

export function summarizeEcoChainWorkbookCompletion(
  cohortId: string,
  participantIds: readonly string[],
  events: readonly EcoChainRecyclingEvent[],
  requiredModuleIds: readonly string[],
): EcoChainWorkbookCompletionSummary {
  const uniqueRequiredModules = Array.from(
    new Set(
      requiredModuleIds
        .map((id) => id.trim())
        .filter((id) => id.length > 0),
    ),
  ).sort((a, b) => a.localeCompare(b));

  const uniqueParticipants = Array.from(
    new Set(
      participantIds.map((id) => id.trim()).filter((id) => id.length > 0),
    ),
  ).sort((a, b) => a.localeCompare(b));

  let completedAllModulesCount = 0;
  let totalCompletedModuleCount = 0;

  const perParticipantModules = uniqueParticipants.map((participantId) => {
    const summary = summarizeEcoChainProgression(participantId, events);
    const completedSet = new Set(summary.completedWorkbookModules);
    const missingModuleIds = uniqueRequiredModules.filter(
      (moduleId) => !completedSet.has(moduleId),
    );
    const completedAllRequired = missingModuleIds.length === 0;

    if (completedAllRequired) {
      completedAllModulesCount += 1;
    }
    totalCompletedModuleCount += summary.completedWorkbookModules.length;

    return {
      participantId,
      completedModuleIds: summary.completedWorkbookModules,
      missingModuleIds,
      completedAllRequired,
    };
  });

  const totalParticipants = uniqueParticipants.length;
  const completionRatePercent =
    totalParticipants > 0
      ? Number(
          ((completedAllModulesCount / totalParticipants) * 100).toFixed(2),
        )
      : 0;
  const averageCompletedModulesPerParticipant =
    totalParticipants > 0
      ? Number((totalCompletedModuleCount / totalParticipants).toFixed(2))
      : 0;

  return {
    cohortId,
    requiredModuleIds: uniqueRequiredModules,
    totalParticipants,
    completedAllModulesCount,
    completionRatePercent,
    averageCompletedModulesPerParticipant,
    perParticipantModules,
  };
}

export function buildEcoChainCohortRollup(params: {
  readonly cohortId: string;
  readonly participantIds: readonly string[];
  readonly events: readonly EcoChainRecyclingEvent[];
  readonly requiredWorkbookModuleIds?: readonly string[];
}): EcoChainCohortRollup {
  const uniqueParticipants = Array.from(
    new Set(
      params.participantIds
        .map((id) => id.trim())
        .filter((id) => id.length > 0),
    ),
  ).sort((a, b) => a.localeCompare(b));

  const tierCounts: Record<
    EcoChainProgressionSummary['currentTier'],
    number
  > = {
    SEEDLING: 0,
    TRAILBLAZER: 0,
    CHAIN_GUARDIAN: 0,
  };

  let totalEvents = 0;
  let verified3dEvents = 0;
  let totalMaterialKg = 0;
  let totalEcoPoints = 0;
  let estimatedCo2eSavedKg = 0;

  const participantSummaries = uniqueParticipants.map((participantId) => {
    const summary = summarizeEcoChainProgression(
      participantId,
      params.events,
    );
    totalEvents += summary.totalEvents;
    verified3dEvents += summary.verified3dEvents;
    totalMaterialKg += summary.totalMaterialKg;
    totalEcoPoints += summary.totalEcoPoints;
    estimatedCo2eSavedKg += summary.estimatedCo2eSavedKg;
    tierCounts[summary.currentTier] += 1;
    return summary;
  });

  const workbookCompletion = summarizeEcoChainWorkbookCompletion(
    params.cohortId,
    uniqueParticipants,
    params.events,
    params.requiredWorkbookModuleIds ?? [],
  );

  return {
    cohortId: params.cohortId,
    participantCount: uniqueParticipants.length,
    totalEvents,
    verified3dEvents,
    totalMaterialKg: Number(totalMaterialKg.toFixed(2)),
    totalEcoPoints,
    estimatedCo2eSavedKg: Number(estimatedCo2eSavedKg.toFixed(2)),
    tierCounts,
    participantSummaries,
    workbookCompletion,
  };
}

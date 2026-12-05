export type APCOfficialCategoryId =
  | "safeconnect-enterprise"
  | "apc-media-entertainment-creative"
  | "apc-printing-apparel"
  | "ecochain-gamify"
  | "apc-financial-payment-concepts"
  | "apc-intelligence-technology";

export type APCDevelopmentStatus =
  | "ACTIVE"
  | "PROTOTYPE"
  | "PLANNED"
  | "DEMO"
  | "NOT_CONNECTED";

export type APCOfficialIntegrationStatus =
  | "LIVE"
  | "LOCAL_DEVELOPMENT"
  | "PENDING_CONFIGURATION"
  | "NOT_CONNECTED";

export type APCPermissionClassification =
  | "ENTERPRISE_OVERSIGHT"
  | "UNIT_OPERATIONS"
  | "CONTROLLED_REGISTRY"
  | "HUMAN_APPROVAL_REQUIRED"
  | "PUBLIC_OVERVIEW";

export interface APCOfficialCategory {
  readonly id: APCOfficialCategoryId;
  readonly name: string;
  readonly description: string;
  readonly route: string;
}

export interface APCOfficialUnit {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly categoryId: APCOfficialCategoryId;
  readonly ownerAdministrator: string;
  readonly developmentStatus: APCDevelopmentStatus;
  readonly integrationStatus: APCOfficialIntegrationStatus;
  readonly permissionClassification: APCPermissionClassification;
  readonly auditHistoryReference: string;
}

export const APC_OFFICIAL_CATEGORIES: readonly APCOfficialCategory[] = [
  {
    id: "safeconnect-enterprise",
    name: "SAFEConnect Enterprise",
    description: "Safety operations and shared enterprise oversight for the SafeConnect family.",
    route: "/units/safeconnect-enterprise",
  },
  {
    id: "apc-media-entertainment-creative",
    name: "APC Media, Entertainment & Creative Industries",
    description: "Media, television, music, artist management, and publishing.",
    route: "/units/apc-media-entertainment-creative",
  },
  {
    id: "apc-printing-apparel",
    name: "APC Printing & Apparel",
    description: "Printing operations and APCDaily apparel storefront concepts.",
    route: "/units/apc-printing-apparel",
  },
  {
    id: "ecochain-gamify",
    name: "EcoChain Gamify",
    description: "Educational sustainability games, challenges, rewards, and sponsorship experiences.",
    route: "/units/ecochain-gamify",
  },
  {
    id: "apc-financial-payment-concepts",
    name: "APC Financial & Payment Concepts",
    description: "Planned payment, card, and credit-building concepts. No financial service is active.",
    route: "/units/apc-financial-payment-concepts",
  },
  {
    id: "apc-intelligence-technology",
    name: "APC Intelligence & Technology",
    description: "Permission-aware command and AI systems subject to human approval.",
    route: "/units/apc-intelligence-technology",
  },
];

export const APC_OFFICIAL_UNITS: readonly APCOfficialUnit[] = [
  {
    id: "SAFECONNECT",
    name: "SafeConnect",
    description: "Safety exchange and urgent service workflows.",
    categoryId: "safeconnect-enterprise",
    ownerAdministrator: "SafeConnect Operations",
    developmentStatus: "PROTOTYPE",
    integrationStatus: "LOCAL_DEVELOPMENT",
    permissionClassification: "UNIT_OPERATIONS",
    auditHistoryReference: "SAFECONNECT-AUDIT-REGISTRY",
  },
  {
    id: "COMMUNITY_SAFE_CONNECT",
    name: "CommunitySafeConnect",
    description: "Community reporting and local neighborhood support workflows.",
    categoryId: "safeconnect-enterprise",
    ownerAdministrator: "Community Operations",
    developmentStatus: "PROTOTYPE",
    integrationStatus: "LOCAL_DEVELOPMENT",
    permissionClassification: "UNIT_OPERATIONS",
    auditHistoryReference: "COMMUNITY-SAFE-CONNECT-AUDIT-REGISTRY",
  },
  {
    id: "CSC_2_0",
    name: "CSC-2.0",
    description: "Dispatcher coordination, monitoring, and agency support.",
    categoryId: "safeconnect-enterprise",
    ownerAdministrator: "Dispatch Operations",
    developmentStatus: "PROTOTYPE",
    integrationStatus: "LOCAL_DEVELOPMENT",
    permissionClassification: "UNIT_OPERATIONS",
    auditHistoryReference: "CSC-2-0-AUDIT-REGISTRY",
  },
  {
    id: "SAFECONNECT_JOBS",
    name: "SafeConnectJobs",
    description: "Planned jobs and dispatch workforce opportunity workflows.",
    categoryId: "safeconnect-enterprise",
    ownerAdministrator: "Pending authorized assignment",
    developmentStatus: "PLANNED",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "UNIT_OPERATIONS",
    auditHistoryReference: "SAFECONNECT-JOBS-NO-LIVE-AUDIT-SOURCE",
  },
  {
    id: "SAFECONNECT_ACADEMY",
    name: "SafeConnect Academy",
    description: "Planned training and certification curriculum for SafeConnect operations.",
    categoryId: "safeconnect-enterprise",
    ownerAdministrator: "APC Academy",
    developmentStatus: "PLANNED",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "ENTERPRISE_OVERSIGHT",
    auditHistoryReference: "SAFECONNECT-ACADEMY-NO-LIVE-AUDIT-SOURCE",
  },
  {
    id: "apn",
    name: "APN - Armstrong Pack Network",
    description: "APC broadcast and coordinated network media operations.",
    categoryId: "apc-media-entertainment-creative",
    ownerAdministrator: "APC Media",
    developmentStatus: "PLANNED",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "UNIT_OPERATIONS",
    auditHistoryReference: "NO-LIVE-AUDIT-SOURCE",
  },
  {
    id: "all-about-u-tv",
    name: "All About U TV",
    description: "Television and streaming entertainment programming.",
    categoryId: "apc-media-entertainment-creative",
    ownerAdministrator: "APC Media",
    developmentStatus: "PLANNED",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "UNIT_OPERATIONS",
    auditHistoryReference: "NO-LIVE-AUDIT-SOURCE",
  },
  {
    id: "apc-records",
    name: "APC Records - AI Artists and Music",
    description: "Recording, AI-assisted artist development, and music operations.",
    categoryId: "apc-media-entertainment-creative",
    ownerAdministrator: "APC Records",
    developmentStatus: "PLANNED",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "UNIT_OPERATIONS",
    auditHistoryReference: "NO-LIVE-AUDIT-SOURCE",
  },
  {
    id: "apc-publishing",
    name: "APC Publishing",
    description: "Publishing, editorial, and content operations.",
    categoryId: "apc-media-entertainment-creative",
    ownerAdministrator: "APC Publishing",
    developmentStatus: "PLANNED",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "UNIT_OPERATIONS",
    auditHistoryReference: "NO-LIVE-AUDIT-SOURCE",
  },
  {
    id: "appc",
    name: "APPC - Armstrong Pack Printing Company",
    description: "Printing production operations; separate from APC LLC.",
    categoryId: "apc-printing-apparel",
    ownerAdministrator: "APPC Operations",
    developmentStatus: "PLANNED",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "UNIT_OPERATIONS",
    auditHistoryReference: "NO-LIVE-AUDIT-SOURCE",
  },
  {
    id: "apcdaily-apparel",
    name: "APCDaily - Online Clothing and Apparel Store",
    description: "Apparel merchandise and storefront operations, separate from payment concepts.",
    categoryId: "apc-printing-apparel",
    ownerAdministrator: "APCDaily Operations",
    developmentStatus: "PLANNED",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "UNIT_OPERATIONS",
    auditHistoryReference: "NO-LIVE-AUDIT-SOURCE",
  },
  {
    id: "ecochain-educational-gaming",
    name: "EcoChain Educational Gaming",
    description: "Educational games for environmental and sustainability learning.",
    categoryId: "ecochain-gamify",
    ownerAdministrator: "EcoChain Operations",
    developmentStatus: "DEMO",
    integrationStatus: "LOCAL_DEVELOPMENT",
    permissionClassification: "PUBLIC_OVERVIEW",
    auditHistoryReference: "ECOCHAIN-DEMO-AUDIT-REFERENCE",
  },
  {
    id: "ecochain-challenges",
    name: "Environmental & Sustainability Challenges",
    description: "Planned EcoChain challenge and participation experiences.",
    categoryId: "ecochain-gamify",
    ownerAdministrator: "EcoChain Operations",
    developmentStatus: "PLANNED",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "PUBLIC_OVERVIEW",
    auditHistoryReference: "NO-LIVE-AUDIT-SOURCE",
  },
  {
    id: "ecochain-rewards",
    name: "EcoChain Rewards & Leaderboards",
    description: "Planned rewards and educational leaderboard experiences.",
    categoryId: "ecochain-gamify",
    ownerAdministrator: "EcoChain Operations",
    developmentStatus: "PLANNED",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "PUBLIC_OVERVIEW",
    auditHistoryReference: "NO-LIVE-AUDIT-SOURCE",
  },
  {
    id: "ecochain-merchandise",
    name: "EcoChain Merchandise",
    description: "Planned sustainability merchandise programs.",
    categoryId: "ecochain-gamify",
    ownerAdministrator: "EcoChain Operations",
    developmentStatus: "PLANNED",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "UNIT_OPERATIONS",
    auditHistoryReference: "NO-LIVE-AUDIT-SOURCE",
  },
  {
    id: "ecochain-sponsorship",
    name: "EcoChain Sponsorship Programs",
    description: "Planned sponsorship and partner support programs.",
    categoryId: "ecochain-gamify",
    ownerAdministrator: "EcoChain Operations",
    developmentStatus: "PLANNED",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "UNIT_OPERATIONS",
    auditHistoryReference: "NO-LIVE-AUDIT-SOURCE",
  },
  {
    id: "apcdaily-pay-card",
    name: "APCDaily Pay Card",
    description: "Planned financial payment card concept; not an active financial service.",
    categoryId: "apc-financial-payment-concepts",
    ownerAdministrator: "Pending authorized assignment",
    developmentStatus: "PLANNED",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "UNIT_OPERATIONS",
    auditHistoryReference: "NO-FINANCIAL-AUDIT-SOURCE",
  },
  {
    id: "apc-credit-building",
    name: "Future Payment & Credit-Building Concepts",
    description: "Planned payment and credit-building concepts; no activation or processing.",
    categoryId: "apc-financial-payment-concepts",
    ownerAdministrator: "Pending authorized assignment",
    developmentStatus: "PLANNED",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "UNIT_OPERATIONS",
    auditHistoryReference: "NO-FINANCIAL-AUDIT-SOURCE",
  },
  {
    id: "apc-command-ai",
    name: "APC Command AI",
    description: "Human-governed command and decision-support AI foundation.",
    categoryId: "apc-intelligence-technology",
    ownerAdministrator: "APC Intelligence",
    developmentStatus: "PROTOTYPE",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "HUMAN_APPROVAL_REQUIRED",
    auditHistoryReference: "APC-COMMAND-AI-HUMAN-APPROVAL-AUDIT",
  },
  {
    id: "lhm",
    name: "LHM - Logical Human Mentor",
    description: "Draft-only mentor and human-approved companion workflows.",
    categoryId: "apc-intelligence-technology",
    ownerAdministrator: "APC Intelligence",
    developmentStatus: "DEMO",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "HUMAN_APPROVAL_REQUIRED",
    auditHistoryReference: "LHM-DEMO-HUMAN-APPROVAL-AUDIT",
  },
  {
    id: "hermes",
    name: "HERMES",
    description: "Simulated dispatch and messaging companion; no autonomous execution.",
    categoryId: "apc-intelligence-technology",
    ownerAdministrator: "APC Intelligence",
    developmentStatus: "DEMO",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "HUMAN_APPROVAL_REQUIRED",
    auditHistoryReference: "HERMES-DEMO-HUMAN-APPROVAL-AUDIT",
  },
  {
    id: "mission-intelligence",
    name: "Mission Intelligence",
    description: "Permission-aware mission analysis subject to human approval.",
    categoryId: "apc-intelligence-technology",
    ownerAdministrator: "APC Intelligence",
    developmentStatus: "DEMO",
    integrationStatus: "NOT_CONNECTED",
    permissionClassification: "HUMAN_APPROVAL_REQUIRED",
    auditHistoryReference: "MISSION-INTELLIGENCE-DEMO-HUMAN-APPROVAL-AUDIT",
  },
  {
    id: "apc-mcc",
    name: "APC Master Control Center",
    description: "Authorized enterprise oversight dashboard and local application foundations.",
    categoryId: "apc-intelligence-technology",
    ownerAdministrator: "APC Owner",
    developmentStatus: "PROTOTYPE",
    integrationStatus: "LOCAL_DEVELOPMENT",
    permissionClassification: "ENTERPRISE_OVERSIGHT",
    auditHistoryReference: "APC-MCC-LOCAL-AUDIT-SOURCE",
  },
];

export function getOfficialUnitsByCategory(
  categoryId: APCOfficialCategoryId
): readonly APCOfficialUnit[] {
  return APC_OFFICIAL_UNITS.filter((unit) => unit.categoryId === categoryId);
}

export function getOfficialCategory(
  categoryId: APCOfficialCategoryId
): APCOfficialCategory | undefined {
  return APC_OFFICIAL_CATEGORIES.find((category) => category.id === categoryId);
}

export interface OfficialRegistryOverview {
  readonly categoryCount: number;
  readonly unitCount: number;
  readonly activeCount: number;
  readonly prototypeCount: number;
  readonly plannedCount: number;
  readonly demoCount: number;
  readonly notConnectedCount: number;
}

export function buildOfficialRegistryOverview(): OfficialRegistryOverview {
  return {
    categoryCount: APC_OFFICIAL_CATEGORIES.length,
    unitCount: APC_OFFICIAL_UNITS.length,
    activeCount: APC_OFFICIAL_UNITS.filter((unit) => unit.developmentStatus === "ACTIVE").length,
    prototypeCount: APC_OFFICIAL_UNITS.filter((unit) => unit.developmentStatus === "PROTOTYPE").length,
    plannedCount: APC_OFFICIAL_UNITS.filter((unit) => unit.developmentStatus === "PLANNED").length,
    demoCount: APC_OFFICIAL_UNITS.filter((unit) => unit.developmentStatus === "DEMO").length,
    notConnectedCount: APC_OFFICIAL_UNITS.filter((unit) => unit.integrationStatus === "NOT_CONNECTED").length,
  };
}

export interface OfficialUnitRegistrationProposal {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly categoryId: APCOfficialCategoryId;
  readonly ownerAdministrator: string;
  readonly developmentStatus: APCDevelopmentStatus;
  readonly integrationStatus: APCOfficialIntegrationStatus;
  readonly permissionClassification: APCPermissionClassification;
  readonly auditHistoryReference: string;
}

export type OfficialUnitRegistrationResult =
  | { readonly ok: true; readonly unit: APCOfficialUnit }
  | { readonly ok: false; readonly reason: "FORBIDDEN" | "INVALID_CATEGORY" | "DUPLICATE_ID" | "INVALID_PROPOSAL" };

export function validateControlledUnitRegistration(
  existingUnits: readonly APCOfficialUnit[],
  proposal: OfficialUnitRegistrationProposal,
  actorRole: "super_admin" | "app_admin" | "dispatcher"
): OfficialUnitRegistrationResult {
  if (actorRole !== "super_admin") {
    return { ok: false, reason: "FORBIDDEN" };
  }
  if (!proposal.id.trim() || !proposal.name.trim() || !proposal.description.trim()) {
    return { ok: false, reason: "INVALID_PROPOSAL" };
  }
  if (!APC_OFFICIAL_CATEGORIES.some((category) => category.id === proposal.categoryId)) {
    return { ok: false, reason: "INVALID_CATEGORY" };
  }
  if (existingUnits.some((unit) => unit.id === proposal.id)) {
    return { ok: false, reason: "DUPLICATE_ID" };
  }
  return { ok: true, unit: { ...proposal, id: proposal.id.trim(), name: proposal.name.trim() } };
}

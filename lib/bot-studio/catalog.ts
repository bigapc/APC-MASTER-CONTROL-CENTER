export type AccessClassification =
  | "public_approved"
  | "leadership_restricted"
  | "operator_scoped"
  | "academy_certified"
  | "partner_approved"
  | "internal_staff"
  | "franchise_approved";

export interface ApcKnowledgeSource {
  sourceId: string;
  title: string;
  owner: string;
  classification: AccessClassification;
  permittedConsumers: string[];
  version: string;
  status: "DRAFT";
  connectionState: "NOT_CONNECTED";
  isSimulatedDemo: true;
}

export interface BotStudioPricingTier {
  tierId: string;
  segment: "apc_unit" | "franchise" | "platform" | "apc_daily_paycard";
  targetAudience: string;
  monthlyRateUsd: number;
  annualRateUsd: number;
  includedBots: number;
  includedAcademySeats: number;
  deliverables: string[];
  status: "DRAFT";
  connectionState: "NOT_CONNECTED";
  isSimulatedDemo: true;
}

export const BOT_STUDIO_CATALOG_META = {
  status: "DRAFT",
  connectionState: "NOT_CONNECTED",
  isSimulatedDemo: true,
} as const;

export const APC_KNOWLEDGE_SOURCE_REGISTRY: ApcKnowledgeSource[] = [
  { sourceId: "APC-KNOW-001", title: "APC Mission, Core Values & Philosophy", owner: "APC Owner", classification: "public_approved", permittedConsumers: ["All APC Units", "Franchisees", "Academy", "LHM™"], version: "v1.0-draft", status: "DRAFT", connectionState: "NOT_CONNECTED", isSimulatedDemo: true },
  { sourceId: "APC-KNOW-002", title: "APC Leadership & Executive Playbook", owner: "APC Owner", classification: "leadership_restricted", permittedConsumers: ["LHM™ Pilot Leadership Only (Environment B)"], version: "v1.0-draft", status: "DRAFT", connectionState: "NOT_CONNECTED", isSimulatedDemo: true },
  { sourceId: "APC-KNOW-003", title: "SafeConnect & CSC 2.0 Operational SOPs", owner: "SafeConnect Ops", classification: "operator_scoped", permittedConsumers: ["Authorized SafeConnect Units", "B2B Ops Bots"], version: "v1.0-draft", status: "DRAFT", connectionState: "NOT_CONNECTED", isSimulatedDemo: true },
  { sourceId: "APC-KNOW-004", title: "APC Academy Bot Governance & Compliance Manual", owner: "APC Academy", classification: "academy_certified", permittedConsumers: ["Operators who pass APC-ACAD-101 – 303"], version: "v1.0-draft", status: "DRAFT", connectionState: "NOT_CONNECTED", isSimulatedDemo: true },
  { sourceId: "APC-KNOW-005", title: "APC Daily PayCard Program & Onboarding Guide", owner: "APC Financial Ops", classification: "partner_approved", permittedConsumers: ["APC Daily PayCard Tier Subscribers"], version: "v1.0-draft", status: "DRAFT", connectionState: "NOT_CONNECTED", isSimulatedDemo: true },
  { sourceId: "APC-KNOW-006", title: "APC Employee Handbook & Workplace Conduct Standards", owner: "APC HR / Operations", classification: "internal_staff", permittedConsumers: ["Internal APC Staff", "LHM™ Workplace Support"], version: "v1.0-draft", status: "DRAFT", connectionState: "NOT_CONNECTED", isSimulatedDemo: true },
  { sourceId: "APC-KNOW-007", title: "APC Franchise Operations & Brand Standards Guide", owner: "APC Franchise Ops", classification: "franchise_approved", permittedConsumers: ["Verified Franchisees", "Franchise Growth Bots"], version: "v1.0-draft", status: "DRAFT", connectionState: "NOT_CONNECTED", isSimulatedDemo: true },
  { sourceId: "APC-KNOW-008", title: "APC Data Privacy, Incident Escalation & Audit Policy", owner: "APC Security / Legal", classification: "operator_scoped", permittedConsumers: ["All Active Unit Admins", "Franchisees", "LHM™"], version: "v1.0-draft", status: "DRAFT", connectionState: "NOT_CONNECTED", isSimulatedDemo: true },
];

export const BOT_STUDIO_PRICING_MATRIX: BotStudioPricingTier[] = [
  { tierId: "tier-unit-starter", segment: "apc_unit", targetAudience: "Individual APC Units", monthlyRateUsd: 99, annualRateUsd: 990, includedBots: 2, includedAcademySeats: 5, deliverables: ["Internal SOP assistant", "Local unit onboarding checklists", "APC-branded client intake templates"], status: "DRAFT", connectionState: "NOT_CONNECTED", isSimulatedDemo: true },
  { tierId: "tier-franchise-pro", segment: "franchise", targetAudience: "Franchisees & B2B Bot Clients", monthlyRateUsd: 299, annualRateUsd: 2990, includedBots: 5, includedAcademySeats: 15, deliverables: ["Co-branded #D10012 / #0D0D0D ad creatives", "B2B pitch decks", "Local lead-capture bot scripts", "Campaign toolkits"], status: "DRAFT", connectionState: "NOT_CONNECTED", isSimulatedDemo: true },
  { tierId: "tier-platform-suite", segment: "platform", targetAudience: "SafeConnect, CSC 2.0 & Multi-Platform Partners", monthlyRateUsd: 149, annualRateUsd: 1490, includedBots: 12, includedAcademySeats: 50, deliverables: ["Multi-entity B2B subscription funnels", "Custom ad packs", "Partner onboarding playbooks", "Audit-ready reporting"], status: "DRAFT", connectionState: "NOT_CONNECTED", isSimulatedDemo: true },
  { tierId: "tier-paycard-connect", segment: "apc_daily_paycard", targetAudience: "APC Daily PayCard Units & Partners", monthlyRateUsd: 199, annualRateUsd: 1990, includedBots: 3, includedAcademySeats: 10, deliverables: ["PayCard partner recruitment ads", "B2B outreach sequences", "Automated cardholder/partner FAQ bots"], status: "DRAFT", connectionState: "NOT_CONNECTED", isSimulatedDemo: true },
];

/**
 * LHM™ Core Type Definitions
 * Enforces explicit simulated demo boundaries, draft/unconnected states,
 * and human-approval gates across companions, knowledge sources, and catalogs.
 */

export type CompanionId = "LHM" | "HERMES" | "MISSION_INTELLIGENCE";

export type LifecycleStatus =
  | "DRAFT"
  | "NOT_CONNECTED"
  | "STAGED_FOR_REVIEW"
  | "APPROVED_FOR_DEMO";

export type ConnectionState = "NOT_CONNECTED" | "SIMULATED_SANDBOX";

export type KnowledgeSourceCategory =
  | "OPERATIONAL_PLAYBOOK"
  | "GOVERNANCE_POLICY"
  | "PRICING_CATALOG"
  | "WORKFLOW_TEMPLATE"
  | "COMPLIANCE_REFERENCE";

export type ApprovalRiskLevel = "LOW" | "MEDIUM" | "HIGH";

export interface SimulatedBoundaryMeta {
  /** Always true in simulated demo mode; blocks live external writes or live billing. */
  readonly isSimulatedDemo: true;
  readonly environment: "DEMO_SANDBOX";
  readonly requiresHumanApproval: true;
  readonly lastVerifiedAt: string;
  readonly boundaryNotes: string;
}

export interface HumanApprovalGate {
  readonly gateId: string;
  readonly actionType: string;
  readonly targetCompanion: CompanionId;
  readonly riskLevel: ApprovalRiskLevel;
  readonly requiresExplicitHumanSignoff: true;
  readonly autoExecuteAllowed: false;
  status: "PENDING_HUMAN_APPROVAL" | "APPROVED_IN_DEMO" | "REJECTED_IN_DEMO";
  reviewerNote?: string;
  reviewedAt?: string;
}

export interface LhmKnowledgeSource {
  readonly id: string;
  readonly title: string;
  readonly category: KnowledgeSourceCategory;
  readonly summary: string;
  readonly version: string;
  readonly lifecycleStatus: LifecycleStatus;
  readonly connectionState: ConnectionState;
  readonly tags: readonly string[];
  readonly updatedAt: string;
  readonly boundary: SimulatedBoundaryMeta;
}

export interface LhmPricingCatalogItem {
  readonly sku: string;
  readonly name: string;
  readonly tier: "STARTER_DEMO" | "GROWTH_DEMO" | "ENTERPRISE_DEMO";
  readonly unitLabel: string;
  /** Indicative simulated figure only; not a live invoice or binding quote. */
  readonly simulatedPriceUsd: number;
  readonly lifecycleStatus: LifecycleStatus;
  readonly connectionState: ConnectionState;
  readonly includedCapabilities: readonly string[];
  readonly requiresHumanApprovalForQuote: true;
  readonly boundary: SimulatedBoundaryMeta;
}

export interface LhmCompanionProfile {
  readonly companionId: "LHM";
  readonly displayName: "LHM™";
  readonly codename: string;
  readonly roleSummary: string;
  readonly lifecycleStatus: LifecycleStatus;
  readonly connectionState: ConnectionState;
  readonly isolatedFromOtherCompanions: true;
  readonly allowedPeerCompanions: readonly Exclude<CompanionId, "LHM">[];
  readonly activeKnowledgeSourceIds: readonly string[];
  readonly catalogSkus: readonly string[];
  readonly defaultApprovalGate: HumanApprovalGate;
  readonly boundary: SimulatedBoundaryMeta;
}

export interface LhmDemoSnapshot {
  readonly snapshotId: string;
  readonly createdAt: string;
  readonly branchContext: string;
  readonly profile: LhmCompanionProfile;
  readonly knowledgeSources: readonly LhmKnowledgeSource[];
  readonly pricingCatalog: readonly LhmPricingCatalogItem[];
  readonly pendingApprovals: readonly HumanApprovalGate[];
  readonly boundary: SimulatedBoundaryMeta;
}

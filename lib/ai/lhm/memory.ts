import { LHM_KNOWLEDGE_REGISTRY } from './knowledge-registry.ts';
import type { AccessClassification } from '../../bot-studio/catalog.ts';
import type { LhmKnowledgeSourceRecord } from './knowledge-registry.ts';

export const LHM_MEMORY_META = {
  companion: "LHM™",
  pilotAudience: "apc_leadership",
  status: "DRAFT",
  connectionState: "NOT_CONNECTED",
  isSimulatedDemo: true,
} as const;

export type LhmEnvironment = "environment_a_personal" | "environment_b_organizational";

export interface LhmMemoryBoundaryPolicy {
  environment: LhmEnvironment;
  privateByDefault: boolean;
  crossUserRetrievalAllowed: false;
  covertMonitoringAllowed: false;
  humanApprovalRequiredForActions: true;
}

export const LHM_ENVIRONMENT_POLICIES: Record<LhmEnvironment, LhmMemoryBoundaryPolicy> = {
  environment_a_personal: {
    environment: "environment_a_personal",
    privateByDefault: true,
    crossUserRetrievalAllowed: false,
    covertMonitoringAllowed: false,
    humanApprovalRequiredForActions: true,
  },
  environment_b_organizational: {
    environment: "environment_b_organizational",
    privateByDefault: true,
    crossUserRetrievalAllowed: false,
    covertMonitoringAllowed: false,
    humanApprovalRequiredForActions: true,
  },
};

export function getAuthorizedLhmKnowledgeSources(
  grantedClassifications: readonly AccessClassification[],
  isLeadershipPilotAuthorized: boolean,
): LhmKnowledgeSourceRecord[] {
  if (!isLeadershipPilotAuthorized) return [];
  const allowed = new Set<AccessClassification>(grantedClassifications);
  return LHM_KNOWLEDGE_REGISTRY.filter((src) =>
    allowed.has(src.accessClassification),
  );
}

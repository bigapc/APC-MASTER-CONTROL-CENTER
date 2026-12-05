import type { LhmKnowledgeSourceRecord } from './knowledge-registry.ts';

export type LhmConnectionStatus = 'NOT_CONNECTED';
export type LhmRecordStatus = 'DRAFT';
export type LhmWorkspaceType = 'personal' | 'organizational';
export type LhmPilotCohort = 'apc_leadership';
export type LhmInteractionModeId = 'mentor' | 'leadership' | 'learning' | 'business' | 'communication' | 'problem_solving' | 'reflection' | 'training';

export interface LhmInteractionMode {
  id: LhmInteractionModeId;
  name: string;
  primaryFocus: string;
  recommendedWorkspaces: LhmWorkspaceType[];
  promptGuardrail: string;
  recordStatus: LhmRecordStatus;
  integrationStatus: LhmConnectionStatus;
  isSimulatedDemo: true;
}

export type LhmKnowledgeSource = LhmKnowledgeSourceRecord;

export interface LhmPrivacyBoundary {
  workspace: LhmWorkspaceType;
  allowsCrossWorkspaceLeakage: false;
  allowsExternalProviderCalls: false;
  memoryRetentionPolicy: string;
  recordStatus: LhmRecordStatus;
  integrationStatus: LhmConnectionStatus;
  isSimulatedDemo: true;
}

export interface LhmSessionRequest {
  callerCohort?: string | null;
  workspace: LhmWorkspaceType;
  mode: LhmInteractionModeId;
  topic: string;
  knowledgeSourceIds?: string[];
}

export interface LhmSimulatedResponse {
  allowed: boolean;
  reason?: string;
  workspace: LhmWorkspaceType;
  mode: LhmInteractionModeId;
  pilotCohort: LhmPilotCohort;
  referencedSources: LhmKnowledgeSource[];
  guidanceSteps: string[];
  privacyBoundary: LhmPrivacyBoundary;
  recordStatus: LhmRecordStatus;
  integrationStatus: LhmConnectionStatus;
  isSimulatedDemo: true;
}

import { LHM_KNOWLEDGE_REGISTRY } from './knowledge-registry.ts';
import type { LhmInteractionMode, LhmKnowledgeSource, LhmPilotCohort, LhmPrivacyBoundary, LhmSessionRequest, LhmSimulatedResponse, LhmWorkspaceType } from './types.ts';

export const LHM_PILOT_COHORT: LhmPilotCohort = 'apc_leadership';

export const LHM_INTERACTION_MODES: readonly LhmInteractionMode[] = [
  {
    "id": "mentor",
    "name": "Mentor Mode",
    "primaryFocus": "Personal and professional growth guidance.",
    "recommendedWorkspaces": [
      "personal",
      "organizational"
    ],
    "promptGuardrail": "Ask clarifying questions and frame trade-offs without prescribing unverified actions.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "leadership",
    "name": "Leadership Mode",
    "primaryFocus": "Leadership development and management scenarios.",
    "recommendedWorkspaces": [
      "organizational",
      "personal"
    ],
    "promptGuardrail": "Separate strategic direction from execution and highlight governance boundaries.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "learning",
    "name": "Learning Mode",
    "primaryFocus": "Structured lessons, explanations, and practice.",
    "recommendedWorkspaces": [
      "personal",
      "organizational"
    ],
    "promptGuardrail": "Break concepts into clear steps and distinguish draft notes from official policy.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "business",
    "name": "Business Mode",
    "primaryFocus": "Business planning, operations, and structured proposals.",
    "recommendedWorkspaces": [
      "organizational",
      "personal"
    ],
    "promptGuardrail": "Keep plans and projections labeled as draft/simulated until verified.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "communication",
    "name": "Communication Mode",
    "primaryFocus": "Writing, stakeholder messaging, and conversation prep.",
    "recommendedWorkspaces": [
      "organizational",
      "personal"
    ],
    "promptGuardrail": "Keep tone constructive and clearly separate draft suggestions from approved policy.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "problem_solving",
    "name": "Problem-Solving Mode",
    "primaryFocus": "Breaking challenges into facts, options, risks, and steps.",
    "recommendedWorkspaces": [
      "organizational",
      "personal"
    ],
    "promptGuardrail": "Separate verified facts from assumptions before proposing next steps.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "reflection",
    "name": "Reflection Mode",
    "primaryFocus": "Personal progress, lessons learned, and accountability.",
    "recommendedWorkspaces": [
      "personal"
    ],
    "promptGuardrail": "Keep personal reflections private to the user workspace.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  },
  {
    "id": "training",
    "name": "Training Mode",
    "primaryFocus": "Structured learning and scenario practice.",
    "recommendedWorkspaces": [
      "organizational",
      "personal"
    ],
    "promptGuardrail": "Run simulated scenarios with no live side effects.",
    "recordStatus": "DRAFT",
    "integrationStatus": "NOT_CONNECTED",
    "isSimulatedDemo": true
  }
] as const;

export function getLhmPrivacyBoundary(workspace: LhmWorkspaceType): LhmPrivacyBoundary {
  return {
    workspace,
    allowsCrossWorkspaceLeakage: false,
    allowsExternalProviderCalls: false,
    memoryRetentionPolicy: workspace === 'personal' ? 'Simulated personal workspace boundary; never shared with organizational leadership.' : 'Simulated organizational leadership boundary; scoped to authorized leadership context.',
    recordStatus: 'DRAFT',
    integrationStatus: 'NOT_CONNECTED',
    isSimulatedDemo: true,
  };
}

export function isAuthorizedForLhmPilot(callerCohort?: string | null): boolean {
  return callerCohort === LHM_PILOT_COHORT;
}

export function resolveKnowledgeSources(sourceIds?: string[]): LhmKnowledgeSource[] {
  if (!sourceIds || sourceIds.length === 0) return [];
  const requested = new Set(sourceIds);
  return LHM_KNOWLEDGE_REGISTRY.filter((entry) => requested.has(entry.id));
}

export function runSimulatedLhmSession(request: LhmSessionRequest): LhmSimulatedResponse {
  const privacyBoundary = getLhmPrivacyBoundary(request.workspace);
  if (!isAuthorizedForLhmPilot(request.callerCohort)) {
    return { allowed: false, reason: 'LHM initial pilot is restricted to apc_leadership.', workspace: request.workspace, mode: request.mode, pilotCohort: LHM_PILOT_COHORT, referencedSources: [], guidanceSteps: [], privacyBoundary, recordStatus: 'DRAFT', integrationStatus: 'NOT_CONNECTED', isSimulatedDemo: true };
  }
  const referencedSources = resolveKnowledgeSources(request.knowledgeSourceIds);
  const modeSpec = LHM_INTERACTION_MODES.find((item) => item.id === request.mode);
  const topic = request.topic.trim() || 'Leadership development check-in';
  return {
    allowed: true,
    workspace: request.workspace,
    mode: request.mode,
    pilotCohort: LHM_PILOT_COHORT,
    referencedSources,
    guidanceSteps: [
      `${modeSpec?.name ?? request.mode}: Clarify goals for "${topic}" in the ${request.workspace} environment.`,
      modeSpec?.promptGuardrail ?? 'Maintain nonconnected simulated demo boundaries.',
      referencedSources.length > 0 ? `Draft references selected: ${referencedSources.map((s) => s.id).join(', ')}.` : 'No knowledge sources selected; treat output as simulated guidance.',
    ],
    privacyBoundary,
    recordStatus: 'DRAFT',
    integrationStatus: 'NOT_CONNECTED',
    isSimulatedDemo: true,
  };
}

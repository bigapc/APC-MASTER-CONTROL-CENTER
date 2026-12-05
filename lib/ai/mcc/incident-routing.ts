export type MccCompanionId = 'LHM' | 'HERMES' | 'MISSION_INTELLIGENCE';

export type MccIncidentSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type MccIncidentCategory =
  | 'GUARDRAIL_BOUNDARY'
  | 'QUEUE_BACKLOG'
  | 'CONNECTOR_DEGRADED'
  | 'GOVERNANCE_POLICY'
  | 'KNOWLEDGE_SYNC';

export type MccIncidentStatus =
  | 'OPEN'
  | 'TRIAGED'
  | 'AWAITING_HUMAN_REVIEW'
  | 'RESOLVED';

export type MccAuditActorKind =
  | 'OPERATOR'
  | 'COMPANION_ROUTER'
  | 'SYSTEM_GUARD';

export interface MccOperationalIncident {
  readonly incidentId: string;
  readonly title: string;
  readonly targetScope: string;
  readonly category: MccIncidentCategory;
  readonly severity: MccIncidentSeverity;
  readonly status: MccIncidentStatus;
  readonly createdAt: string;
  readonly requiresHumanApproval: boolean;
  readonly isSimulatedContext: boolean;
}

export interface MccCompanionRoutingDecision {
  readonly incidentId: string;
  readonly primaryCompanion: MccCompanionId;
  readonly secondaryCompanions: readonly MccCompanionId[];
  readonly targetScope: string;
  readonly severity: MccIncidentSeverity;
  readonly priorityScore: number;
  readonly requiresHumanApproval: boolean;
  readonly autoDispatchAllowed: false;
  readonly routingReason: string;
}

export interface MccIncidentBoardSummary {
  readonly totalIncidents: number;
  readonly openOrTriagedCount: number;
  readonly awaitingHumanReviewCount: number;
  readonly resolvedCount: number;
  readonly byCompanion: Readonly<Record<MccCompanionId, number>>;
  readonly bySeverity: Readonly<Record<MccIncidentSeverity, number>>;
  readonly routes: readonly MccCompanionRoutingDecision[];
}

export interface MccStatusTransitionCheck {
  readonly allowed: boolean;
  readonly fromStatus: MccIncidentStatus;
  readonly toStatus: MccIncidentStatus;
  readonly reason: string;
}

export interface MccIncidentAuditEntry {
  readonly entryId: string;
  readonly incidentId: string;
  readonly actorKind: MccAuditActorKind;
  readonly actorId: string;
  readonly action: string;
  readonly fromStatus: MccIncidentStatus;
  readonly toStatus: MccIncidentStatus;
  readonly primaryCompanion: MccCompanionId;
  readonly targetScope: string;
  readonly requiresHumanApproval: boolean;
  readonly isSimulatedContext: boolean;
  readonly autoDispatchAllowed: false;
  readonly occurredAt: string;
  readonly note: string;
}

const SEVERITY_WEIGHT: Readonly<Record<MccIncidentSeverity, number>> = {
  CRITICAL: 400,
  HIGH: 300,
  MEDIUM: 200,
  LOW: 100,
};

const ALLOWED_STATUS_TRANSITIONS: Readonly<
  Record<MccIncidentStatus, readonly MccIncidentStatus[]>
> = {
  OPEN: ['TRIAGED', 'AWAITING_HUMAN_REVIEW', 'RESOLVED'],
  TRIAGED: ['AWAITING_HUMAN_REVIEW', 'RESOLVED', 'OPEN'],
  AWAITING_HUMAN_REVIEW: ['TRIAGED', 'RESOLVED'],
  RESOLVED: ['OPEN'],
};

function resolvePrimaryCompanion(
  category: MccIncidentCategory,
  targetScope: string,
): MccCompanionId {
  const normalizedScope = targetScope.toLowerCase();

  if (
    normalizedScope.includes('hermes') ||
    category === 'CONNECTOR_DEGRADED'
  ) {
    return 'HERMES';
  }
  if (
    normalizedScope.includes('knowledge') ||
    normalizedScope.includes('registry') ||
    category === 'KNOWLEDGE_SYNC'
  ) {
    return 'MISSION_INTELLIGENCE';
  }
  if (
    category === 'GUARDRAIL_BOUNDARY' ||
    category === 'GOVERNANCE_POLICY' ||
    category === 'QUEUE_BACKLOG'
  ) {
    return 'LHM';
  }
  return 'LHM';
}

function resolveSecondaryCompanions(
  primary: MccCompanionId,
  category: MccIncidentCategory,
): readonly MccCompanionId[] {
  const allCompanions: readonly MccCompanionId[] = [
    'LHM',
    'HERMES',
    'MISSION_INTELLIGENCE',
  ];

  if (category === 'GUARDRAIL_BOUNDARY') {
    return allCompanions.filter((companion) => companion !== primary);
  }
  if (primary === 'LHM') {
    return ['MISSION_INTELLIGENCE'];
  }
  if (primary === 'HERMES') {
    return ['LHM'];
  }
  return ['LHM'];
}

export function routeMccIncident(
  incident: MccOperationalIncident,
): MccCompanionRoutingDecision {
  const primaryCompanion = resolvePrimaryCompanion(
    incident.category,
    incident.targetScope,
  );
  const secondaryCompanions = resolveSecondaryCompanions(
    primaryCompanion,
    incident.category,
  );

  const humanGateBonus = incident.requiresHumanApproval ? 25 : 0;
  const simulationPenalty = incident.isSimulatedContext ? -10 : 0;
  const priorityScore =
    SEVERITY_WEIGHT[incident.severity] + humanGateBonus + simulationPenalty;

  return {
    incidentId: incident.incidentId,
    primaryCompanion,
    secondaryCompanions,
    targetScope: incident.targetScope,
    severity: incident.severity,
    priorityScore,
    requiresHumanApproval: incident.requiresHumanApproval,
    autoDispatchAllowed: false,
    routingReason: `Routed ${incident.category} (${incident.severity}) in ${incident.targetScope} to ${primaryCompanion} with mandatory human approval gate.`,
  };
}

export function buildMccIncidentBoard(
  incidents: readonly MccOperationalIncident[],
): MccIncidentBoardSummary {
  const byCompanion: Record<MccCompanionId, number> = {
    LHM: 0,
    HERMES: 0,
    MISSION_INTELLIGENCE: 0,
  };

  const bySeverity: Record<MccIncidentSeverity, number> = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
  };

  let openOrTriagedCount = 0;
  let awaitingHumanReviewCount = 0;
  let resolvedCount = 0;

  const routes = incidents
    .map((incident) => {
      bySeverity[incident.severity] += 1;

      if (incident.status === 'OPEN' || incident.status === 'TRIAGED') {
        openOrTriagedCount += 1;
      } else if (incident.status === 'AWAITING_HUMAN_REVIEW') {
        awaitingHumanReviewCount += 1;
      } else if (incident.status === 'RESOLVED') {
        resolvedCount += 1;
      }

      const route = routeMccIncident(incident);
      byCompanion[route.primaryCompanion] += 1;
      return route;
    })
    .sort((a, b) => {
      if (b.priorityScore !== a.priorityScore) {
        return b.priorityScore - a.priorityScore;
      }
      return a.incidentId.localeCompare(b.incidentId);
    });

  return {
    totalIncidents: incidents.length,
    openOrTriagedCount,
    awaitingHumanReviewCount,
    resolvedCount,
    byCompanion,
    bySeverity,
    routes,
  };
}

export function canTransitionMccIncidentStatus(
  incident: Pick<
    MccOperationalIncident,
    'status' | 'requiresHumanApproval' | 'category'
  >,
  nextStatus: MccIncidentStatus,
): MccStatusTransitionCheck {
  const fromStatus = incident.status;

  if (fromStatus === nextStatus) {
    return {
      allowed: false,
      fromStatus,
      toStatus: nextStatus,
      reason: `Incident is already in ${fromStatus} status.`,
    };
  }

  if (
    nextStatus === 'AWAITING_HUMAN_REVIEW' &&
    !incident.requiresHumanApproval
  ) {
    return {
      allowed: false,
      fromStatus,
      toStatus: nextStatus,
      reason:
        'Cannot transition to AWAITING_HUMAN_REVIEW when requiresHumanApproval is false.',
    };
  }

  if (
    nextStatus === 'RESOLVED' &&
    incident.category === 'GUARDRAIL_BOUNDARY' &&
    incident.requiresHumanApproval &&
    fromStatus !== 'AWAITING_HUMAN_REVIEW'
  ) {
    return {
      allowed: false,
      fromStatus,
      toStatus: nextStatus,
      reason:
        'GUARDRAIL_BOUNDARY incidents requiring human approval must pass through AWAITING_HUMAN_REVIEW before RESOLVED.',
    };
  }

  const allowedTargets = ALLOWED_STATUS_TRANSITIONS[fromStatus];
  if (!allowedTargets.includes(nextStatus)) {
    return {
      allowed: false,
      fromStatus,
      toStatus: nextStatus,
      reason: `Transition from ${fromStatus} to ${nextStatus} is not permitted.`,
    };
  }

  return {
    allowed: true,
    fromStatus,
    toStatus: nextStatus,
    reason: `Transition from ${fromStatus} to ${nextStatus} is permitted.`,
  };
}

export function transitionMccIncidentStatus(
  incident: MccOperationalIncident,
  nextStatus: MccIncidentStatus,
  auditInput: {
    readonly entryId: string;
    readonly actorKind: MccAuditActorKind;
    readonly actorId: string;
    readonly occurredAt: string;
    readonly note: string;
  },
):
  | {
      readonly ok: true;
      readonly incident: MccOperationalIncident;
      readonly auditEntry: MccIncidentAuditEntry;
    }
  | {
      readonly ok: false;
      readonly check: MccStatusTransitionCheck;
    } {
  const check = canTransitionMccIncidentStatus(incident, nextStatus);
  if (!check.allowed) {
    return { ok: false, check };
  }

  const nextIncident: MccOperationalIncident = {
    ...incident,
    status: nextStatus,
  };

  const auditEntry = buildMccIncidentAuditEntry({
    entryId: auditInput.entryId,
    incident: nextIncident,
    fromStatus: incident.status,
    toStatus: nextStatus,
    actorKind: auditInput.actorKind,
    actorId: auditInput.actorId,
    action: `STATUS_${incident.status}_TO_${nextStatus}`,
    occurredAt: auditInput.occurredAt,
    note: auditInput.note,
  });

  return {
    ok: true,
    incident: nextIncident,
    auditEntry,
  };
}

export function buildMccIncidentAuditEntry(params: {
  readonly entryId: string;
  readonly incident: MccOperationalIncident;
  readonly fromStatus: MccIncidentStatus;
  readonly toStatus: MccIncidentStatus;
  readonly actorKind: MccAuditActorKind;
  readonly actorId: string;
  readonly action: string;
  readonly occurredAt: string;
  readonly note: string;
}): MccIncidentAuditEntry {
  const route = routeMccIncident(params.incident);

  return {
    entryId: params.entryId,
    incidentId: params.incident.incidentId,
    actorKind: params.actorKind,
    actorId: params.actorId,
    action: params.action,
    fromStatus: params.fromStatus,
    toStatus: params.toStatus,
    primaryCompanion: route.primaryCompanion,
    targetScope: params.incident.targetScope,
    requiresHumanApproval: params.incident.requiresHumanApproval,
    isSimulatedContext: params.incident.isSimulatedContext,
    autoDispatchAllowed: false,
    occurredAt: params.occurredAt,
    note: params.note,
  };
}

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildMccIncidentAuditEntry,
  canTransitionMccIncidentStatus,
  buildMccIncidentBoard,
  routeMccIncident,
  transitionMccIncidentStatus,
  type MccIncidentCategory,
  type MccIncidentSeverity,
  type MccIncidentStatus,
  type MccOperationalIncident,
} from '../lib/ai/mcc/incident-routing.ts';

function makeIncident(
  overrides: Partial<MccOperationalIncident> & {
    readonly incidentId: string;
    readonly title: string;
    readonly targetScope: string;
    readonly category: MccIncidentCategory;
    readonly severity: MccIncidentSeverity;
    readonly status: MccIncidentStatus;
  },
): MccOperationalIncident {
  return {
    createdAt: '2026-12-05T08:00:00.000Z',
    requiresHumanApproval: true,
    isSimulatedContext: false,
    ...overrides,
  };
}

describe('lib/ai/mcc/incident-routing companion routing and board summary', () => {
  it('returns an empty board summary for an empty incident list', () => {
    const summary = buildMccIncidentBoard([]);

    assert.deepEqual(summary, {
      totalIncidents: 0,
      openOrTriagedCount: 0,
      awaitingHumanReviewCount: 0,
      resolvedCount: 0,
      byCompanion: {
        LHM: 0,
        HERMES: 0,
        MISSION_INTELLIGENCE: 0,
      },
      bySeverity: {
        CRITICAL: 0,
        HIGH: 0,
        MEDIUM: 0,
        LOW: 0,
      },
      routes: [],
    });
  });

  it('routes connector/hermes, knowledge/registry, and boundary/governance/queue incidents with secondary companions and autoDispatchAllowed=false', () => {
    const hermesConnectorIncident = makeIncident({
      incidentId: 'inc-mcc-101',
      title: 'Hermes webhook connector degraded',
      targetScope: 'apc-mcc/hermes-queue',
      category: 'CONNECTOR_DEGRADED',
      severity: 'HIGH',
      status: 'OPEN',
      requiresHumanApproval: true,
      isSimulatedContext: false,
    });

    const knowledgeSyncIncident = makeIncident({
      incidentId: 'inc-mcc-102',
      title: 'Knowledge registry sync drift',
      targetScope: 'apc-mcc/knowledge-registry',
      category: 'KNOWLEDGE_SYNC',
      severity: 'MEDIUM',
      status: 'TRIAGED',
      requiresHumanApproval: false,
      isSimulatedContext: true,
    });

    const boundaryIncident = makeIncident({
      incidentId: 'inc-mcc-103',
      title: 'Draft approval boundary check',
      targetScope: 'apc-mcc/leadership-pilot',
      category: 'GUARDRAIL_BOUNDARY',
      severity: 'CRITICAL',
      status: 'AWAITING_HUMAN_REVIEW',
      requiresHumanApproval: true,
      isSimulatedContext: false,
    });

    const hermesRoute = routeMccIncident(hermesConnectorIncident);
    assert.equal(hermesRoute.primaryCompanion, 'HERMES');
    assert.deepEqual(hermesRoute.secondaryCompanions, ['LHM']);
    assert.equal(hermesRoute.priorityScore, 325);
    assert.equal(hermesRoute.autoDispatchAllowed, false);

    const knowledgeRoute = routeMccIncident(knowledgeSyncIncident);
    assert.equal(knowledgeRoute.primaryCompanion, 'MISSION_INTELLIGENCE');
    assert.deepEqual(knowledgeRoute.secondaryCompanions, ['LHM']);
    assert.equal(knowledgeRoute.priorityScore, 190);
    assert.equal(knowledgeRoute.autoDispatchAllowed, false);

    const boundaryRoute = routeMccIncident(boundaryIncident);
    assert.equal(boundaryRoute.primaryCompanion, 'LHM');
    assert.deepEqual(boundaryRoute.secondaryCompanions, [
      'HERMES',
      'MISSION_INTELLIGENCE',
    ]);
    assert.equal(boundaryRoute.priorityScore, 425);
    assert.equal(boundaryRoute.autoDispatchAllowed, false);
  });

  it('sorts routes by priorityScore descending then incidentId ascending and tallies status, severity, and companion counts', () => {
    const resolvedLowLhm = makeIncident({
      incidentId: 'inc-mcc-204',
      title: 'Resolved queue backlog item',
      targetScope: 'apc-mcc/queue-view',
      category: 'QUEUE_BACKLOG',
      severity: 'LOW',
      status: 'RESOLVED',
      requiresHumanApproval: false,
      isSimulatedContext: false,
    });

    const tiedHighA = makeIncident({
      incidentId: 'inc-mcc-202',
      title: 'High governance policy check A',
      targetScope: 'apc-mcc/governance',
      category: 'GOVERNANCE_POLICY',
      severity: 'HIGH',
      status: 'OPEN',
      requiresHumanApproval: false,
      isSimulatedContext: false,
    });

    const tiedHighB = makeIncident({
      incidentId: 'inc-mcc-201',
      title: 'High hermes scope check B',
      targetScope: 'apc-mcc/hermes-dispatch',
      category: 'QUEUE_BACKLOG',
      severity: 'HIGH',
      status: 'TRIAGED',
      requiresHumanApproval: false,
      isSimulatedContext: false,
    });

    const awaitingCritical = makeIncident({
      incidentId: 'inc-mcc-203',
      title: 'Critical boundary review',
      targetScope: 'apc-mcc/guardrails',
      category: 'GUARDRAIL_BOUNDARY',
      severity: 'CRITICAL',
      status: 'AWAITING_HUMAN_REVIEW',
      requiresHumanApproval: true,
      isSimulatedContext: true,
    });

    const summary = buildMccIncidentBoard([
      resolvedLowLhm,
      tiedHighA,
      tiedHighB,
      awaitingCritical,
    ]);

    assert.equal(summary.totalIncidents, 4);
    assert.equal(summary.openOrTriagedCount, 2);
    assert.equal(summary.awaitingHumanReviewCount, 1);
    assert.equal(summary.resolvedCount, 1);
    assert.deepEqual(summary.bySeverity, {
      CRITICAL: 1,
      HIGH: 2,
      MEDIUM: 0,
      LOW: 1,
    });
    assert.deepEqual(summary.byCompanion, {
      LHM: 2,
      HERMES: 1,
      MISSION_INTELLIGENCE: 1,
    });
    assert.deepEqual(
      summary.routes.map((route) => ({
        incidentId: route.incidentId,
        priorityScore: route.priorityScore,
      })),
      [
        { incidentId: 'inc-mcc-203', priorityScore: 415 },
        { incidentId: 'inc-mcc-201', priorityScore: 300 },
        { incidentId: 'inc-mcc-202', priorityScore: 300 },
        { incidentId: 'inc-mcc-204', priorityScore: 100 },
      ],
    );
  });

  it('preserves input array order and immutability', () => {
    const first = makeIncident({
      incidentId: 'inc-mcc-302',
      title: 'Lower priority item',
      targetScope: 'apc-mcc/queue',
      category: 'QUEUE_BACKLOG',
      severity: 'LOW',
      status: 'OPEN',
    });

    const second = makeIncident({
      incidentId: 'inc-mcc-301',
      title: 'Higher priority item',
      targetScope: 'apc-mcc/registry',
      category: 'KNOWLEDGE_SYNC',
      severity: 'CRITICAL',
      status: 'OPEN',
    });

    const input: readonly MccOperationalIncident[] = [first, second];
    const snapshotIds = input.map((item) => item.incidentId);

    const summary = buildMccIncidentBoard(input);

    assert.deepEqual(
      input.map((item) => item.incidentId),
      snapshotIds,
    );
    assert.equal(summary.routes[0]?.incidentId, 'inc-mcc-301');
  });

  it('requires human review before resolving guarded boundary incidents', () => {
    const boundaryIncident = makeIncident({
      incidentId: 'inc-mcc-boundary-transition',
      title: 'Guardrail boundary review',
      targetScope: 'apc-mcc/leadership-pilot',
      category: 'GUARDRAIL_BOUNDARY',
      severity: 'HIGH',
      status: 'OPEN',
    });

    const directResolution = canTransitionMccIncidentStatus(
      boundaryIncident,
      'RESOLVED',
    );
    assert.equal(directResolution.allowed, false);
    assert.match(directResolution.reason, /must pass through AWAITING_HUMAN_REVIEW/);

    const toReview = transitionMccIncidentStatus(
      boundaryIncident,
      'AWAITING_HUMAN_REVIEW',
      {
        entryId: 'audit-boundary-1',
        actorKind: 'OPERATOR',
        actorId: 'operator-1',
        occurredAt: '2026-12-05T08:30:00.000Z',
        note: 'Submitting for human review.',
      },
    );
    assert.equal(toReview.ok, true);
    if (!toReview.ok) {
      return;
    }

    assert.equal(toReview.incident.status, 'AWAITING_HUMAN_REVIEW');
    assert.equal(toReview.auditEntry.fromStatus, 'OPEN');
    assert.equal(toReview.auditEntry.toStatus, 'AWAITING_HUMAN_REVIEW');
    assert.equal(toReview.auditEntry.primaryCompanion, 'LHM');
    assert.equal(toReview.auditEntry.autoDispatchAllowed, false);

    const resolutionCheck = canTransitionMccIncidentStatus(
      toReview.incident,
      'RESOLVED',
    );
    assert.equal(resolutionCheck.allowed, true);
  });

  it('rejects human-review transitions when approval is not required', () => {
    const incidentWithoutApproval = makeIncident({
      incidentId: 'inc-mcc-no-approval',
      title: 'Routine queue backlog',
      targetScope: 'apc-mcc/queue',
      category: 'QUEUE_BACKLOG',
      severity: 'LOW',
      status: 'OPEN',
      requiresHumanApproval: false,
    });

    const check = canTransitionMccIncidentStatus(
      incidentWithoutApproval,
      'AWAITING_HUMAN_REVIEW',
    );

    assert.equal(check.allowed, false);
    assert.match(check.reason, /requiresHumanApproval is false/);
  });

  it('does not transition incidents or create audit entries for denied changes', () => {
    const incidentInReview = makeIncident({
      incidentId: 'inc-mcc-already-in-review',
      title: 'Incident already awaiting review',
      targetScope: 'apc-mcc/leadership-pilot',
      category: 'GUARDRAIL_BOUNDARY',
      severity: 'HIGH',
      status: 'AWAITING_HUMAN_REVIEW',
    });

    const result = transitionMccIncidentStatus(
      incidentInReview,
      'AWAITING_HUMAN_REVIEW',
      {
        entryId: 'audit-denied',
        actorKind: 'SYSTEM_GUARD',
        actorId: 'system-guard',
        occurredAt: '2026-12-05T08:35:00.000Z',
        note: 'No-op transition should be denied.',
      },
    );

    assert.equal(result.ok, false);
    if (result.ok) {
      return;
    }
    assert.equal(result.check.reason, 'Incident is already in AWAITING_HUMAN_REVIEW status.');
  });

  it('enforces transition rules for boundary incidents, approval requirements, and resolved reopening', () => {
    const openBoundary = makeIncident({
      incidentId: 'inc-guard-401',
      title: 'Boundary incident in OPEN state',
      targetScope: 'apc-mcc/guardrails',
      category: 'GUARDRAIL_BOUNDARY',
      severity: 'HIGH',
      status: 'OPEN',
      requiresHumanApproval: true,
    });

    assert.equal(
      canTransitionMccIncidentStatus(openBoundary, 'OPEN').allowed,
      false,
    );
    const directResolveCheck = canTransitionMccIncidentStatus(
      openBoundary,
      'RESOLVED',
    );
    assert.equal(directResolveCheck.allowed, false);
    assert.match(directResolveCheck.reason, /AWAITING_HUMAN_REVIEW/);
    assert.equal(
      canTransitionMccIncidentStatus(
        openBoundary,
        'AWAITING_HUMAN_REVIEW',
      ).allowed,
      true,
    );

    const noApprovalNeeded = makeIncident({
      incidentId: 'inc-guard-402',
      title: 'Queue item without human approval flag',
      targetScope: 'apc-mcc/queue',
      category: 'QUEUE_BACKLOG',
      severity: 'LOW',
      status: 'OPEN',
      requiresHumanApproval: false,
    });
    assert.equal(
      canTransitionMccIncidentStatus(
        noApprovalNeeded,
        'AWAITING_HUMAN_REVIEW',
      ).allowed,
      false,
    );
    assert.equal(
      canTransitionMccIncidentStatus(noApprovalNeeded, 'RESOLVED').allowed,
      true,
    );

    const resolvedIncident = makeIncident({
      incidentId: 'inc-guard-403',
      title: 'Already resolved incident',
      targetScope: 'apc-mcc/hermes-queue',
      category: 'CONNECTOR_DEGRADED',
      severity: 'MEDIUM',
      status: 'RESOLVED',
      requiresHumanApproval: true,
    });
    assert.equal(
      canTransitionMccIncidentStatus(resolvedIncident, 'TRIAGED').allowed,
      false,
    );
    assert.equal(
      canTransitionMccIncidentStatus(resolvedIncident, 'OPEN').allowed,
      true,
    );
  });

  it('creates an audit entry for allowed transitions without mutating the source incident', () => {
    const sourceIncident: MccOperationalIncident = Object.freeze(
      makeIncident({
        incidentId: 'inc-trans-501',
        title: 'Hermes scope incident for review',
        targetScope: 'apc-mcc/hermes-queue',
        category: 'CONNECTOR_DEGRADED',
        severity: 'HIGH',
        status: 'OPEN',
        requiresHumanApproval: true,
        isSimulatedContext: true,
      }),
    );

    const result = transitionMccIncidentStatus(
      sourceIncident,
      'AWAITING_HUMAN_REVIEW',
      {
        entryId: 'aud-501-a',
        actorKind: 'OPERATOR',
        actorId: 'ap-lead',
        occurredAt: '2026-12-05T09:00:00.000Z',
        note: 'Escalated to human reviewer for approval check.',
      },
    );

    assert.equal(result.ok, true);
    if (!result.ok) {
      return;
    }

    assert.equal(sourceIncident.status, 'OPEN');
    assert.equal(result.incident.status, 'AWAITING_HUMAN_REVIEW');
    assert.notStrictEqual(result.incident, sourceIncident);
    assert.deepEqual(result.auditEntry, {
      entryId: 'aud-501-a',
      incidentId: 'inc-trans-501',
      actorKind: 'OPERATOR',
      actorId: 'ap-lead',
      action: 'STATUS_OPEN_TO_AWAITING_HUMAN_REVIEW',
      fromStatus: 'OPEN',
      toStatus: 'AWAITING_HUMAN_REVIEW',
      primaryCompanion: 'HERMES',
      targetScope: 'apc-mcc/hermes-queue',
      requiresHumanApproval: true,
      isSimulatedContext: true,
      autoDispatchAllowed: false,
      occurredAt: '2026-12-05T09:00:00.000Z',
      note: 'Escalated to human reviewer for approval check.',
    });

    const sameStatusIncident: MccOperationalIncident = {
      ...sourceIncident,
      status: 'AWAITING_HUMAN_REVIEW',
    };
    const deniedNoOp = transitionMccIncidentStatus(
      sameStatusIncident,
      'AWAITING_HUMAN_REVIEW',
      {
        entryId: 'aud-501-b',
        actorKind: 'SYSTEM_GUARD',
        actorId: 'mcc-guard',
        occurredAt: '2026-12-05T09:05:00.000Z',
        note: 'Attempted duplicate status transition.',
      },
    );
    assert.equal(deniedNoOp.ok, false);
  });

  it('builds standalone audit entries with routing details and no dispatch authority', () => {
    const incident: MccOperationalIncident = Object.freeze(
      makeIncident({
        incidentId: 'inc-aud-601',
        title: 'Registry sync inspection',
        targetScope: 'apc-mcc/knowledge-registry',
        category: 'KNOWLEDGE_SYNC',
        severity: 'MEDIUM',
        status: 'TRIAGED',
        requiresHumanApproval: true,
        isSimulatedContext: false,
      }),
    );

    const entry = buildMccIncidentAuditEntry({
      entryId: 'aud-601-1',
      incident,
      fromStatus: 'OPEN',
      toStatus: 'TRIAGED',
      actorKind: 'COMPANION_ROUTER',
      actorId: 'router-v1',
      action: 'TRIAGE_ASSIGNED',
      occurredAt: '2026-12-05T10:00:00.000Z',
      note: 'Assigned to Mission Intelligence for registry review.',
    });

    assert.equal(incident.status, 'TRIAGED');
    assert.equal(entry.primaryCompanion, 'MISSION_INTELLIGENCE');
    assert.equal(entry.autoDispatchAllowed, false);
    assert.equal(entry.fromStatus, 'OPEN');
    assert.equal(entry.toStatus, 'TRIAGED');
  });
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildCompanionQueueBreakdown } from '../lib/ai/lhm/companion-queue-breakdown.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns zero counts and marks empty queues safe for every companion', () => {
  assert.deepEqual(buildCompanionQueueBreakdown([]), [
    {
      companion: 'LHM',
      totalCount: 0,
      pendingCount: 0,
      safeCount: 0,
      unsafeCount: 0,
      allSafeDrafts: true,
    },
    {
      companion: 'HERMES',
      totalCount: 0,
      pendingCount: 0,
      safeCount: 0,
      unsafeCount: 0,
      allSafeDrafts: true,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
      totalCount: 0,
      pendingCount: 0,
      safeCount: 0,
      unsafeCount: 0,
      allSafeDrafts: true,
    },
  ]);
});

test('breaks down total, pending, safe, and unsafe packets per companion', () => {
  const packets: readonly HumanApprovalPacket[] = [
    createDraftApprovalPacket({
      packetId: 'pkt-lhm-401',
      companion: 'LHM',
      proposedAction: 'Draft leadership pilot review',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-lhm-402',
        companion: 'LHM',
        proposedAction: 'Completed leadership review',
        targetScope: 'apc-mcc/leadership-pilot',
      }),
      status: 'ARCHIVED' as unknown as 'PENDING_HUMAN_REVIEW',
    },
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-hermes-403',
        companion: 'HERMES',
        proposedAction: 'Simulated dispatch check',
        targetScope: 'apc-mcc/hermes-queue',
      }),
      autoExecuted: true as unknown as false,
      connectionStatus: 'CONNECTED' as unknown as 'NOT_CONNECTED',
    },
    createDraftApprovalPacket({
      packetId: 'pkt-mi-404',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Audit knowledge sources',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
  ];

  assert.deepEqual(buildCompanionQueueBreakdown(packets), [
    {
      companion: 'LHM',
      totalCount: 2,
      pendingCount: 1,
      safeCount: 1,
      unsafeCount: 1,
      allSafeDrafts: false,
    },
    {
      companion: 'HERMES',
      totalCount: 1,
      pendingCount: 1,
      safeCount: 0,
      unsafeCount: 1,
      allSafeDrafts: false,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
      totalCount: 1,
      pendingCount: 1,
      safeCount: 1,
      unsafeCount: 0,
      allSafeDrafts: true,
    },
  ]);
});

test('inspects each packet independently when IDs are duplicated', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate',
    companion: 'LHM',
    proposedAction: 'Safe draft',
    targetScope: 'leadership',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true as unknown as false,
  };

  const breakdown = buildCompanionQueueBreakdown([safePacket, unsafePacket]);

  assert.equal(breakdown[0]?.safeCount, 1);
  assert.equal(breakdown[0]?.unsafeCount, 1);
});

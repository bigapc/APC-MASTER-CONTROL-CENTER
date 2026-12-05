import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueAutoExecSummary } from '../lib/ai/lhm/queue-auto-exec-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary with allHumanGated true', () => {
  assert.deepEqual(buildQueueAutoExecSummary([]), {
    rows: [],
    totalStates: 0,
    totalPackets: 0,
    allHumanGated: true,
  });
});

test('groups auto-execution states with human-gated packets first', () => {
  const safeHumanGated = createDraftApprovalPacket({
    packetId: 'pkt-autoexec-1901',
    companion: 'LHM',
    proposedAction: 'Safe leadership review',
    targetScope: 'leadership',
  });
  const unsafeHumanGated: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-autoexec-1902',
      companion: 'HERMES',
      proposedAction: 'Connected dispatch review',
      targetScope: 'dispatch',
    }),
    connectionStatus: 'CONNECTED',
  };
  const autoExecutedPacket: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-autoexec-1903',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Auto-executed registry action',
      targetScope: 'registry',
    }),
    autoExecuted: true,
  };
  const archivedHumanGated: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-autoexec-1904',
      companion: 'LHM',
      proposedAction: 'Archived leadership review',
      targetScope: 'leadership',
    }),
    status: 'ARCHIVED',
  };
  const packets: readonly HumanApprovalPacket[] = [
    autoExecutedPacket,
    archivedHumanGated,
    unsafeHumanGated,
    safeHumanGated,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueAutoExecSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.deepEqual(summary, {
    rows: [
      {
        autoExecuted: false,
        totalCount: 3,
        safeDraftCount: 1,
        unsafeCount: 2,
        pendingReviewCount: 2,
      },
      {
        autoExecuted: true,
        totalCount: 1,
        safeDraftCount: 0,
        unsafeCount: 1,
        pendingReviewCount: 1,
      },
    ],
    totalStates: 2,
    totalPackets: 4,
    allHumanGated: false,
  });
});

test('reports allHumanGated true when all packets remain human-gated', () => {
  const safeGatedLhm = createDraftApprovalPacket({
    packetId: 'pkt-auto-1901',
    companion: 'LHM',
    proposedAction: 'Leadership pilot draft review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafeGatedArchivedHermes: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-auto-1902',
      companion: 'HERMES',
      proposedAction: 'Archived dispatch boundary item',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    status: 'ARCHIVED',
  };

  const summary = buildQueueAutoExecSummary([
    safeGatedLhm,
    unsafeGatedArchivedHermes,
  ]);

  assert.equal(summary.totalStates, 1);
  assert.equal(summary.totalPackets, 2);
  assert.equal(summary.allHumanGated, true);
  assert.deepEqual(summary.rows, [
    {
      autoExecuted: false,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-autoexec',
    companion: 'LHM',
    proposedAction: 'Safe review',
    targetScope: 'leadership',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true,
  };

  const summary = buildQueueAutoExecSummary([safePacket, unsafePacket]);

  assert.deepEqual(summary.rows, [
    {
      autoExecuted: false,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      autoExecuted: true,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

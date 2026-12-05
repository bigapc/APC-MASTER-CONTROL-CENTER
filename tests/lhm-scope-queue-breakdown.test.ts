import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildScopeQueueBreakdown } from '../lib/ai/lhm/scope-queue-breakdown.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('sorts target scopes and computes pending, safe, and unsafe counts', () => {
  const packets: readonly HumanApprovalPacket[] = [
    createDraftApprovalPacket({
      packetId: 'pkt-scope-501',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Audit knowledge registry entries',
      targetScope: 'apc-mcc/z-registry',
    }),
    createDraftApprovalPacket({
      packetId: 'pkt-scope-502',
      companion: 'LHM',
      proposedAction: 'Draft leadership pilot review',
      targetScope: 'apc-mcc/a-pilot',
    }),
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-scope-503',
        companion: 'LHM',
        proposedAction: 'Archived pilot item',
        targetScope: 'apc-mcc/a-pilot',
      }),
      status: 'ARCHIVED' as unknown as 'PENDING_HUMAN_REVIEW',
    },
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-scope-504',
        companion: 'HERMES',
        proposedAction: 'Simulated dispatch check',
        targetScope: 'apc-mcc/m-dispatch',
      }),
      autoExecuted: true as unknown as false,
      connectionStatus: 'CONNECTED' as unknown as 'NOT_CONNECTED',
    },
  ];

  assert.deepEqual(buildScopeQueueBreakdown(packets), [
    {
      targetScope: 'apc-mcc/a-pilot',
      totalCount: 2,
      pendingCount: 1,
      safeCount: 1,
      unsafeCount: 1,
      allSafeDrafts: false,
    },
    {
      targetScope: 'apc-mcc/m-dispatch',
      totalCount: 1,
      pendingCount: 1,
      safeCount: 0,
      unsafeCount: 1,
      allSafeDrafts: false,
    },
    {
      targetScope: 'apc-mcc/z-registry',
      totalCount: 1,
      pendingCount: 1,
      safeCount: 1,
      unsafeCount: 0,
      allSafeDrafts: true,
    },
  ]);
});

test('returns no scope summaries for an empty queue', () => {
  assert.deepEqual(buildScopeQueueBreakdown([]), []);
});

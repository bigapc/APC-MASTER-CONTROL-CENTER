import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import {
  partitionPacketsByDraftSafety,
  selectSafeDraftPackets,
  selectUnsafePackets,
} from '../lib/ai/lhm/approval-packet-partition.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('partitions packets by draft safety and exposes selectors', () => {
  const safeLhmPacket = createDraftApprovalPacket({
    packetId: 'pkt-filter-801',
    companion: 'LHM',
    proposedAction: 'Safe leadership review summary',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const safeHermesPacket = createDraftApprovalPacket({
    packetId: 'pkt-filter-802',
    companion: 'HERMES',
    proposedAction: 'Safe simulated dispatch preview',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeAutoExecPacket: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-filter-803',
      companion: 'HERMES',
      proposedAction: 'Unsafe auto-executed packet',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    autoExecuted: true as unknown as false,
  };
  const unsafeNonDemoPacket: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-filter-804',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Unsafe non-demo packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    isSimulatedDemo: false as unknown as true,
  };
  const packets: readonly HumanApprovalPacket[] = [
    safeLhmPacket,
    unsafeAutoExecPacket,
    safeHermesPacket,
    unsafeNonDemoPacket,
  ];
  const snapshotIds = packets.map((packet) => packet.packetId);

  const partition = partitionPacketsByDraftSafety(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    snapshotIds,
  );
  assert.deepEqual(partition.safeDraftPackets, [safeLhmPacket, safeHermesPacket]);
  assert.deepEqual(partition.unsafePackets, [unsafeAutoExecPacket, unsafeNonDemoPacket]);
  assert.deepEqual(selectSafeDraftPackets(packets), [safeLhmPacket, safeHermesPacket]);
  assert.deepEqual(selectUnsafePackets(packets), [unsafeAutoExecPacket, unsafeNonDemoPacket]);
});

test('returns empty collections for an empty packet list', () => {
  const partition = partitionPacketsByDraftSafety([]);

  assert.deepEqual(partition.safeDraftPackets, []);
  assert.deepEqual(partition.unsafePackets, []);
  assert.deepEqual(selectSafeDraftPackets([]), []);
  assert.deepEqual(selectUnsafePackets([]), []);
});

test('partitions duplicate packet IDs independently', () => {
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

  const partition = partitionPacketsByDraftSafety([safePacket, unsafePacket]);

  assert.deepEqual(partition.safeDraftPackets, [safePacket]);
  assert.deepEqual(partition.unsafePackets, [unsafePacket]);
});

import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export interface PartitionedApprovalPackets {
  readonly safeDraftPackets: readonly HumanApprovalPacket[];
  readonly unsafePackets: readonly HumanApprovalPacket[];
}

export function partitionPacketsByDraftSafety(
  packets: readonly HumanApprovalPacket[],
): PartitionedApprovalPackets {
  const safeDraftPackets: HumanApprovalPacket[] = [];
  const unsafePackets: HumanApprovalPacket[] = [];

  for (const packet of packets) {
    const inspection = inspectApprovalPacket([packet], packet.packetId);
    if (inspection.isSafeDraftPacket) {
      safeDraftPackets.push(packet);
    } else {
      unsafePackets.push(packet);
    }
  }

  return {
    safeDraftPackets,
    unsafePackets,
  };
}

export function selectSafeDraftPackets(
  packets: readonly HumanApprovalPacket[],
): readonly HumanApprovalPacket[] {
  return partitionPacketsByDraftSafety(packets).safeDraftPackets;
}

export function selectUnsafePackets(
  packets: readonly HumanApprovalPacket[],
): readonly HumanApprovalPacket[] {
  return partitionPacketsByDraftSafety(packets).unsafePackets;
}

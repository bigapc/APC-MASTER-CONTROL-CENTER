import type {
  CompanionId,
  HumanApprovalPacket,
} from './approval-gate.ts';

export interface ApprovalQueueFilterCriteria {
  readonly companion?: CompanionId;
  readonly targetScope?: string;
  readonly searchText?: string;
}

export function filterPendingApprovalPackets(
  packets: readonly HumanApprovalPacket[],
  criteria: ApprovalQueueFilterCriteria = {},
): readonly HumanApprovalPacket[] {
  const normalizedScope = criteria.targetScope?.trim().toLowerCase();
  const normalizedQuery = criteria.searchText?.trim().toLowerCase();

  return packets.filter((packet) => {
    if (packet.status !== 'PENDING_HUMAN_REVIEW') {
      return false;
    }

    if (criteria.companion && packet.companion !== criteria.companion) {
      return false;
    }

    if (
      normalizedScope &&
      !packet.targetScope.toLowerCase().includes(normalizedScope)
    ) {
      return false;
    }

    if (normalizedQuery) {
      const haystack =
        `${packet.packetId} ${packet.proposedAction} ${packet.targetScope}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });
}

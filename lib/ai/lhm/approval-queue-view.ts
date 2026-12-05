import type { HumanApprovalPacket } from './approval-gate.ts';

export type ApprovalSortField = 'packetId' | 'companion' | 'targetScope';

export function buildApprovalQueueSlice(
  packets: readonly HumanApprovalPacket[],
  options: {
    readonly sortBy?: ApprovalSortField;
    readonly limit?: number;
  } = {},
): readonly HumanApprovalPacket[] {
  const sortBy = options.sortBy ?? 'packetId';
  const sorted = [...packets].sort((a, b) =>
    a[sortBy].localeCompare(b[sortBy], undefined, { sensitivity: 'base' }),
  );

  if (typeof options.limit === 'number') {
    const safeLimit = Math.max(0, Math.floor(options.limit));
    return sorted.slice(0, safeLimit);
  }

  return sorted;
}

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createDraftApprovalPacket,
  type HumanApprovalPacket,
} from "../lib/ai/lhm/approval-gate.ts";
import { buildQueueCompanionScopeAutoExecGuardSummary } from "../lib/ai/lhm/queue-companion-scope-auto-exec-guard-summary.ts";

describe("lib/ai/lhm/queue-companion-scope-auto-exec-guard-summary companion, targetScope and isAutoExecGuardActive rollup", () => {
  it("returns empty rows and zero totals for an empty queue", () => {
    const summary = buildQueueCompanionScopeAutoExecGuardSummary([]);

    assert.deepEqual(summary, {
      rows: [],
      totalTriples: 0,
      totalPackets: 0,
    });
  });

  it("aggregates safe/unsafe/pending counts per companion, targetScope and isAutoExecGuardActive", () => {
    const safeGuardedHermes = createDraftApprovalPacket({
      packetId: "pkt-csaeg-4201",
      companion: "HERMES",
      proposedAction: "Non-auto-executed draft dispatch packet",
      targetScope: "apc-mcc/hermes-queue",
    });

    const unsafeGuardedArchivedLhm: HumanApprovalPacket = {
      ...createDraftApprovalPacket({
        packetId: "pkt-csaeg-4202",
        companion: "LHM",
        proposedAction: "Archived guarded boundary item",
        targetScope: "apc-mcc/leadership-pilot",
      }),
      status: "ARCHIVED" as HumanApprovalPacket["status"],
    };

    const safeGuardedPendingLhm = createDraftApprovalPacket({
      packetId: "pkt-csaeg-4203",
      companion: "LHM",
      proposedAction: "Second guarded pending packet",
      targetScope: "apc-mcc/leadership-pilot",
    });

    const summary = buildQueueCompanionScopeAutoExecGuardSummary([
      safeGuardedHermes,
      unsafeGuardedArchivedLhm,
      safeGuardedPendingLhm,
    ]);

    assert.equal(summary.totalTriples, 2);
    assert.equal(summary.totalPackets, 3);
    assert.deepEqual(summary.rows, [
      {
        companion: "HERMES",
        targetScope: "apc-mcc/hermes-queue",
        isAutoExecGuardActive: true,
        totalCount: 1,
        safeDraftCount: 1,
        unsafeCount: 0,
        pendingReviewCount: 1,
      },
      {
        companion: "LHM",
        targetScope: "apc-mcc/leadership-pilot",
        isAutoExecGuardActive: true,
        totalCount: 2,
        safeDraftCount: 1,
        unsafeCount: 1,
        pendingReviewCount: 1,
      },
    ]);
  });

  it("sorts deterministically by companion, targetScope then isAutoExecGuardActive descending and preserves input immutability", () => {
    const unsafeAutoExecMissionIntel: HumanApprovalPacket = {
      ...createDraftApprovalPacket({
        packetId: "pkt-csaeg-4204",
        companion: "MISSION_INTELLIGENCE",
        proposedAction: "Auto-executed boundary violation packet",
        targetScope: "apc-mcc/knowledge-registry",
      }),
      autoExecuted: true as unknown as false,
    };

    const safeGuardedMissionIntel = createDraftApprovalPacket({
      packetId: "pkt-csaeg-4205",
      companion: "MISSION_INTELLIGENCE",
      proposedAction: "Guarded registry inspection",
      targetScope: "apc-mcc/knowledge-registry",
    });

    const packets: readonly HumanApprovalPacket[] = [
      unsafeAutoExecMissionIntel,
      safeGuardedMissionIntel,
    ];
    const originalIds = packets.map((packet) => packet.packetId);

    const summary = buildQueueCompanionScopeAutoExecGuardSummary(packets);

    assert.deepEqual(
      packets.map((packet) => packet.packetId),
      originalIds,
    );
    assert.equal(summary.totalTriples, 2);
    assert.equal(summary.totalPackets, 2);
    assert.deepEqual(summary.rows, [
      {
        companion: "MISSION_INTELLIGENCE",
        targetScope: "apc-mcc/knowledge-registry",
        isAutoExecGuardActive: true,
        totalCount: 1,
        safeDraftCount: 1,
        unsafeCount: 0,
        pendingReviewCount: 1,
      },
      {
        companion: "MISSION_INTELLIGENCE",
        targetScope: "apc-mcc/knowledge-registry",
        isAutoExecGuardActive: false,
        totalCount: 1,
        safeDraftCount: 0,
        unsafeCount: 1,
        pendingReviewCount: 1,
      },
    ]);
  });

  it("inspects duplicate packet IDs independently", () => {
    const safePacket = createDraftApprovalPacket({
      packetId: "pkt-duplicate-companion-scope-auto-exec-guard",
      companion: "LHM",
      proposedAction: "Manual leadership review",
      targetScope: "apc-mcc/leadership-pilot",
    });
    const autoExecutedPacket: HumanApprovalPacket = {
      ...safePacket,
      autoExecuted: true,
    };

    const summary = buildQueueCompanionScopeAutoExecGuardSummary([
      safePacket,
      autoExecutedPacket,
    ]);

    assert.deepEqual(
      summary.rows.map((row) => [
        row.isAutoExecGuardActive,
        row.totalCount,
        row.safeDraftCount,
        row.unsafeCount,
      ]),
      [
        [true, 1, 1, 0],
        [false, 1, 0, 1],
      ],
    );
  });
});

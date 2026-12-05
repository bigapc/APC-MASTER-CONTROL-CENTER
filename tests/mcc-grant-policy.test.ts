import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  evaluateMccIndividualGrant,
  listApprovedMccGrantsForSubject,
  type MccGrantEvaluationRequest,
  type MccIndividualGrant,
} from "../lib/ai/mcc/grant-policy.ts";

describe("lib/ai/mcc/grant-policy individual grant enforcement", () => {
  it("denies super_admin automatic APC_WIDE access when no grants exist", () => {
    const request: MccGrantEvaluationRequest = {
      subjectId: "subj-super-01",
      role: "super_admin",
      requestedScope: "APC_WIDE",
      grants: [],
      evaluatedAtIso: "2026-12-05T14:00:00.000Z",
    };

    const decision = evaluateMccIndividualGrant(request);

    assert.equal(decision.allowed, false);
    assert.equal(decision.superAdminBypassDenied, true);
    assert.equal(decision.matchedGrantId, undefined);
    assert.match(
      decision.reason,
      /does not confer automatic APC_WIDE access/i
    );
  });

  it("denies super_admin APC_WIDE access when grants are PENDING, REVOKED, EXPIRED, or belong to another subject", () => {
    const grants: readonly MccIndividualGrant[] = Object.freeze([
      {
        grantId: "g-pending-01",
        subjectId: "subj-super-02",
        scope: "APC_WIDE",
        status: "PENDING",
        approvedByActorId: "gov-approver-1",
        approvedAtIso: "2026-12-01T10:00:00.000Z",
      },
      {
        grantId: "g-revoked-01",
        subjectId: "subj-super-02",
        scope: "APC_WIDE",
        status: "REVOKED",
        approvedByActorId: "gov-approver-1",
        approvedAtIso: "2026-12-01T10:00:00.000Z",
      },
      {
        grantId: "g-expired-01",
        subjectId: "subj-super-02",
        scope: "APC_WIDE",
        status: "APPROVED",
        approvedByActorId: "gov-approver-1",
        approvedAtIso: "2026-11-01T10:00:00.000Z",
        expiresAtIso: "2026-12-01T00:00:00.000Z",
      },
      {
        grantId: "g-other-subject-01",
        subjectId: "subj-someone-else",
        scope: "APC_WIDE",
        status: "APPROVED",
        approvedByActorId: "gov-approver-1",
        approvedAtIso: "2026-12-01T10:00:00.000Z",
      },
    ]);

    const snapshotGrantIds = grants.map((g) => g.grantId);

    const decision = evaluateMccIndividualGrant({
      subjectId: "subj-super-02",
      role: "super_admin",
      requestedScope: "APC_WIDE",
      grants,
      evaluatedAtIso: "2026-12-05T14:00:00.000Z",
    });

    assert.deepEqual(
      grants.map((g) => g.grantId),
      snapshotGrantIds
    );
    assert.equal(decision.allowed, false);
    assert.equal(decision.superAdminBypassDenied, true);
    assert.equal(decision.matchedGrantId, undefined);
    assert.deepEqual(
      listApprovedMccGrantsForSubject(
        "subj-super-02",
        grants,
        "2026-12-05T14:00:00.000Z"
      ),
      []
    );
  });

  it("permits super_admin APC_WIDE access only when an individually approved non-expired grant matches", () => {
    const grants: readonly MccIndividualGrant[] = Object.freeze([
      {
        grantId: "g-approved-apc-01",
        subjectId: "subj-super-03",
        scope: "APC_WIDE",
        status: "APPROVED",
        approvedByActorId: "policy-board-01",
        approvedAtIso: "2026-12-04T09:00:00.000Z",
        expiresAtIso: "2026-12-31T23:59:59.000Z",
      },
    ]);

    const decision = evaluateMccIndividualGrant({
      subjectId: "subj-super-03",
      role: "super_admin",
      requestedScope: "APC_WIDE",
      grants,
      evaluatedAtIso: "2026-12-05T14:00:00.000Z",
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.superAdminBypassDenied, false);
    assert.equal(decision.matchedGrantId, "g-approved-apc-01");
  });

  it("enforces targetUnitOrDomain matching and returns sorted approved grants without mutating input", () => {
    const grants: readonly MccIndividualGrant[] = Object.freeze([
      {
        grantId: "g-unit-b",
        subjectId: "subj-op-01",
        scope: "DISPATCH_OPERATIONS",
        targetUnitOrDomain: "CSC_2_0",
        status: "APPROVED",
        approvedByActorId: "lead-01",
        approvedAtIso: "2026-12-02T08:00:00.000Z",
      },
      {
        grantId: "g-unit-a",
        subjectId: "subj-op-01",
        scope: "DISPATCH_OPERATIONS",
        targetUnitOrDomain: "SAFECONNECT",
        status: "APPROVED",
        approvedByActorId: "lead-01",
        approvedAtIso: "2026-12-02T08:00:00.000Z",
      },
    ]);

    const mismatched = evaluateMccIndividualGrant({
      subjectId: "subj-op-01",
      role: "operator",
      requestedScope: "DISPATCH_OPERATIONS",
      targetUnitOrDomain: "COMMUNITY_SAFE_CONNECT",
      grants,
    });
    assert.equal(mismatched.allowed, false);

    const matched = evaluateMccIndividualGrant({
      subjectId: "subj-op-01",
      role: "operator",
      requestedScope: "DISPATCH_OPERATIONS",
      targetUnitOrDomain: "safeconnect",
      grants,
    });
    assert.equal(matched.allowed, true);
    assert.equal(matched.matchedGrantId, "g-unit-a");

    const approvedList = listApprovedMccGrantsForSubject("subj-op-01", grants);
    assert.deepEqual(
      approvedList.map((g) => g.grantId),
      ["g-unit-a", "g-unit-b"]
    );
  });

  it("rejects malformed or future approval timestamps and invalid expiry values", () => {
    const grant: MccIndividualGrant = {
      grantId: "g-invalid-time",
      subjectId: "subj-super-04",
      scope: "APC_WIDE",
      status: "APPROVED",
      approvedByActorId: "policy-board-01",
      approvedAtIso: "not-a-timestamp",
    };
    const baseRequest: MccGrantEvaluationRequest = {
      subjectId: grant.subjectId,
      role: "super_admin",
      requestedScope: "APC_WIDE",
      grants: [grant],
      evaluatedAtIso: "2026-12-05T14:00:00.000Z",
    };

    assert.equal(evaluateMccIndividualGrant(baseRequest).allowed, false);
    assert.equal(
      evaluateMccIndividualGrant({
        ...baseRequest,
        grants: [{ ...grant, approvedAtIso: "2026-12-06T14:00:00.000Z" }],
      }).allowed,
      false
    );
    assert.equal(
      evaluateMccIndividualGrant({
        ...baseRequest,
        grants: [
          {
            ...grant,
            approvedAtIso: "2026-12-04T14:00:00.000Z",
            expiresAtIso: "not-a-timestamp",
          },
        ],
      }).allowed,
      false
    );
  });
});

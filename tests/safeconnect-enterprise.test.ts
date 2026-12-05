import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildSafeConnectEnterpriseOverview,
  getSafeConnectEnterpriseWorkspace,
  SAFECONNECT_ACADEMY_MANUALS,
  SAFECONNECT_ENTERPRISE_UNITS,
} from "../lib/safeconnectEnterprise.ts";

describe("SafeConnect Enterprise operational dashboard", () => {
  it("defines exactly five separately identified operating units", () => {
    assert.deepEqual(
      SAFECONNECT_ENTERPRISE_UNITS.map((unit) => unit.unitId),
      [
        "SAFECONNECT",
        "COMMUNITY_SAFE_CONNECT",
        "CSC_2_0",
        "SAFECONNECT_JOBS",
        "SAFECONNECT_ACADEMY",
      ]
    );
  });

  it("does not merge CommunitySafeConnect or CSC-2.0 boundaries", () => {
    const community = getSafeConnectEnterpriseWorkspace("community-safe-connect");
    const csc = getSafeConnectEnterpriseWorkspace("csc-2-0");
    assert.equal(community?.unitId, "COMMUNITY_SAFE_CONNECT");
    assert.equal(csc?.unitId, "CSC_2_0");
    assert.notEqual(community?.auditReference, csc?.auditReference);
  });

  it("provides navigation workspaces for all five units", () => {
    assert.deepEqual(
      SAFECONNECT_ENTERPRISE_UNITS.map((unit) => unit.routeSegment),
      [
        "safeconnect",
        "community-safe-connect",
        "csc-2-0",
        "safeconnect-jobs",
        "safeconnect-academy",
      ]
    );
  });

  it("does not report unverified enterprise live totals or alerts", () => {
    assert.deepEqual(buildSafeConnectEnterpriseOverview(), {
      familyUnitCount: 5,
      systemHealth: "NO_VERIFIED_SOURCE",
      pendingApprovals: 0,
      authorizedActivityCount: 0,
      unitAlertCount: 0,
      unitAlertStatus: "NO_LIVE_ALERT_SOURCE",
    });
  });

  it("keeps hiring and applicant operations blocked", () => {
    const jobs = getSafeConnectEnterpriseWorkspace("safeconnect-jobs");
    assert.equal(jobs?.developmentStatus, "PLANNED");
    assert.equal(jobs?.integrationStatus, "NOT_CONNECTED");
    assert.ok(jobs?.blockers.some((item) => item.includes("Applicant privacy")));
  });

  it("preserves Policy and Legal Compliance as the ninth planned academy manual", () => {
    assert.equal(SAFECONNECT_ACADEMY_MANUALS.length, 9);
    assert.equal(
      SAFECONNECT_ACADEMY_MANUALS[8],
      "Policy & Legal Compliance Manual"
    );
  });

  it("requires independent audit references for every unit", () => {
    assert.equal(new Set(SAFECONNECT_ENTERPRISE_UNITS.map((unit) => unit.auditReference)).size, 5);
  });
});

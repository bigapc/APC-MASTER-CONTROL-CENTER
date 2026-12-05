import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  APC_OFFICIAL_CATEGORIES,
  APC_OFFICIAL_UNITS,
  buildOfficialRegistryOverview,
  getOfficialCategory,
  getOfficialUnitsByCategory,
  validateControlledUnitRegistration,
  type OfficialUnitRegistrationProposal,
} from "../lib/apcOfficialRegistry.ts";

describe("APC official six-category unit registry", () => {
  it("defines exactly six official top-level categories", () => {
    assert.deepEqual(
      APC_OFFICIAL_CATEGORIES.map((category) => category.id),
      [
        "safeconnect-enterprise",
        "apc-media-entertainment-creative",
        "apc-printing-apparel",
        "ecochain-gamify",
        "apc-financial-payment-concepts",
        "apc-intelligence-technology",
      ]
    );
  });

  it("preserves distinct SafeConnect family unit IDs and boundaries", () => {
    const safeConnectUnits = getOfficialUnitsByCategory("safeconnect-enterprise");
    assert.deepEqual(
      safeConnectUnits.map((unit) => unit.id),
      [
        "SAFECONNECT",
        "COMMUNITY_SAFE_CONNECT",
        "CSC_2_0",
        "SAFECONNECT_JOBS",
        "SAFECONNECT_ACADEMY",
      ]
    );
  });

  it("keeps distinct categories and their unit directories isolated", () => {
    for (const category of APC_OFFICIAL_CATEGORIES) {
      const units = getOfficialUnitsByCategory(category.id);
      assert.ok(units.length > 0);
      assert.ok(units.every((unit) => unit.categoryId === category.id));
    }
  });

  it("requires all registry fields for every official unit", () => {
    for (const unit of APC_OFFICIAL_UNITS) {
      assert.ok(unit.id);
      assert.ok(unit.name);
      assert.ok(unit.description);
      assert.ok(unit.ownerAdministrator);
      assert.ok(unit.developmentStatus);
      assert.ok(unit.integrationStatus);
      assert.ok(unit.permissionClassification);
      assert.ok(unit.auditHistoryReference);
      assert.ok(getOfficialCategory(unit.categoryId));
    }
  });

  it("builds accurate APC-wide status counts", () => {
    const overview = buildOfficialRegistryOverview();
    assert.equal(overview.categoryCount, 6);
    assert.equal(overview.unitCount, APC_OFFICIAL_UNITS.length);
    assert.equal(
      overview.activeCount +
        overview.prototypeCount +
        overview.plannedCount +
        overview.demoCount +
        (APC_OFFICIAL_UNITS.filter((unit) => unit.developmentStatus === "NOT_CONNECTED").length),
      APC_OFFICIAL_UNITS.length
    );
  });

  it("clearly marks financial concepts as planned and not connected", () => {
    const units = getOfficialUnitsByCategory("apc-financial-payment-concepts");
    assert.ok(units.every((unit) => unit.developmentStatus === "PLANNED"));
    assert.ok(units.every((unit) => unit.integrationStatus === "NOT_CONNECTED"));
  });

  it("preserves human approval classifications for intelligence units", () => {
    const units = getOfficialUnitsByCategory("apc-intelligence-technology");
    for (const unit of units.filter((item) => item.id !== "apc-mcc")) {
      assert.equal(unit.permissionClassification, "HUMAN_APPROVAL_REQUIRED");
    }
  });

  it("allows only super admins to validate a new registry unit", () => {
    const proposal: OfficialUnitRegistrationProposal = {
      id: "controlled-new-unit",
      name: "Controlled New Unit",
      description: "Approved future unit.",
      categoryId: "safeconnect-enterprise",
      ownerAdministrator: "Pending authorized assignment",
      developmentStatus: "PLANNED",
      integrationStatus: "NOT_CONNECTED",
      permissionClassification: "UNIT_OPERATIONS",
      auditHistoryReference: "CONTROLLED-REGISTRATION-PENDING",
    };

    assert.deepEqual(
      validateControlledUnitRegistration(APC_OFFICIAL_UNITS, proposal, "dispatcher"),
      { ok: false, reason: "FORBIDDEN" }
    );

    const approved = validateControlledUnitRegistration(APC_OFFICIAL_UNITS, proposal, "super_admin");
    assert.equal(approved.ok, true);
  });

  it("rejects duplicate, invalid, or incomplete unit registration proposals", () => {
    const base: OfficialUnitRegistrationProposal = {
      id: "controlled-new-unit",
      name: "Controlled New Unit",
      description: "Approved future unit.",
      categoryId: "safeconnect-enterprise",
      ownerAdministrator: "Pending authorized assignment",
      developmentStatus: "PLANNED",
      integrationStatus: "NOT_CONNECTED",
      permissionClassification: "UNIT_OPERATIONS",
      auditHistoryReference: "CONTROLLED-REGISTRATION-PENDING",
    };

    assert.deepEqual(
      validateControlledUnitRegistration(APC_OFFICIAL_UNITS, { ...base, id: "SAFECONNECT" }, "super_admin"),
      { ok: false, reason: "DUPLICATE_ID" }
    );
    assert.deepEqual(
      validateControlledUnitRegistration(APC_OFFICIAL_UNITS, { ...base, name: "" }, "super_admin"),
      { ok: false, reason: "INVALID_PROPOSAL" }
    );
  });
});

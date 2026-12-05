import { getOfficialUnitsByCategory } from "./apcOfficialRegistry.ts";

export type SafeConnectEnterpriseUnitId =
  | "SAFECONNECT"
  | "COMMUNITY_SAFE_CONNECT"
  | "CSC_2_0"
  | "SAFECONNECT_JOBS"
  | "SAFECONNECT_ACADEMY";

export type SafeConnectEnterpriseWorkspaceStatus =
  | "PROTOTYPE"
  | "PLANNED"
  | "NOT_CONNECTED";

export interface SafeConnectEnterpriseUnitWorkspace {
  readonly unitId: SafeConnectEnterpriseUnitId;
  readonly routeSegment: "safeconnect" | "community-safe-connect" | "csc-2-0" | "safeconnect-jobs" | "safeconnect-academy";
  readonly name: string;
  readonly summary: string;
  readonly developmentStatus: SafeConnectEnterpriseWorkspaceStatus;
  readonly integrationStatus: "LOCAL_DEVELOPMENT" | "NOT_CONNECTED";
  readonly permissionScope: string;
  readonly auditReference: string;
  readonly capabilities: readonly string[];
  readonly blockers: readonly string[];
}

export const SAFECONNECT_ENTERPRISE_UNITS: readonly SafeConnectEnterpriseUnitWorkspace[] =
  getOfficialUnitsByCategory("safeconnect-enterprise").map((unit) => {
    if (unit.id === "SAFECONNECT") {
      return {
        unitId: "SAFECONNECT",
        routeSegment: "safeconnect",
        name: unit.name,
        summary: "Property exchange, courier operations, proof of service, dispatch control, and incident coordination.",
        developmentStatus: "PROTOTYPE",
        integrationStatus: "LOCAL_DEVELOPMENT",
        permissionScope: "UNIT_OPERATIONS",
        auditReference: unit.auditHistoryReference,
        capabilities: [
          "Dispatcher control center",
          "Courier and screening workflow",
          "Proof-of-service audit records",
          "Incident routing architecture",
          "Agency and authorized partner references",
        ],
        blockers: ["Live dispatch data source", "Courier identity source", "Approved partner directory", "Incident persistence"],
      };
    }
    if (unit.id === "COMMUNITY_SAFE_CONNECT") {
      return {
        unitId: "COMMUNITY_SAFE_CONNECT",
        routeSegment: "community-safe-connect",
        name: unit.name,
        summary: "Community safety coordination with organization-specific dashboards and authorized workflows.",
        developmentStatus: "PROTOTYPE",
        integrationStatus: "LOCAL_DEVELOPMENT",
        permissionScope: "UNIT_OPERATIONS",
        auditReference: unit.auditHistoryReference,
        capabilities: [
          "Participating organization directory",
          "Organization-specific dashboard boundary",
          "Authorized community safety workflows",
          "Separate incident review references",
        ],
        blockers: ["Organization directory approval", "Live community safety source", "Organization-specific permissions"],
      };
    }
    if (unit.id === "CSC_2_0") {
      return {
        unitId: "CSC_2_0",
        routeSegment: "csc-2-0",
        name: unit.name,
        summary: "SOS-style organizational safety concepts for colleges, businesses, churches, and apartments.",
        developmentStatus: "PROTOTYPE",
        integrationStatus: "LOCAL_DEVELOPMENT",
        permissionScope: "UNIT_OPERATIONS",
        auditReference: unit.auditHistoryReference,
        capabilities: [
          "Organization administration boundary",
          "College and education participation",
          "Business and church participation",
          "Apartment and residential participation",
          "Separate operational incident records",
        ],
        blockers: ["SOS service approval", "Organization source", "Operational incident persistence", "Participant grants"],
      };
    }
    if (unit.id === "SAFECONNECT_JOBS") {
      return {
        unitId: "SAFECONNECT_JOBS",
        routeSegment: "safeconnect-jobs",
        name: unit.name,
        summary: "Planned workforce opportunities, qualifications, applications, and partner references.",
        developmentStatus: "PLANNED",
        integrationStatus: "NOT_CONNECTED",
        permissionScope: "UNIT_OPERATIONS",
        auditReference: unit.auditHistoryReference,
        capabilities: [
          "Job listing architecture",
          "Career category structure",
          "Applicant tracking boundary",
          "Employer and partner directory",
          "Training and qualification references",
          "Workforce reporting framework",
        ],
        blockers: ["Approved hiring program", "Applicant privacy design", "Employment integration", "Background screening approval"],
      };
    }
    return {
      unitId: "SAFECONNECT_ACADEMY",
      routeSegment: "safeconnect-academy",
      name: unit.name,
      summary: "Planned training programs, manuals, procedures, compliance curriculum, and certifications.",
      developmentStatus: "PLANNED",
      integrationStatus: "NOT_CONNECTED",
      permissionScope: "ENTERPRISE_OVERSIGHT",
      auditReference: unit.auditHistoryReference,
      capabilities: [
        "Administrative training",
        "Courier manuals",
        "Employee and partner training",
        "Safety and operating procedures",
        "Policy and legal compliance curriculum",
        "Completion and certification records",
      ],
      blockers: ["Approved course content", "Instructor source", "Completion system", "Certificate authority"],
    };
  });

export const SAFECONNECT_ACADEMY_MANUALS: readonly string[] = [
  "SAFEConnect Operations Manual",
  "Courier Screening Manual",
  "Proof-of-Service Manual",
  "Incident Routing Manual",
  "Agency Partner Coordination Manual",
  "Community Safety Administration Manual",
  "CSC-2.0 Organization Administration Manual",
  "Workforce and Qualification Manual",
  "Policy & Legal Compliance Manual",
];

export function getSafeConnectEnterpriseWorkspace(
  routeSegment: string
): SafeConnectEnterpriseUnitWorkspace | undefined {
  return SAFECONNECT_ENTERPRISE_UNITS.find(
    (unit) => unit.routeSegment === routeSegment
  );
}

export interface SafeConnectEnterpriseOverview {
  readonly familyUnitCount: number;
  readonly systemHealth: "NO_VERIFIED_SOURCE";
  readonly pendingApprovals: 0;
  readonly authorizedActivityCount: 0;
  readonly unitAlertCount: 0;
  readonly unitAlertStatus: "NO_LIVE_ALERT_SOURCE";
}

export function buildSafeConnectEnterpriseOverview(): SafeConnectEnterpriseOverview {
  return {
    familyUnitCount: SAFECONNECT_ENTERPRISE_UNITS.length,
    systemHealth: "NO_VERIFIED_SOURCE",
    pendingApprovals: 0,
    authorizedActivityCount: 0,
    unitAlertCount: 0,
    unitAlertStatus: "NO_LIVE_ALERT_SOURCE",
  };
}

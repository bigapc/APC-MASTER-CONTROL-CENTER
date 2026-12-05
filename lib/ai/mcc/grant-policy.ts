export type MccAccountRole =
  | "super_admin"
  | "admin"
  | "operator"
  | "auditor"
  | "viewer";

export type MccAccessScope =
  | "APC_WIDE"
  | "INCIDENT_ROUTING"
  | "DISPATCH_OPERATIONS"
  | "SUSTAINABILITY_PROGRAM"
  | "AUDIT_READONLY";

export type MccGrantApprovalStatus =
  | "APPROVED"
  | "PENDING"
  | "REVOKED"
  | "EXPIRED";

export interface MccIndividualGrant {
  readonly grantId: string;
  readonly subjectId: string;
  readonly scope: MccAccessScope;
  readonly targetUnitOrDomain?: string;
  readonly status: MccGrantApprovalStatus;
  readonly approvedByActorId?: string;
  readonly approvedAtIso?: string;
  readonly expiresAtIso?: string;
}

export interface MccGrantEvaluationRequest {
  readonly subjectId: string;
  readonly role: MccAccountRole;
  readonly requestedScope: MccAccessScope;
  readonly targetUnitOrDomain?: string;
  readonly grants: readonly MccIndividualGrant[];
  readonly evaluatedAtIso?: string;
}

export interface MccGrantEvaluationDecision {
  readonly allowed: boolean;
  readonly subjectId: string;
  readonly role: MccAccountRole;
  readonly requestedScope: MccAccessScope;
  readonly targetUnitOrDomain?: string;
  readonly matchedGrantId?: string;
  readonly superAdminBypassDenied: boolean;
  readonly reason: string;
}

function normalizeOptionalTag(value?: string): string | undefined {
  if (!value) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.toLowerCase() : undefined;
}

function isValidTimestamp(value?: string): boolean {
  return Boolean(value && !Number.isNaN(Date.parse(value)));
}

function isGrantActiveAt(
  grant: MccIndividualGrant,
  evaluatedAtMs: number
): boolean {
  if (grant.status !== "APPROVED") {
    return false;
  }
  const approvedAtMs = Date.parse(grant.approvedAtIso ?? "");
  if (
    !grant.approvedByActorId?.trim() ||
    Number.isNaN(approvedAtMs) ||
    approvedAtMs > evaluatedAtMs
  ) {
    return false;
  }
  if (grant.expiresAtIso) {
    if (!isValidTimestamp(grant.expiresAtIso)) {
      return false;
    }
    if (Date.parse(grant.expiresAtIso) <= evaluatedAtMs) {
      return false;
    }
  }
  return true;
}

function matchesGrantTarget(
  grant: MccIndividualGrant,
  requestedTarget?: string
): boolean {
  const normalizedGrantTarget = normalizeOptionalTag(grant.targetUnitOrDomain);
  const normalizedRequestTarget = normalizeOptionalTag(requestedTarget);

  if (!normalizedGrantTarget) {
    return true;
  }
  if (!normalizedRequestTarget) {
    return false;
  }
  return normalizedGrantTarget === normalizedRequestTarget;
}

export function evaluateMccIndividualGrant(
  request: MccGrantEvaluationRequest
): MccGrantEvaluationDecision {
  const normalizedSubjectId = request.subjectId.trim();
  const evaluatedAtMs = request.evaluatedAtIso
    ? Date.parse(request.evaluatedAtIso)
    : Date.now();
  const superAdminBypassDenied =
    request.role === "super_admin" && request.requestedScope === "APC_WIDE";

  const denied = (reason: string): MccGrantEvaluationDecision => ({
    allowed: false,
    subjectId: normalizedSubjectId || request.subjectId,
    role: request.role,
    requestedScope: request.requestedScope,
    targetUnitOrDomain: request.targetUnitOrDomain,
    superAdminBypassDenied,
    reason,
  });

  if (!normalizedSubjectId) {
    return denied("Access denied: missing subject identifier.");
  }
  if (Number.isNaN(evaluatedAtMs)) {
    return denied("Access denied: invalid evaluation timestamp.");
  }

  const matchingGrant = request.grants.find((grant) => {
    if (grant.subjectId.trim() !== normalizedSubjectId) {
      return false;
    }
    if (!isGrantActiveAt(grant, evaluatedAtMs)) {
      return false;
    }
    if (grant.scope !== request.requestedScope && grant.scope !== "APC_WIDE") {
      return false;
    }
    return matchesGrantTarget(grant, request.targetUnitOrDomain);
  });

  if (matchingGrant) {
    return {
      allowed: true,
      subjectId: normalizedSubjectId,
      role: request.role,
      requestedScope: request.requestedScope,
      targetUnitOrDomain: request.targetUnitOrDomain,
      matchedGrantId: matchingGrant.grantId,
      superAdminBypassDenied: false,
      reason: `Access permitted via individually approved grant ${matchingGrant.grantId} (scope: ${matchingGrant.scope}).`,
    };
  }

  return denied(
    superAdminBypassDenied
      ? `Access denied: role "${request.role}" does not confer automatic APC_WIDE access without an individually approved grant.`
      : `Access denied: no approved individual grant found for subject "${normalizedSubjectId}" on scope "${request.requestedScope}".`
  );
}

export function listApprovedMccGrantsForSubject(
  subjectId: string,
  grants: readonly MccIndividualGrant[],
  evaluatedAtIso?: string
): readonly MccIndividualGrant[] {
  const normalizedSubjectId = subjectId.trim();
  const evaluatedAtMs = evaluatedAtIso
    ? Date.parse(evaluatedAtIso)
    : Date.now();

  if (!normalizedSubjectId || Number.isNaN(evaluatedAtMs)) {
    return [];
  }

  return grants
    .filter(
      (grant) =>
        grant.subjectId.trim() === normalizedSubjectId &&
        isGrantActiveAt(grant, evaluatedAtMs)
    )
    .map((grant) => ({ ...grant }))
    .sort((a, b) => a.grantId.localeCompare(b.grantId));
}

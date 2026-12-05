export type SafeConnectUnitId =
  | 'SAFECONNECT'
  | 'COMMUNITY_SAFE_CONNECT'
  | 'CSC_2_0';

export type SafeConnectAgencyTier =
  | 'PROBATION_AGENCY'
  | 'COURT_COMPLIANCE'
  | 'MUNICIPAL_OPERATIONS';

export type SafeConnectJobPriority =
  | 'ROUTINE'
  | 'EXPEDITED'
  | 'COURT_DEADLINE';

export type SafeConnectDispatchStatus =
  | 'QUEUED'
  | 'EN_ROUTE'
  | 'PROOF_SUBMITTED'
  | 'NEEDS_CORRECTION'
  | 'VERIFIED_FILED';

export type SafeConnectVerificationMethod =
  | 'DIRECT_HANDOFF'
  | 'POSTED_NOTICE'
  | 'ELECTRONIC_RECEIPT'
  | 'NONE';

export interface SafeConnectProofEvidence {
  readonly method: SafeConnectVerificationMethod;
  readonly recipientName?: string;
  readonly timestampIso?: string;
  readonly gpsCoordinates?: {
    readonly latitude: number;
    readonly longitude: number;
    readonly accuracyMeters: number;
  };
  readonly photoHash?: string;
  readonly officerOrCourierId?: string;
}

export interface SafeConnectDispatchJob {
  readonly jobId: string;
  readonly unit: SafeConnectUnitId;
  readonly caseOrDocketRef: string;
  readonly agencyName: string;
  readonly agencyTier: SafeConnectAgencyTier;
  readonly assignedOfficerOrDispatcher: string;
  readonly targetJurisdiction: string;
  readonly priority: SafeConnectJobPriority;
  readonly status: SafeConnectDispatchStatus;
  readonly dueAtIso: string;
  readonly proof: SafeConnectProofEvidence;
}

export interface SafeConnectProofAuditResult {
  readonly jobId: string;
  readonly unit: SafeConnectUnitId;
  readonly isCourtCompliantCandidate: boolean;
  readonly missingRequirements: readonly string[];
  readonly recommendedStatus: SafeConnectDispatchStatus;
}

export interface SafeConnectRankedDispatchItem {
  readonly job: SafeConnectDispatchJob;
  readonly unit: SafeConnectUnitId;
  readonly urgencyScore: number;
  readonly proofAudit: SafeConnectProofAuditResult;
}

export interface SafeConnectDispatcherQueueSummary {
  readonly totalJobs: number;
  readonly activeDispatchCount: number;
  readonly needsCorrectionCount: number;
  readonly verifiedFiledCount: number;
  readonly courtReadyCount: number;
  readonly byUnit: Readonly<Record<SafeConnectUnitId, number>>;
  readonly items: readonly SafeConnectRankedDispatchItem[];
}

export interface SafeConnectDispatchFilterCriteria {
  readonly unit?: SafeConnectUnitId;
  readonly agencyName?: string;
  readonly agencyTier?: SafeConnectAgencyTier;
  readonly assignedOfficerOrDispatcher?: string;
  readonly targetJurisdiction?: string;
  readonly priority?: SafeConnectJobPriority;
  readonly status?: SafeConnectDispatchStatus;
  readonly onlyCourtCompliant?: boolean;
  readonly onlyNeedsCorrection?: boolean;
}

export interface SafeConnectAgencyOfficerWorkloadRow {
  readonly unit: SafeConnectUnitId;
  readonly agencyName: string;
  readonly agencyTier: SafeConnectAgencyTier;
  readonly assignedOfficerOrDispatcher: string;
  readonly totalJobs: number;
  readonly activeDispatchCount: number;
  readonly needsCorrectionCount: number;
  readonly verifiedFiledCount: number;
  readonly courtReadyCount: number;
  readonly courtDeadlineCount: number;
}

export interface SafeConnectAgencyOfficerWorkloadSummary {
  readonly rows: readonly SafeConnectAgencyOfficerWorkloadRow[];
  readonly totalPairs: number;
  readonly totalJobs: number;
}

export type SafeConnectAuditActorRole =
  | 'DISPATCHER'
  | 'PROBATION_OFFICER'
  | 'COURIER'
  | 'COMPLIANCE_AUDITOR';

export interface SafeConnectStatusTransitionValidation {
  readonly allowed: boolean;
  readonly jobId: string;
  readonly unit: SafeConnectUnitId;
  readonly fromStatus: SafeConnectDispatchStatus;
  readonly toStatus: SafeConnectDispatchStatus;
  readonly missingRequirements: readonly string[];
  readonly reason: string;
}

export interface SafeConnectProofAuditRecord {
  readonly recordId: string;
  readonly jobId: string;
  readonly unit: SafeConnectUnitId;
  readonly caseOrDocketRef: string;
  readonly agencyName: string;
  readonly agencyTier: SafeConnectAgencyTier;
  readonly targetJurisdiction: string;
  readonly actorRole: SafeConnectAuditActorRole;
  readonly actorId: string;
  readonly fromStatus: SafeConnectDispatchStatus;
  readonly toStatus: SafeConnectDispatchStatus;
  readonly verificationMethod: SafeConnectVerificationMethod;
  readonly isCourtCompliantCandidate: boolean;
  readonly missingRequirements: readonly string[];
  readonly recordedAtIso: string;
  readonly notes: string;
}

const PRIORITY_BASE_SCORE: Readonly<Record<SafeConnectJobPriority, number>> = {
  COURT_DEADLINE: 500,
  EXPEDITED: 300,
  ROUTINE: 100,
};

const AGENCY_TIER_BONUS: Readonly<Record<SafeConnectAgencyTier, number>> = {
  COURT_COMPLIANCE: 75,
  PROBATION_AGENCY: 50,
  MUNICIPAL_OPERATIONS: 25,
};

const ALLOWED_DISPATCH_TRANSITIONS: Readonly<
  Record<SafeConnectDispatchStatus, readonly SafeConnectDispatchStatus[]>
> = {
  QUEUED: ['EN_ROUTE', 'PROOF_SUBMITTED', 'NEEDS_CORRECTION'],
  EN_ROUTE: ['PROOF_SUBMITTED', 'NEEDS_CORRECTION', 'QUEUED'],
  PROOF_SUBMITTED: ['VERIFIED_FILED', 'NEEDS_CORRECTION', 'EN_ROUTE'],
  NEEDS_CORRECTION: ['PROOF_SUBMITTED', 'EN_ROUTE', 'VERIFIED_FILED'],
  VERIFIED_FILED: ['NEEDS_CORRECTION'],
};

function isActiveDispatchStatus(status: SafeConnectDispatchStatus): boolean {
  return (
    status === 'QUEUED' ||
    status === 'EN_ROUTE' ||
    status === 'PROOF_SUBMITTED'
  );
}

function hasValidGpsCoordinates(
  coordinates: NonNullable<SafeConnectProofEvidence['gpsCoordinates']>,
): boolean {
  return (
    Number.isFinite(coordinates.latitude) &&
    coordinates.latitude >= -90 &&
    coordinates.latitude <= 90 &&
    Number.isFinite(coordinates.longitude) &&
    coordinates.longitude >= -180 &&
    coordinates.longitude <= 180 &&
    Number.isFinite(coordinates.accuracyMeters) &&
    coordinates.accuracyMeters > 0
  );
}

export function auditProofOfService(
  job: SafeConnectDispatchJob,
): SafeConnectProofAuditResult {
  const missing: string[] = [];

  if (job.proof.method === 'NONE') {
    missing.push('verification_method');
  }
  if (!job.proof.timestampIso || job.proof.timestampIso.trim().length === 0) {
    missing.push('proof_timestamp');
  }
  if (
    !job.proof.officerOrCourierId ||
    job.proof.officerOrCourierId.trim().length === 0
  ) {
    missing.push('courier_or_officer_id');
  }
  if (
    !job.proof.gpsCoordinates ||
    !hasValidGpsCoordinates(job.proof.gpsCoordinates)
  ) {
    missing.push('valid_gps_coordinates');
  }
  if (
    job.proof.method === 'DIRECT_HANDOFF' &&
    (!job.proof.recipientName || job.proof.recipientName.trim().length === 0)
  ) {
    missing.push('recipient_name_for_direct_handoff');
  }
  if (
    job.proof.method === 'POSTED_NOTICE' &&
    (!job.proof.photoHash || job.proof.photoHash.trim().length === 0)
  ) {
    missing.push('photo_evidence_hash_for_posted_notice');
  }

  const isCourtCompliantCandidate = missing.length === 0;

  let recommendedStatus: SafeConnectDispatchStatus = job.status;
  if (job.status === 'PROOF_SUBMITTED' || job.status === 'NEEDS_CORRECTION') {
    recommendedStatus = isCourtCompliantCandidate
      ? 'VERIFIED_FILED'
      : 'NEEDS_CORRECTION';
  }

  return {
    jobId: job.jobId,
    unit: job.unit,
    isCourtCompliantCandidate,
    missingRequirements: missing,
    recommendedStatus,
  };
}

export function computeDispatchUrgencyScore(
  job: SafeConnectDispatchJob,
  proofAudit: SafeConnectProofAuditResult,
  nowMs: number = Date.now(),
): number {
  let score =
    PRIORITY_BASE_SCORE[job.priority] + AGENCY_TIER_BONUS[job.agencyTier];

  const dueMs = Date.parse(job.dueAtIso);
  if (!Number.isNaN(dueMs)) {
    const hoursRemaining = (dueMs - nowMs) / (1000 * 60 * 60);
    if (hoursRemaining <= 0) {
      score += 200;
    } else if (hoursRemaining <= 6) {
      score += 120;
    } else if (hoursRemaining <= 24) {
      score += 60;
    }
  }

  if (job.status === 'NEEDS_CORRECTION' || !proofAudit.isCourtCompliantCandidate) {
    score += 40;
  }

  if (job.status === 'VERIFIED_FILED') {
    score -= 400;
  }

  return score;
}

export function buildSafeConnectDispatcherQueue(
  jobs: readonly SafeConnectDispatchJob[],
  nowMs: number = Date.now(),
): SafeConnectDispatcherQueueSummary {
  let activeDispatchCount = 0;
  let needsCorrectionCount = 0;
  let verifiedFiledCount = 0;
  let courtReadyCount = 0;
  const byUnit: Record<SafeConnectUnitId, number> = {
    SAFECONNECT: 0,
    COMMUNITY_SAFE_CONNECT: 0,
    CSC_2_0: 0,
  };

  const items: SafeConnectRankedDispatchItem[] = jobs
    .map((job) => {
      byUnit[job.unit] += 1;

      if (isActiveDispatchStatus(job.status)) {
        activeDispatchCount += 1;
      } else if (job.status === 'NEEDS_CORRECTION') {
        needsCorrectionCount += 1;
      } else if (job.status === 'VERIFIED_FILED') {
        verifiedFiledCount += 1;
      }

      const proofAudit = auditProofOfService(job);
      if (proofAudit.isCourtCompliantCandidate) {
        courtReadyCount += 1;
      }

      const urgencyScore = computeDispatchUrgencyScore(job, proofAudit, nowMs);

      return {
        job,
        unit: job.unit,
        urgencyScore,
        proofAudit,
      };
    })
    .sort((a, b) => {
      if (b.urgencyScore !== a.urgencyScore) {
        return b.urgencyScore - a.urgencyScore;
      }
      const dueA = Date.parse(a.job.dueAtIso);
      const dueB = Date.parse(b.job.dueAtIso);
      if (!Number.isNaN(dueA) && !Number.isNaN(dueB) && dueA !== dueB) {
        return dueA - dueB;
      }
      return a.job.jobId.localeCompare(b.job.jobId);
    });

  return {
    totalJobs: jobs.length,
    activeDispatchCount,
    needsCorrectionCount,
    verifiedFiledCount,
    courtReadyCount,
    byUnit,
    items,
  };
}

export function filterSafeConnectDispatchJobs(
  jobs: readonly SafeConnectDispatchJob[],
  criteria: SafeConnectDispatchFilterCriteria,
): readonly SafeConnectDispatchJob[] {
  const normalizedAgency = criteria.agencyName?.trim().toLowerCase();
  const normalizedAssignee =
    criteria.assignedOfficerOrDispatcher?.trim().toLowerCase();
  const normalizedJurisdiction =
    criteria.targetJurisdiction?.trim().toLowerCase();

  return jobs.filter((job) => {
    if (criteria.unit && job.unit !== criteria.unit) {
      return false;
    }
    if (
      normalizedAgency &&
      job.agencyName.trim().toLowerCase() !== normalizedAgency
    ) {
      return false;
    }
    if (criteria.agencyTier && job.agencyTier !== criteria.agencyTier) {
      return false;
    }
    if (
      normalizedAssignee &&
      job.assignedOfficerOrDispatcher.trim().toLowerCase() !==
        normalizedAssignee
    ) {
      return false;
    }
    if (
      normalizedJurisdiction &&
      job.targetJurisdiction.trim().toLowerCase() !== normalizedJurisdiction
    ) {
      return false;
    }
    if (criteria.priority && job.priority !== criteria.priority) {
      return false;
    }
    if (criteria.status && job.status !== criteria.status) {
      return false;
    }

    const proofAudit = auditProofOfService(job);
    if (
      criteria.onlyCourtCompliant &&
      !proofAudit.isCourtCompliantCandidate
    ) {
      return false;
    }
    if (
      criteria.onlyNeedsCorrection &&
      job.status !== 'NEEDS_CORRECTION' &&
      proofAudit.isCourtCompliantCandidate
    ) {
      return false;
    }

    return true;
  });
}

export function buildSafeConnectAgencyOfficerWorkloadSummary(
  jobs: readonly SafeConnectDispatchJob[],
): SafeConnectAgencyOfficerWorkloadSummary {
  const tally = new Map<
    string,
    {
      unit: SafeConnectUnitId;
      agencyName: string;
      agencyTier: SafeConnectAgencyTier;
      assignedOfficerOrDispatcher: string;
      totalJobs: number;
      activeDispatchCount: number;
      needsCorrectionCount: number;
      verifiedFiledCount: number;
      courtReadyCount: number;
      courtDeadlineCount: number;
    }
  >();

  for (const job of jobs) {
    const key = JSON.stringify([
      job.unit,
      job.agencyName,
      job.agencyTier,
      job.assignedOfficerOrDispatcher,
    ]);
    let bucket = tally.get(key);

    if (!bucket) {
      bucket = {
        unit: job.unit,
        agencyName: job.agencyName,
        agencyTier: job.agencyTier,
        assignedOfficerOrDispatcher: job.assignedOfficerOrDispatcher,
        totalJobs: 0,
        activeDispatchCount: 0,
        needsCorrectionCount: 0,
        verifiedFiledCount: 0,
        courtReadyCount: 0,
        courtDeadlineCount: 0,
      };
      tally.set(key, bucket);
    }

    const proofAudit = auditProofOfService(job);
    bucket.totalJobs += 1;

    if (isActiveDispatchStatus(job.status)) {
      bucket.activeDispatchCount += 1;
    } else if (job.status === 'NEEDS_CORRECTION') {
      bucket.needsCorrectionCount += 1;
    } else if (job.status === 'VERIFIED_FILED') {
      bucket.verifiedFiledCount += 1;
    }

    if (proofAudit.isCourtCompliantCandidate) {
      bucket.courtReadyCount += 1;
    }
    if (job.priority === 'COURT_DEADLINE') {
      bucket.courtDeadlineCount += 1;
    }
  }

  const rows: SafeConnectAgencyOfficerWorkloadRow[] = Array.from(
    tally.values(),
  )
    .sort((a, b) => {
      const byUnit = a.unit.localeCompare(b.unit);
      if (byUnit !== 0) {
        return byUnit;
      }
      const byAgency = a.agencyName.localeCompare(b.agencyName);
      if (byAgency !== 0) {
        return byAgency;
      }
      const byTier = a.agencyTier.localeCompare(b.agencyTier);
      if (byTier !== 0) {
        return byTier;
      }
      return a.assignedOfficerOrDispatcher.localeCompare(
        b.assignedOfficerOrDispatcher,
      );
    })
    .map((bucket) => ({ ...bucket }));

  return {
    rows,
    totalPairs: rows.length,
    totalJobs: rows.reduce((sum, row) => sum + row.totalJobs, 0),
  };
}

export function canTransitionSafeConnectDispatchStatus(
  job: SafeConnectDispatchJob,
  toStatus: SafeConnectDispatchStatus,
): SafeConnectStatusTransitionValidation {
  const fromStatus = job.status;
  const audit = auditProofOfService(job);

  if (fromStatus === toStatus) {
    return {
      allowed: false,
      jobId: job.jobId,
      unit: job.unit,
      fromStatus,
      toStatus,
      missingRequirements: audit.missingRequirements,
      reason: `Job ${job.jobId} is already in ${fromStatus} status.`,
    };
  }

  if (toStatus === 'VERIFIED_FILED' && !audit.isCourtCompliantCandidate) {
    return {
      allowed: false,
      jobId: job.jobId,
      unit: job.unit,
      fromStatus,
      toStatus,
      missingRequirements: audit.missingRequirements,
      reason: `Cannot mark ${job.jobId} as VERIFIED_FILED with missing proof requirements: ${audit.missingRequirements.join(', ')}.`,
    };
  }

  if (
    toStatus === 'VERIFIED_FILED' &&
    fromStatus !== 'PROOF_SUBMITTED' &&
    fromStatus !== 'NEEDS_CORRECTION'
  ) {
    return {
      allowed: false,
      jobId: job.jobId,
      unit: job.unit,
      fromStatus,
      toStatus,
      missingRequirements: audit.missingRequirements,
      reason: `Job ${job.jobId} must be in PROOF_SUBMITTED or NEEDS_CORRECTION before transitioning to VERIFIED_FILED.`,
    };
  }

  const allowedNext = ALLOWED_DISPATCH_TRANSITIONS[fromStatus];
  if (!allowedNext.includes(toStatus)) {
    return {
      allowed: false,
      jobId: job.jobId,
      unit: job.unit,
      fromStatus,
      toStatus,
      missingRequirements: audit.missingRequirements,
      reason: `Transition from ${fromStatus} to ${toStatus} is not allowed.`,
    };
  }

  return {
    allowed: true,
    jobId: job.jobId,
    unit: job.unit,
    fromStatus,
    toStatus,
    missingRequirements: audit.missingRequirements,
    reason: `Transition from ${fromStatus} to ${toStatus} is allowed.`,
  };
}

export function buildSafeConnectProofAuditRecord(params: {
  readonly recordId: string;
  readonly job: SafeConnectDispatchJob;
  readonly fromStatus: SafeConnectDispatchStatus;
  readonly toStatus: SafeConnectDispatchStatus;
  readonly actorRole: SafeConnectAuditActorRole;
  readonly actorId: string;
  readonly recordedAtIso: string;
  readonly notes: string;
}): SafeConnectProofAuditRecord {
  const audit = auditProofOfService(params.job);

  return {
    recordId: params.recordId,
    jobId: params.job.jobId,
    unit: params.job.unit,
    caseOrDocketRef: params.job.caseOrDocketRef,
    agencyName: params.job.agencyName,
    agencyTier: params.job.agencyTier,
    targetJurisdiction: params.job.targetJurisdiction,
    actorRole: params.actorRole,
    actorId: params.actorId,
    fromStatus: params.fromStatus,
    toStatus: params.toStatus,
    verificationMethod: params.job.proof.method,
    isCourtCompliantCandidate: audit.isCourtCompliantCandidate,
    missingRequirements: [...audit.missingRequirements],
    recordedAtIso: params.recordedAtIso,
    notes: params.notes,
  };
}

export function transitionSafeConnectDispatchStatus(
  job: SafeConnectDispatchJob,
  toStatus: SafeConnectDispatchStatus,
  auditMeta: {
    readonly recordId: string;
    readonly actorRole: SafeConnectAuditActorRole;
    readonly actorId: string;
    readonly recordedAtIso: string;
    readonly notes: string;
  },
):
  | {
      readonly ok: true;
      readonly job: SafeConnectDispatchJob;
      readonly auditRecord: SafeConnectProofAuditRecord;
    }
  | {
      readonly ok: false;
      readonly validation: SafeConnectStatusTransitionValidation;
    } {
  const validation = canTransitionSafeConnectDispatchStatus(job, toStatus);
  if (!validation.allowed) {
    return {
      ok: false,
      validation,
    };
  }

  const nextJob: SafeConnectDispatchJob = {
    ...job,
    status: toStatus,
    proof: {
      ...job.proof,
      ...(job.proof.gpsCoordinates
        ? { gpsCoordinates: { ...job.proof.gpsCoordinates } }
        : {}),
    },
  };

  const auditRecord = buildSafeConnectProofAuditRecord({
    recordId: auditMeta.recordId,
    job: nextJob,
    fromStatus: job.status,
    toStatus,
    actorRole: auditMeta.actorRole,
    actorId: auditMeta.actorId,
    recordedAtIso: auditMeta.recordedAtIso,
    notes: auditMeta.notes,
  });

  return {
    ok: true,
    job: nextJob,
    auditRecord,
  };
}

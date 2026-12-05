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
  readonly isCourtCompliantCandidate: boolean;
  readonly missingRequirements: readonly string[];
  readonly recommendedStatus: SafeConnectDispatchStatus;
}

export interface SafeConnectRankedDispatchItem {
  readonly job: SafeConnectDispatchJob;
  readonly urgencyScore: number;
  readonly proofAudit: SafeConnectProofAuditResult;
}

export interface SafeConnectDispatcherQueueSummary {
  readonly totalJobs: number;
  readonly activeDispatchCount: number;
  readonly needsCorrectionCount: number;
  readonly verifiedFiledCount: number;
  readonly courtReadyCount: number;
  readonly items: readonly SafeConnectRankedDispatchItem[];
}

export interface SafeConnectDispatchFilterCriteria {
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

  const items: SafeConnectRankedDispatchItem[] = jobs
    .map((job) => {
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
      job.agencyName,
      job.agencyTier,
      job.assignedOfficerOrDispatcher,
    ]);
    let bucket = tally.get(key);

    if (!bucket) {
      bucket = {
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

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  auditProofOfService,
  buildSafeConnectProofAuditRecord,
  buildSafeConnectAgencyOfficerWorkloadSummary,
  buildSafeConnectDispatcherQueue,
  canTransitionSafeConnectDispatchStatus,
  computeDispatchUrgencyScore,
  filterSafeConnectDispatchJobs,
  transitionSafeConnectDispatchStatus,
  type SafeConnectDispatchJob,
  type SafeConnectProofEvidence,
} from '../lib/safeconnect/dispatcher-proof-of-service.ts';

const NOW = Date.parse('2026-12-05T08:00:00.000Z');
const FIXED_NOW_MS = Date.parse('2026-12-05T12:00:00.000Z');

function makeJob(
  overrides: Partial<SafeConnectDispatchJob> &
    Pick<SafeConnectDispatchJob, 'jobId'> = { jobId: 'job-default' },
): SafeConnectDispatchJob {
  return {
    caseOrDocketRef: `case-${overrides.jobId}`,
    agencyName: 'Example Court',
    agencyTier: 'COURT_COMPLIANCE',
    assignedOfficerOrDispatcher: 'dispatcher-1',
    targetJurisdiction: 'Example County',
    priority: 'ROUTINE',
    status: 'QUEUED',
    dueAtIso: '2026-12-07T08:00:00.000Z',
    proof: { method: 'NONE' },
    ...overrides,
  };
}

function completeProof(
  overrides: Partial<SafeConnectProofEvidence> = {},
): SafeConnectProofEvidence {
  return {
    method: 'DIRECT_HANDOFF',
    recipientName: 'Alex Recipient',
    timestampIso: '2026-12-05T07:30:00.000Z',
    officerOrCourierId: 'courier-17',
    gpsCoordinates: {
      latitude: 0,
      longitude: 0,
      accuracyMeters: 8,
    },
    ...overrides,
  };
}

describe('SafeConnect dispatcher queue', () => {
  it('audits all proof requirements and recommends correction for incomplete submitted proof', () => {
    const noMethod = makeJob({
      jobId: 'job-no-method',
      proof: { method: 'NONE' },
    });
    assert.deepEqual(auditProofOfService(noMethod).missingRequirements, [
      'verification_method',
      'proof_timestamp',
      'courier_or_officer_id',
      'valid_gps_coordinates',
    ]);

    const incomplete = makeJob({
      jobId: 'job-incomplete',
      status: 'PROOF_SUBMITTED',
      proof: {
        method: 'DIRECT_HANDOFF',
      },
    });

    assert.deepEqual(auditProofOfService(incomplete), {
      jobId: 'job-incomplete',
      isCourtCompliantCandidate: false,
      missingRequirements: [
        'proof_timestamp',
        'courier_or_officer_id',
        'valid_gps_coordinates',
        'recipient_name_for_direct_handoff',
      ],
      recommendedStatus: 'NEEDS_CORRECTION',
    });
  });

  it('accepts complete proof and requires method-specific evidence', () => {
    const completeJob = makeJob({
      jobId: 'job-complete',
      status: 'PROOF_SUBMITTED',
      proof: completeProof(),
    });
    assert.deepEqual(auditProofOfService(completeJob), {
      jobId: 'job-complete',
      isCourtCompliantCandidate: true,
      missingRequirements: [],
      recommendedStatus: 'VERIFIED_FILED',
    });

    const postedNotice = makeJob({
      jobId: 'job-posted-notice',
      proof: completeProof({
        method: 'POSTED_NOTICE',
        photoHash: 'sha256:example',
        recipientName: undefined,
      }),
    });
    assert.equal(
      auditProofOfService(postedNotice).isCourtCompliantCandidate,
      true,
    );
    const missingPhoto = makeJob({
      jobId: 'job-missing-photo',
      proof: completeProof({
        method: 'POSTED_NOTICE',
        photoHash: ' ',
        recipientName: undefined,
      }),
    });
    assert.deepEqual(
      auditProofOfService(missingPhoto).missingRequirements,
      ['photo_evidence_hash_for_posted_notice'],
    );
  });

  it('rejects invalid GPS coordinate ranges and non-finite accuracy values', () => {
    for (const gpsCoordinates of [
      { latitude: 91, longitude: 0, accuracyMeters: 1 },
      { latitude: 0, longitude: 181, accuracyMeters: 1 },
      { latitude: 0, longitude: 0, accuracyMeters: Number.POSITIVE_INFINITY },
    ]) {
      const job = makeJob({
        jobId: `job-invalid-gps-${gpsCoordinates.latitude}-${gpsCoordinates.longitude}`,
        proof: completeProof({ gpsCoordinates }),
      });
      assert.deepEqual(
        auditProofOfService(job).missingRequirements,
        ['valid_gps_coordinates'],
      );
    }
  });

  it('calculates deadline urgency using the supplied clock', () => {
    const job = makeJob({
      jobId: 'job-court-deadline',
      agencyTier: 'COURT_COMPLIANCE',
      priority: 'COURT_DEADLINE',
      dueAtIso: '2026-12-05T13:00:00.000Z',
      proof: completeProof(),
    });
    const proofAudit = auditProofOfService(job);

    assert.equal(
      computeDispatchUrgencyScore(job, proofAudit, NOW),
      500 + 75 + 120,
    );
  });

  it('ranks a fixed-clock queue using deadline, correction, and filed status weights', () => {
    const overdueCourtDeadline = makeJob({
      jobId: 'sc-job-202',
      agencyTier: 'COURT_COMPLIANCE',
      priority: 'COURT_DEADLINE',
      status: 'NEEDS_CORRECTION',
      dueAtIso: '2026-12-05T10:00:00.000Z',
      proof: { method: 'NONE' },
    });
    const withinSixHours = makeJob({
      jobId: 'sc-job-201',
      agencyTier: 'PROBATION_AGENCY',
      priority: 'EXPEDITED',
      status: 'EN_ROUTE',
      dueAtIso: '2026-12-05T16:00:00.000Z',
      proof: completeProof({ method: 'ELECTRONIC_RECEIPT' }),
    });
    const withinTwentyFourHours = makeJob({
      jobId: 'sc-job-203',
      agencyTier: 'MUNICIPAL_OPERATIONS',
      priority: 'ROUTINE',
      status: 'QUEUED',
      dueAtIso: '2026-12-06T06:00:00.000Z',
      proof: completeProof(),
    });
    const verifiedFiled = makeJob({
      jobId: 'sc-job-204',
      agencyTier: 'COURT_COMPLIANCE',
      priority: 'COURT_DEADLINE',
      status: 'VERIFIED_FILED',
      dueAtIso: '2026-12-05T13:00:00.000Z',
      proof: completeProof(),
    });

    const summary = buildSafeConnectDispatcherQueue(
      [
        verifiedFiled,
        withinTwentyFourHours,
        overdueCourtDeadline,
        withinSixHours,
      ],
      FIXED_NOW_MS,
    );

    assert.equal(summary.totalJobs, 4);
    assert.equal(summary.activeDispatchCount, 2);
    assert.equal(summary.needsCorrectionCount, 1);
    assert.equal(summary.verifiedFiledCount, 1);
    assert.equal(summary.courtReadyCount, 3);
    assert.deepEqual(
      summary.items.map((item) => ({
        jobId: item.job.jobId,
        urgencyScore: item.urgencyScore,
      })),
      [
        { jobId: 'sc-job-202', urgencyScore: 815 },
        { jobId: 'sc-job-201', urgencyScore: 470 },
        { jobId: 'sc-job-204', urgencyScore: 295 },
        { jobId: 'sc-job-203', urgencyScore: 185 },
      ],
    );
    assert.equal(
      computeDispatchUrgencyScore(
        withinSixHours,
        auditProofOfService(withinSixHours),
        FIXED_NOW_MS,
      ),
      470,
    );
  });

  it('builds a ranked, immutable queue with counters and deterministic tie-breaks', () => {
    const urgentIncomplete = makeJob({
      jobId: 'job-urgent',
      agencyTier: 'COURT_COMPLIANCE',
      priority: 'COURT_DEADLINE',
      status: 'PROOF_SUBMITTED',
      dueAtIso: '2026-12-05T13:00:00.000Z',
    });
    const correction = makeJob({
      jobId: 'job-correction',
      agencyTier: 'PROBATION_AGENCY',
      priority: 'EXPEDITED',
      status: 'NEEDS_CORRECTION',
      dueAtIso: '2026-12-05T07:00:00.000Z',
    });
    const verified = makeJob({
      jobId: 'job-verified',
      agencyTier: 'COURT_COMPLIANCE',
      priority: 'COURT_DEADLINE',
      status: 'VERIFIED_FILED',
      dueAtIso: '2026-12-05T07:00:00.000Z',
      proof: completeProof(),
    });
    const tieZ = makeJob({
      jobId: 'job-tie-z',
      agencyTier: 'MUNICIPAL_OPERATIONS',
      priority: 'ROUTINE',
      dueAtIso: '2026-12-06T08:00:00.000Z',
      proof: completeProof(),
    });
    const tieA = makeJob({
      ...tieZ,
      jobId: 'job-tie-a',
    });
    const jobs: readonly SafeConnectDispatchJob[] = [
      tieZ,
      verified,
      correction,
      urgentIncomplete,
      tieA,
    ];
    const originalOrder = jobs.map((job) => job.jobId);

    const summary = buildSafeConnectDispatcherQueue(jobs, NOW);

    assert.equal(summary.totalJobs, 5);
    assert.equal(summary.activeDispatchCount, 3);
    assert.equal(summary.needsCorrectionCount, 1);
    assert.equal(summary.verifiedFiledCount, 1);
    assert.equal(summary.courtReadyCount, 3);
    assert.deepEqual(
      summary.items.map((item) => item.job.jobId),
      [
        'job-urgent',
        'job-correction',
        'job-verified',
        'job-tie-a',
        'job-tie-z',
      ],
    );
    assert.deepEqual(
      jobs.map((job) => job.jobId),
      originalOrder,
    );
    assert.equal(summary.items[0]?.proofAudit.recommendedStatus, 'NEEDS_CORRECTION');
  });

  it('filters by normalized agency, assignee, and jurisdiction and applies proof filters', () => {
    const compliant = makeJob({
      jobId: 'job-filter-compliant',
      agencyName: 'Ramsey Probation & Compliance',
      agencyTier: 'PROBATION_AGENCY',
      assignedOfficerOrDispatcher: 'disp-mn-01',
      targetJurisdiction: 'Ramsey County, MN',
      proof: completeProof(),
    });
    const incompleteSubmitted = makeJob({
      jobId: 'job-filter-incomplete',
      agencyName: 'Ramsey Probation & Compliance',
      agencyTier: 'PROBATION_AGENCY',
      assignedOfficerOrDispatcher: 'disp-mn-01',
      targetJurisdiction: 'Ramsey County, MN',
      status: 'PROOF_SUBMITTED',
      proof: { method: 'NONE' },
    });
    const staleCorrectionStatus = makeJob({
      jobId: 'job-filter-correction-status',
      status: 'NEEDS_CORRECTION',
      proof: completeProof(),
    });

    assert.deepEqual(
      filterSafeConnectDispatchJobs(
        [compliant, incompleteSubmitted, staleCorrectionStatus],
        {
          agencyName: '  RAMSEY PROBATION & COMPLIANCE ',
          agencyTier: 'PROBATION_AGENCY',
          assignedOfficerOrDispatcher: ' DISP-MN-01 ',
          targetJurisdiction: ' ramsey county, mn ',
          onlyCourtCompliant: true,
        },
      ).map((job) => job.jobId),
      ['job-filter-compliant'],
    );
    assert.deepEqual(
      filterSafeConnectDispatchJobs(
        [compliant, incompleteSubmitted, staleCorrectionStatus],
        { onlyNeedsCorrection: true },
      ).map((job) => job.jobId),
      ['job-filter-incomplete', 'job-filter-correction-status'],
    );
  });

  it('aggregates workload counts by agency, tier, and assigned officer in sorted order', () => {
    const alphaJob = makeJob({
      jobId: 'job-workload-alpha',
      agencyName: 'Alpha Court',
      agencyTier: 'MUNICIPAL_OPERATIONS',
      assignedOfficerOrDispatcher: 'dispatcher-1',
      status: 'EN_ROUTE',
      proof: completeProof(),
    });
    const ramseyActive = makeJob({
      jobId: 'job-workload-active',
      agencyName: 'Ramsey Probation',
      agencyTier: 'PROBATION_AGENCY',
      assignedOfficerOrDispatcher: 'disp-mn-01',
      priority: 'ROUTINE',
      proof: completeProof(),
    });
    const ramseyCorrection = makeJob({
      jobId: 'job-workload-correction',
      agencyName: 'Ramsey Probation',
      agencyTier: 'PROBATION_AGENCY',
      assignedOfficerOrDispatcher: 'disp-mn-01',
      priority: 'COURT_DEADLINE',
      status: 'NEEDS_CORRECTION',
      proof: { method: 'NONE' },
    });
    const ramseyFiled = makeJob({
      jobId: 'job-workload-filed',
      agencyName: 'Ramsey Probation',
      agencyTier: 'PROBATION_AGENCY',
      assignedOfficerOrDispatcher: 'disp-mn-01',
      priority: 'COURT_DEADLINE',
      status: 'VERIFIED_FILED',
      proof: completeProof(),
    });

    const summary = buildSafeConnectAgencyOfficerWorkloadSummary([
      ramseyFiled,
      alphaJob,
      ramseyCorrection,
      ramseyActive,
    ]);

    assert.equal(summary.totalPairs, 2);
    assert.equal(summary.totalJobs, 4);
    assert.deepEqual(summary.rows, [
      {
        agencyName: 'Alpha Court',
        agencyTier: 'MUNICIPAL_OPERATIONS',
        assignedOfficerOrDispatcher: 'dispatcher-1',
        totalJobs: 1,
        activeDispatchCount: 1,
        needsCorrectionCount: 0,
        verifiedFiledCount: 0,
        courtReadyCount: 1,
        courtDeadlineCount: 0,
      },
      {
        agencyName: 'Ramsey Probation',
        agencyTier: 'PROBATION_AGENCY',
        assignedOfficerOrDispatcher: 'disp-mn-01',
        totalJobs: 3,
        activeDispatchCount: 1,
        needsCorrectionCount: 1,
        verifiedFiledCount: 1,
        courtReadyCount: 2,
        courtDeadlineCount: 2,
      },
    ]);
  });

  it('returns an empty workload summary for no jobs', () => {
    assert.deepEqual(buildSafeConnectAgencyOfficerWorkloadSummary([]), {
      rows: [],
      totalPairs: 0,
      totalJobs: 0,
    });
  });

  it('validates dispatch transitions and requires complete proof before filing', () => {
    const queuedIncomplete = makeJob({
      jobId: 'job-transition-incomplete',
      status: 'QUEUED',
      proof: { method: 'NONE' },
    });
    const incompleteFiling = canTransitionSafeConnectDispatchStatus(
      queuedIncomplete,
      'VERIFIED_FILED',
    );
    assert.equal(incompleteFiling.allowed, false);
    assert.ok(
      incompleteFiling.missingRequirements.includes('verification_method'),
    );

    const validQueued = makeJob({
      jobId: 'job-transition-valid-queued',
      status: 'QUEUED',
      proof: completeProof(),
    });
    assert.equal(
      canTransitionSafeConnectDispatchStatus(validQueued, 'VERIFIED_FILED')
        .allowed,
      false,
    );

    const validSubmitted = makeJob({
      jobId: 'job-transition-valid-submitted',
      status: 'PROOF_SUBMITTED',
      proof: completeProof(),
    });
    assert.equal(
      canTransitionSafeConnectDispatchStatus(validSubmitted, 'VERIFIED_FILED')
        .allowed,
      true,
    );
    assert.equal(
      canTransitionSafeConnectDispatchStatus(validSubmitted, 'PROOF_SUBMITTED')
        .allowed,
      false,
    );
  });

  it('transitions immutably and records proof audit metadata', () => {
    const sourceJob: SafeConnectDispatchJob = Object.freeze(
      makeJob({
        jobId: 'job-transition-audit',
        caseOrDocketRef: '62-CR-26-7001',
        agencyName: 'Court Compliance Unit',
        agencyTier: 'COURT_COMPLIANCE',
        targetJurisdiction: 'Ramsey County, MN',
        status: 'PROOF_SUBMITTED',
        proof: completeProof(),
      }),
    );
    const result = transitionSafeConnectDispatchStatus(
      sourceJob,
      'VERIFIED_FILED',
      {
        recordId: 'audit-job-1',
        actorRole: 'COMPLIANCE_AUDITOR',
        actorId: 'auditor-12',
        recordedAtIso: '2026-12-05T12:15:00.000Z',
        notes: 'Proof reviewed and accepted.',
      },
    );

    assert.equal(result.ok, true);
    if (!result.ok) {
      return;
    }

    assert.equal(sourceJob.status, 'PROOF_SUBMITTED');
    assert.equal(result.job.status, 'VERIFIED_FILED');
    assert.notStrictEqual(result.job, sourceJob);
    assert.notStrictEqual(
      result.job.proof.gpsCoordinates,
      sourceJob.proof.gpsCoordinates,
    );
    assert.deepEqual(result.auditRecord, {
      recordId: 'audit-job-1',
      jobId: 'job-transition-audit',
      caseOrDocketRef: '62-CR-26-7001',
      agencyName: 'Court Compliance Unit',
      agencyTier: 'COURT_COMPLIANCE',
      targetJurisdiction: 'Ramsey County, MN',
      actorRole: 'COMPLIANCE_AUDITOR',
      actorId: 'auditor-12',
      fromStatus: 'PROOF_SUBMITTED',
      toStatus: 'VERIFIED_FILED',
      verificationMethod: 'DIRECT_HANDOFF',
      isCourtCompliantCandidate: true,
      missingRequirements: [],
      recordedAtIso: '2026-12-05T12:15:00.000Z',
      notes: 'Proof reviewed and accepted.',
    });

    const denied = transitionSafeConnectDispatchStatus(
      sourceJob,
      'QUEUED',
      {
        recordId: 'audit-job-denied',
        actorRole: 'DISPATCHER',
        actorId: 'dispatcher-1',
        recordedAtIso: '2026-12-05T12:20:00.000Z',
        notes: 'Attempted disallowed transition.',
      },
    );
    assert.equal(denied.ok, false);
    if (!denied.ok) {
      assert.equal(denied.validation.allowed, false);
    }
  });

  it('builds standalone proof audit records for incomplete evidence', () => {
    const job = makeJob({
      jobId: 'job-standalone-audit',
      caseOrDocketRef: '62-CV-26-8001',
      agencyName: 'Municipal Service Desk',
      agencyTier: 'MUNICIPAL_OPERATIONS',
      targetJurisdiction: 'Saint Paul, MN',
      proof: { method: 'NONE' },
    });

    const record = buildSafeConnectProofAuditRecord({
      recordId: 'audit-standalone-1',
      job,
      fromStatus: 'EN_ROUTE',
      toStatus: 'PROOF_SUBMITTED',
      actorRole: 'COURIER',
      actorId: 'courier-44',
      recordedAtIso: '2026-12-05T12:30:00.000Z',
      notes: 'Submitted incomplete proof for review.',
    });

    assert.equal(record.jobId, job.jobId);
    assert.equal(record.fromStatus, 'EN_ROUTE');
    assert.equal(record.toStatus, 'PROOF_SUBMITTED');
    assert.equal(record.verificationMethod, 'NONE');
    assert.equal(record.isCourtCompliantCandidate, false);
    assert.deepEqual(record.missingRequirements, [
      'verification_method',
      'proof_timestamp',
      'courier_or_officer_id',
      'valid_gps_coordinates',
    ]);
  });
});

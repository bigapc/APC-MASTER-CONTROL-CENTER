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
  type SafeConnectUnitId,
  transitionSafeConnectDispatchStatus,
  type SafeConnectDispatchJob,
  type SafeConnectDispatchStatus,
  type SafeConnectProofEvidence,
} from '../lib/safeconnect/dispatcher-proof-of-service.ts';

const NOW = Date.parse('2026-12-05T08:00:00.000Z');
const FIXED_NOW_MS = Date.parse('2026-12-05T12:00:00.000Z');

function makeJob(
  overrides: Partial<SafeConnectDispatchJob> &
    Pick<SafeConnectDispatchJob, 'jobId'> = { jobId: 'job-default' },
): SafeConnectDispatchJob {
  return {
    unit: 'SAFECONNECT',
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
  it('returns zeroed per-unit counts for an empty queue', () => {
    assert.deepEqual(buildSafeConnectDispatcherQueue([], FIXED_NOW_MS), {
      totalJobs: 0,
      activeDispatchCount: 0,
      needsCorrectionCount: 0,
      verifiedFiledCount: 0,
      courtReadyCount: 0,
      byUnit: {
        SAFECONNECT: 0,
        COMMUNITY_SAFE_CONNECT: 0,
        CSC_2_0: 0,
      },
      items: [],
    });
  });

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
      unit: 'SAFECONNECT',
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
      unit: 'SAFECONNECT',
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

  it('audits valid and incomplete proof independently for each unit', () => {
    const validHandoff = makeJob({
      jobId: 'sc-job-101',
      unit: 'SAFECONNECT',
      caseOrDocketRef: '62-CR-26-1001',
      agencyName: 'Ramsey Probation & Compliance',
      agencyTier: 'PROBATION_AGENCY',
      priority: 'EXPEDITED',
      status: 'PROOF_SUBMITTED',
      dueAtIso: '2026-12-05T18:00:00.000Z',
      proof: {
        method: 'DIRECT_HANDOFF',
        recipientName: 'Jordan Taylor',
        timestampIso: '2026-12-05T11:15:00.000Z',
        officerOrCourierId: 'courier-44',
        gpsCoordinates: {
          latitude: 44.9537,
          longitude: -93.09,
          accuracyMeters: 8,
        },
      },
    });
    const handoffAudit = auditProofOfService(validHandoff);
    assert.equal(handoffAudit.unit, 'SAFECONNECT');
    assert.equal(handoffAudit.isCourtCompliantCandidate, true);
    assert.deepEqual(handoffAudit.missingRequirements, []);
    assert.equal(handoffAudit.recommendedStatus, 'VERIFIED_FILED');

    const invalidPostedNotice = makeJob({
      jobId: 'sc-job-102',
      unit: 'CSC_2_0',
      caseOrDocketRef: '62-CV-26-2044',
      agencyName: 'Metro District Court Compliance',
      agencyTier: 'COURT_COMPLIANCE',
      priority: 'COURT_DEADLINE',
      status: 'PROOF_SUBMITTED',
      dueAtIso: '2026-12-05T14:00:00.000Z',
      proof: {
        method: 'POSTED_NOTICE',
        timestampIso: '   ',
        officerOrCourierId: '',
        gpsCoordinates: {
          latitude: 44.96,
          longitude: -93.08,
          accuracyMeters: 0,
        },
      },
    });
    const noticeAudit = auditProofOfService(invalidPostedNotice);
    assert.equal(noticeAudit.unit, 'CSC_2_0');
    assert.equal(noticeAudit.isCourtCompliantCandidate, false);
    assert.deepEqual(noticeAudit.missingRequirements, [
      'proof_timestamp',
      'courier_or_officer_id',
      'valid_gps_coordinates',
      'photo_evidence_hash_for_posted_notice',
    ]);
    assert.equal(noticeAudit.recommendedStatus, 'NEEDS_CORRECTION');

    const missingMethodCommunityJob = makeJob({
      jobId: 'sc-job-103',
      unit: 'COMMUNITY_SAFE_CONNECT',
      caseOrDocketRef: '62-JV-26-3099',
      agencyName: 'Community Coordination Desk',
      agencyTier: 'MUNICIPAL_OPERATIONS',
      priority: 'ROUTINE',
      status: 'EN_ROUTE',
      dueAtIso: '2026-12-06T12:00:00.000Z',
      proof: { method: 'NONE' },
    });
    const communityAudit = auditProofOfService(missingMethodCommunityJob);
    assert.equal(communityAudit.unit, 'COMMUNITY_SAFE_CONNECT');
    assert.equal(communityAudit.isCourtCompliantCandidate, false);
    assert.ok(communityAudit.missingRequirements.includes('verification_method'));
    assert.equal(communityAudit.recommendedStatus, 'EN_ROUTE');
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
    assert.deepEqual(summary.byUnit, {
      SAFECONNECT: 4,
      COMMUNITY_SAFE_CONNECT: 0,
      CSC_2_0: 0,
    });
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

  it('ranks a mixed-unit queue without collapsing unit identities', () => {
    const overdueCourtDeadline = makeJob({
      jobId: 'sc-job-mixed-202',
      unit: 'SAFECONNECT',
      agencyTier: 'COURT_COMPLIANCE',
      priority: 'COURT_DEADLINE',
      status: 'NEEDS_CORRECTION',
      dueAtIso: '2026-12-05T10:00:00.000Z',
      proof: { method: 'NONE' },
    });
    const withinSixHours = makeJob({
      jobId: 'sc-job-mixed-201',
      unit: 'COMMUNITY_SAFE_CONNECT',
      agencyTier: 'PROBATION_AGENCY',
      priority: 'EXPEDITED',
      status: 'EN_ROUTE',
      dueAtIso: '2026-12-05T16:00:00.000Z',
      proof: completeProof({ method: 'ELECTRONIC_RECEIPT' }),
    });
    const withinTwentyFourHours = makeJob({
      jobId: 'sc-job-mixed-203',
      unit: 'CSC_2_0',
      agencyTier: 'MUNICIPAL_OPERATIONS',
      priority: 'ROUTINE',
      status: 'QUEUED',
      dueAtIso: '2026-12-06T06:00:00.000Z',
      proof: completeProof(),
    });
    const verifiedFiled = makeJob({
      jobId: 'sc-job-mixed-204',
      unit: 'SAFECONNECT',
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

    assert.deepEqual(summary.byUnit, {
      SAFECONNECT: 2,
      COMMUNITY_SAFE_CONNECT: 1,
      CSC_2_0: 1,
    });
    assert.deepEqual(
      summary.items.map((item) => ({
        jobId: item.job.jobId,
        unit: item.unit,
        urgencyScore: item.urgencyScore,
      })),
      [
        { jobId: 'sc-job-mixed-202', unit: 'SAFECONNECT', urgencyScore: 815 },
        {
          jobId: 'sc-job-mixed-201',
          unit: 'COMMUNITY_SAFE_CONNECT',
          urgencyScore: 470,
        },
        { jobId: 'sc-job-mixed-204', unit: 'SAFECONNECT', urgencyScore: 295 },
        { jobId: 'sc-job-mixed-203', unit: 'CSC_2_0', urgencyScore: 185 },
      ],
    );
    assert.ok(
      summary.items.every((item) => item.unit === item.job.unit),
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
    assert.ok(
      summary.items.every((item) => item.unit === item.job.unit),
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
        unit: 'SAFECONNECT',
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
        unit: 'SAFECONNECT',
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

  it('filters, tallies, and groups jobs by SafeConnect unit', () => {
    const jobs: readonly SafeConnectDispatchJob[] = [
      makeJob({
        jobId: 'job-unit-sc-1',
        unit: 'SAFECONNECT',
        agencyName: 'Shared Agency',
        assignedOfficerOrDispatcher: 'dispatcher-shared',
        proof: completeProof(),
      }),
      makeJob({
        jobId: 'job-unit-sc-2',
        unit: 'SAFECONNECT',
        agencyName: 'Shared Agency',
        assignedOfficerOrDispatcher: 'dispatcher-shared',
        status: 'NEEDS_CORRECTION',
        proof: { method: 'NONE' },
      }),
      makeJob({
        jobId: 'job-unit-community',
        unit: 'COMMUNITY_SAFE_CONNECT',
        agencyName: 'Shared Agency',
        assignedOfficerOrDispatcher: 'dispatcher-shared',
        status: 'VERIFIED_FILED',
        proof: completeProof(),
      }),
      makeJob({
        jobId: 'job-unit-csc-1',
        unit: 'CSC_2_0',
        agencyName: 'Shared Agency',
        assignedOfficerOrDispatcher: 'dispatcher-shared',
        status: 'EN_ROUTE',
        proof: completeProof(),
      }),
      makeJob({
        jobId: 'job-unit-csc-2',
        unit: 'CSC_2_0',
        agencyName: 'Shared Agency',
        assignedOfficerOrDispatcher: 'dispatcher-shared',
        status: 'PROOF_SUBMITTED',
        proof: completeProof(),
      }),
    ];
    const summary = buildSafeConnectDispatcherQueue(jobs, FIXED_NOW_MS);

    assert.equal(summary.totalJobs, 5);
    assert.deepEqual(summary.byUnit, {
      SAFECONNECT: 2,
      COMMUNITY_SAFE_CONNECT: 1,
      CSC_2_0: 2,
    });
    assert.ok(
      summary.items.every(
        (item) =>
          item.unit === item.job.unit && item.unit === item.proofAudit.unit,
      ),
    );
    assert.equal(
      auditProofOfService(jobs[2]!).unit,
      'COMMUNITY_SAFE_CONNECT',
    );

    const expectedJobIdsByUnit: Readonly<Record<SafeConnectUnitId, readonly string[]>> = {
      SAFECONNECT: ['job-unit-sc-1', 'job-unit-sc-2'],
      COMMUNITY_SAFE_CONNECT: ['job-unit-community'],
      CSC_2_0: ['job-unit-csc-1', 'job-unit-csc-2'],
    };
    for (const unit of [
      'SAFECONNECT',
      'COMMUNITY_SAFE_CONNECT',
      'CSC_2_0',
    ] as const) {
      const filtered = filterSafeConnectDispatchJobs(jobs, { unit });
      assert.deepEqual(
        filtered.map((job) => job.jobId),
        expectedJobIdsByUnit[unit],
      );
      assert.ok(filtered.every((job) => job.unit === unit));
    }

    assert.deepEqual(
      summary.items.map((item) => item.job.jobId).sort(),
      jobs.map((job) => job.jobId).sort(),
    );

    const workload = buildSafeConnectAgencyOfficerWorkloadSummary(jobs);
    assert.equal(workload.totalPairs, 3);
    assert.equal(workload.totalJobs, 5);
    assert.deepEqual(
      workload.rows.map((row) => [row.unit, row.totalJobs]),
      [
        ['COMMUNITY_SAFE_CONNECT', 1],
        ['CSC_2_0', 2],
        ['SAFECONNECT', 2],
      ],
    );
    assert.ok(
      workload.rows.every((row) => row.agencyName === 'Shared Agency'),
    );
  });

  it('enforces SafeConnect unit identifiers at the compile-time domain boundary', () => {
    const validJob = makeJob({ jobId: 'job-unit-contract' });
    const { unit: extractedUnit, ...jobWithoutUnit } = validJob;
    assert.equal(extractedUnit, 'SAFECONNECT');

    // @ts-expect-error The unit is required by SafeConnectDispatchJob.
    const missingUnitJob: SafeConnectDispatchJob = jobWithoutUnit;
    const invalidUnit = {
      ...validJob,
      unit: 'SAFE_CONNECT' as const,
    };
    // @ts-expect-error Unit values must be one of the three declared identifiers.
    const invalidUnitJob: SafeConnectDispatchJob = invalidUnit;

    assert.equal(missingUnitJob.jobId, validJob.jobId);
    assert.equal(invalidUnitJob.unit, 'SAFE_CONNECT');
  });

  it('validates dispatch transitions and requires complete proof before filing', () => {
    const queuedIncomplete = makeJob({
      jobId: 'job-transition-incomplete',
      status: 'QUEUED',
      proof: { method: 'NONE' },
    });

    it('checks every declared status transition against the existing transition contract', () => {
      const allowedTransitions: Readonly<
        Record<SafeConnectDispatchStatus, readonly SafeConnectDispatchStatus[]>
      > = {
        QUEUED: ['EN_ROUTE', 'PROOF_SUBMITTED', 'NEEDS_CORRECTION'],
        EN_ROUTE: ['PROOF_SUBMITTED', 'NEEDS_CORRECTION', 'QUEUED'],
        PROOF_SUBMITTED: ['VERIFIED_FILED', 'NEEDS_CORRECTION', 'EN_ROUTE'],
        NEEDS_CORRECTION: ['PROOF_SUBMITTED', 'EN_ROUTE', 'VERIFIED_FILED'],
        VERIFIED_FILED: ['NEEDS_CORRECTION'],
      };
      const statuses: readonly SafeConnectDispatchStatus[] = [
        'QUEUED',
        'EN_ROUTE',
        'PROOF_SUBMITTED',
        'NEEDS_CORRECTION',
        'VERIFIED_FILED',
      ];
      const units: readonly SafeConnectUnitId[] = [
        'SAFECONNECT',
        'COMMUNITY_SAFE_CONNECT',
        'CSC_2_0',
      ];

      for (const [statusIndex, fromStatus] of statuses.entries()) {
        for (const [targetIndex, toStatus] of statuses.entries()) {
          const unit = units[(statusIndex + targetIndex) % units.length]!;
          const job = makeJob({
            jobId: `job-transition-${fromStatus}-${toStatus}`,
            unit,
            status: fromStatus,
            proof: completeProof(),
          });
          const expectedAllowed =
            allowedTransitions[fromStatus].includes(toStatus);
          const validation = canTransitionSafeConnectDispatchStatus(
            job,
            toStatus,
          );

          assert.equal(
            validation.allowed,
            expectedAllowed,
            `${fromStatus} -> ${toStatus}`,
          );
          assert.equal(validation.unit, unit);
          assert.equal(validation.fromStatus, fromStatus);
          assert.equal(validation.toStatus, toStatus);

          const originalJob = structuredClone(job);
          const transition = transitionSafeConnectDispatchStatus(job, toStatus, {
            recordId: `audit-${fromStatus}-${toStatus}`,
            actorRole: 'DISPATCHER',
            actorId: 'dispatcher-matrix',
            recordedAtIso: '2026-12-05T13:00:00.000Z',
            notes: 'Deterministic transition matrix.',
          });

          assert.equal(
            transition.ok,
            expectedAllowed,
            `transition ${fromStatus} -> ${toStatus}`,
          );
          assert.deepEqual(job, originalJob);

          if (transition.ok) {
            assert.equal(transition.job.status, toStatus);
            assert.equal(transition.job.unit, unit);
            assert.equal(transition.auditRecord.unit, unit);
            assert.equal(transition.auditRecord.fromStatus, fromStatus);
            assert.equal(transition.auditRecord.toStatus, toStatus);
            assert.equal(
              'autoDispatchAllowed' in transition.auditRecord,
              false,
            );
            assert.equal('autoExecuted' in transition, false);
          } else {
            assert.equal(transition.validation.unit, unit);
            assert.equal('auditRecord' in transition, false);
          }
        }
      }
    });

    it('rejects invalid runtime transition values and preserves unit without dispatch side effects', () => {
      const sourceJob = makeJob({
        jobId: 'job-invalid-transition',
        unit: 'CSC_2_0',
        status: 'EN_ROUTE',
        proof: completeProof(),
      });
      const originalJob = structuredClone(sourceJob);
      const invalidTarget = 'NOT_A_STATUS' as SafeConnectDispatchStatus;

      const validation = canTransitionSafeConnectDispatchStatus(
        sourceJob,
        invalidTarget,
      );
      assert.equal(validation.allowed, false);
      assert.equal(validation.unit, 'CSC_2_0');

      const result = transitionSafeConnectDispatchStatus(
        sourceJob,
        invalidTarget,
        {
          recordId: 'audit-invalid-transition',
          actorRole: 'DISPATCHER',
          actorId: 'guard-test',
          recordedAtIso: '2026-12-05T13:10:00.000Z',
          notes: 'Invalid target rejected.',
        },
      );
      assert.equal(result.ok, false);
      if (!result.ok) {
        assert.equal(result.validation.unit, 'CSC_2_0');
        assert.equal('auditRecord' in result, false);
      }
      assert.deepEqual(sourceJob, originalJob);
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
        unit: 'SAFECONNECT',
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
      unit: 'SAFECONNECT',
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
    assert.deepEqual(sourceJob, {
      ...sourceJob,
      status: 'PROOF_SUBMITTED',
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
    assert.equal(record.unit, 'SAFECONNECT');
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

  it('builds unit-specific audit records without mutating or copying unrelated job data', () => {
    const units: readonly SafeConnectUnitId[] = [
      'SAFECONNECT',
      'COMMUNITY_SAFE_CONNECT',
      'CSC_2_0',
    ];
    for (const [index, unit] of units.entries()) {
      const job = makeJob({
        jobId: `job-audit-unit-${index}`,
        unit,
        caseOrDocketRef: `case-${index}`,
        agencyName: `Agency ${index}`,
        assignedOfficerOrDispatcher: `private-dispatcher-${index}`,
        targetJurisdiction: `Jurisdiction ${index}`,
        dueAtIso: `2026-12-0${index + 1}T12:00:00.000Z`,
        status: 'PROOF_SUBMITTED',
        proof:
          index === 1
            ? { method: 'POSTED_NOTICE', timestampIso: ' ' }
            : completeProof(),
      });
      const frozenJob: SafeConnectDispatchJob = Object.freeze({
        ...job,
        proof: Object.freeze({ ...job.proof }),
      });
      const snapshot = structuredClone(frozenJob);
      const proofAudit = auditProofOfService(frozenJob);
      const record = buildSafeConnectProofAuditRecord({
        recordId: `audit-unit-${index}`,
        job: frozenJob,
        fromStatus: 'EN_ROUTE',
        toStatus: 'PROOF_SUBMITTED',
        actorRole: 'COMPLIANCE_AUDITOR',
        actorId: `auditor-${index}`,
        recordedAtIso: `2026-12-05T14:0${index}:00.000Z`,
        notes: `Proof audit for ${unit}.`,
      });

      assert.equal(record.unit, unit);
      assert.equal(record.jobId, frozenJob.jobId);
      assert.equal(record.caseOrDocketRef, frozenJob.caseOrDocketRef);
      assert.equal(record.agencyName, frozenJob.agencyName);
      assert.equal(record.agencyTier, frozenJob.agencyTier);
      assert.equal(record.targetJurisdiction, frozenJob.targetJurisdiction);
      assert.equal(record.fromStatus, 'EN_ROUTE');
      assert.equal(record.toStatus, 'PROOF_SUBMITTED');
      assert.equal(record.recordedAtIso, `2026-12-05T14:0${index}:00.000Z`);
      assert.equal(
        record.isCourtCompliantCandidate,
        proofAudit.isCourtCompliantCandidate,
      );
      assert.deepEqual(record.missingRequirements, proofAudit.missingRequirements);
      assert.notStrictEqual(
        record.missingRequirements,
        proofAudit.missingRequirements,
      );
      assert.deepEqual(frozenJob, snapshot);

      assert.deepEqual(Object.keys(record).sort(), [
        'actorId',
        'actorRole',
        'agencyName',
        'agencyTier',
        'caseOrDocketRef',
        'fromStatus',
        'isCourtCompliantCandidate',
        'jobId',
        'missingRequirements',
        'notes',
        'recordId',
        'recordedAtIso',
        'targetJurisdiction',
        'toStatus',
        'unit',
        'verificationMethod',
      ]);
      assert.equal('assignedOfficerOrDispatcher' in record, false);
      assert.equal('dueAtIso' in record, false);
      assert.equal('recipientName' in record, false);
      assert.equal('autoDispatchAllowed' in record, false);
    }

    const methodSpecificPostedNotice = makeJob({
      jobId: 'job-audit-posted-missing-photo',
      unit: 'COMMUNITY_SAFE_CONNECT',
      status: 'PROOF_SUBMITTED',
      proof: {
        ...completeProof({
          method: 'POSTED_NOTICE',
          recipientName: undefined,
          photoHash: undefined,
        }),
      },
    });
    const postedRecord = buildSafeConnectProofAuditRecord({
      recordId: 'audit-posted-missing-photo',
      job: methodSpecificPostedNotice,
      fromStatus: 'EN_ROUTE',
      toStatus: 'PROOF_SUBMITTED',
      actorRole: 'COURIER',
      actorId: 'courier-posted',
      recordedAtIso: '2026-12-05T14:30:00.000Z',
      notes: 'Posted notice needs a photo evidence hash.',
    });
    assert.equal(postedRecord.unit, 'COMMUNITY_SAFE_CONNECT');
    assert.deepEqual(postedRecord.missingRequirements, [
      'photo_evidence_hash_for_posted_notice',
    ]);
  });
});

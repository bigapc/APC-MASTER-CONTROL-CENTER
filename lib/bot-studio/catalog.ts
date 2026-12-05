export type CompanionId = 'LHM' | 'HERMES' | 'MISSION_INTELLIGENCE';
export type LifecycleStatus = 'DRAFT' | 'REVIEW' | 'APPROVED';
export type ConnectionStatus = 'NOT_CONNECTED' | 'SANDBOX' | 'CONNECTED';

export type AccessClassification =
  | 'public_approved'
  | 'leadership_restricted'
  | 'operator_scoped'
  | 'academy_certified'
  | 'partner_approved'
  | 'internal_staff'
  | 'franchise_approved';

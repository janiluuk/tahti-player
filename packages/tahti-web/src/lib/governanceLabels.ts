import type { TFunction } from '@tahti-player/i18n';

const MEETING_TYPE_KEYS = {
  GENERAL: 'governance:governanceLabels.typeGeneral',
  EXTRAORDINARY_GENERAL: 'governance:governanceLabels.typeExtraordinary',
  BOARD: 'governance:governanceLabels.typeBoard',
} as const;

const MEETING_STATE_KEYS = {
  DRAFT: 'governance:governanceLabels.stateDraft',
  SCHEDULED: 'governance:governanceLabels.stateScheduled',
  HELD: 'governance:governanceLabels.stateHeld',
  MINUTES_DRAFT: 'governance:governanceLabels.stateMinutesDraft',
  APPROVED: 'governance:governanceLabels.stateApproved',
  CANCELLED: 'governance:governanceLabels.stateCancelled',
} as const;

const VOTE_CHOICE_KEYS = {
  YES: 'governance:governanceLabels.voteYes',
  NO: 'governance:governanceLabels.voteNo',
  ABSTAIN: 'governance:governanceLabels.voteAbstain',
} as const;

const MOTION_STATE_KEYS = {
  DRAFT: 'governance:governanceLabels.motionStateDraft',
  OPEN: 'governance:governanceLabels.motionStateOpen',
  CLOSED: 'governance:governanceLabels.motionStateClosed',
  CANCELLED: 'governance:governanceLabels.motionStateCancelled',
} as const;

const ATTENDANCE_STATUS_KEYS = {
  PRESENT: 'governance:governanceLabels.attendancePresent',
  ABSENT: 'governance:governanceLabels.attendanceAbsent',
  EXCUSED: 'governance:governanceLabels.attendanceExcused',
} as const;

function sentenceCase(value: string): string {
  const words = value.replace(/_/g, ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

type GovernanceT = TFunction<readonly ['web', 'governance']>;

export function meetingTypeLabel(type: string, t: GovernanceT): string {
  const key = MEETING_TYPE_KEYS[type as keyof typeof MEETING_TYPE_KEYS];
  return key ? t(key) : sentenceCase(type);
}

export function meetingStateLabel(state: string, t: GovernanceT): string {
  const key = MEETING_STATE_KEYS[state as keyof typeof MEETING_STATE_KEYS];
  return key ? t(key) : sentenceCase(state);
}

export function voteChoiceLabel(choice: string, t: GovernanceT): string {
  const key = VOTE_CHOICE_KEYS[choice as keyof typeof VOTE_CHOICE_KEYS];
  return key ? t(key) : sentenceCase(choice);
}

export function motionStateLabel(state: string, t: GovernanceT): string {
  const key = MOTION_STATE_KEYS[state as keyof typeof MOTION_STATE_KEYS];
  return key ? t(key) : sentenceCase(state);
}

export function attendanceStatusLabel(status: string, t: GovernanceT): string {
  const key =
    ATTENDANCE_STATUS_KEYS[status as keyof typeof ATTENDANCE_STATUS_KEYS];
  return key ? t(key) : sentenceCase(status);
}

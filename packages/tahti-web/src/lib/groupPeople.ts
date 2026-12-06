import type { TFunction } from '@tahti-player/i18n';

export function groupPersonName(person: {
  username: string;
  displayName: string;
}): string {
  const name = person.displayName.trim();
  if (!name || name.includes('@')) {
    return person.username;
  }
  return name;
}

export function groupMembersLabel(count: number, t: TFunction<'web'>): string {
  return t('groupsDirectory.members', { count });
}

export function groupSoundsLabel(count: number, t: TFunction<'web'>): string {
  return t('groupsDirectory.sounds', { count });
}

export function joinPolicyOptions(t: TFunction<'web'>) {
  return [
    { id: 'OPEN' as const, label: t('groupsDirectory.joinOpen') },
    { id: 'REQUEST' as const, label: t('groupsDirectory.joinRequest') },
  ];
}

export function submitPolicyOptions(t: TFunction<'web'>) {
  return [
    { id: 'OPEN' as const, label: t('groupsDirectory.submitOpen') },
    { id: 'APPROVE' as const, label: t('groupsDirectory.submitApprove') },
  ];
}

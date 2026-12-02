import { beforeEach, describe, expect, it } from 'vitest';

import {
  mockApproveSubmission,
  mockCreateGroup,
  mockFetchGroupJoinRequests,
  mockFetchGroupSubmissions,
  mockFetchMyGroups,
  mockFetchPublicGroup,
  mockGroupMembership,
  mockJoinGroup,
  mockResolveJoinRequest,
  mockSubmitGroupSound,
} from './groups-mock';
import { resetMockOverrides } from './mock-overrides';

describe('groups mock store', () => {
  beforeEach(() => {
    resetMockOverrides();
  });

  it('creates a group with a collective playlist slug', () => {
    const group = mockCreateGroup({ name: 'Peak Time Crew' });
    expect(group.slug).toBe('peak-time-crew');
    expect(group.collectionSlug).toBe('group-peak-time-crew');
    expect(group.role).toBe('OWNER');
  });

  it('marks membership after an open submit', () => {
    const group = mockCreateGroup({
      name: 'Open Floor',
      submitPolicy: 'OPEN',
    });
    const submitted = mockSubmitGroupSound(group.slug, 'sound-1');
    expect(submitted).toMatchObject({ ok: true, added: true });
    const membership = mockGroupMembership('sound-1');
    expect(membership.find((row) => row.slug === group.slug)).toMatchObject({
      member: true,
      collectionSlug: group.collectionSlug,
      itemId: `mock-gitem-${group.slug}`,
    });
  });

  it('queues APPROVE submits for plain members', () => {
    const groups = mockFetchMyGroups();
    const approve = groups.find((g) => g.submitPolicy === 'APPROVE');
    expect(approve).toBeTruthy();
    expect(mockSubmitGroupSound(approve!.slug, 'sound-2')).toEqual({
      ok: true,
      added: false,
      pending: true,
      itemId: null,
    });
    expect(
      mockGroupMembership('sound-2').find((row) => row.slug === approve!.slug),
    ).toMatchObject({ member: false, submissionPending: true });
  });

  it('adds the viewer to the members of an open group they join', () => {
    expect(mockJoinGroup('ambient-lab')).toEqual({
      ok: true,
      joined: true,
      pending: false,
    });
    const detail = mockFetchPublicGroup('ambient-lab');
    expect(detail?.viewer.role).toBe('MEMBER');
    expect(detail?.members.map((m) => m.username)).toContain('demo');
  });

  it('approving a join request adds the member and clears the request', () => {
    const [request] = mockFetchGroupJoinRequests('trance-mixes');
    expect(request?.user.username).toBe('nova');
    const before = mockFetchPublicGroup('trance-mixes')!.memberCount;
    mockResolveJoinRequest('trance-mixes', request!.id, 'APPROVE');
    expect(mockFetchGroupJoinRequests('trance-mixes')).toEqual([]);
    const detail = mockFetchPublicGroup('trance-mixes')!;
    expect(detail.memberCount).toBe(before + 1);
    expect(detail.members.map((m) => m.username)).toContain('nova');
  });

  it('approving a submission adds it to the collective playlist', () => {
    const [submission] = mockFetchGroupSubmissions('trance-mixes');
    expect(submission?.submittedBy.username).toBe('luna');
    const before = mockFetchPublicGroup('trance-mixes')!.itemCount;
    mockApproveSubmission('trance-mixes', submission!.id);
    expect(mockFetchGroupSubmissions('trance-mixes')).toEqual([]);
    expect(mockFetchPublicGroup('trance-mixes')!.itemCount).toBe(before + 1);
  });

  it('exposes createdBy on the public group detail', () => {
    const detail = mockFetchPublicGroup('trance-mixes');
    expect(detail?.createdBy.username).toBe('demo');
    expect(detail?.collectionSlug).toBe('group-trance-mixes');
  });
});

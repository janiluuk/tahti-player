import { useRouterState } from '@tanstack/react-router';
import { CheckIcon, XIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  EditIconButton,
  Textarea,
  Tooltip,
} from '@tahti-player/ui';

import { downloadMapCommentsCsv } from '../lib/mapCommentsCsv';
import { mapPageTargetForPath } from '../lib/mapPageTarget';
import { useLayoutStore } from '../stores/layoutStore';
import { useMapNotesStore, type MapComment } from '../stores/mapNotesStore';
import { usePageCommentsRailStore } from '../stores/pageCommentsRailStore';
import { ListingDate } from './ListingDate';
import { MapCommentForm } from './MapCommentForm';
import { PageEmpty } from './PageStates';

function PageCommentRow({ comment }: { comment: MapComment }) {
  const { t } = useTranslation(['web', 'admin']);
  const updateComment = useMapNotesStore((s) => s.updateComment);
  const resolveComment = useMapNotesStore((s) => s.resolveComment);
  const unresolveComment = useMapNotesStore((s) => s.unresolveComment);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.text);
  const resolved = Boolean(comment.resolvedAt);

  return (
    <li
      className={`border-border rounded-md border px-2 py-2 text-sm ${
        resolved ? 'opacity-70' : ''
      }`}
    >
      <div className="mb-1 flex flex-wrap items-center gap-1.5">
        <Badge variant="pill" color={resolved ? 'green' : 'orange'}>
          {resolved
            ? t('admin:adminPageCommentsPanelStates.resolved')
            : t('admin:adminPageCommentsPanelStates.open')}
        </Badge>
        <ListingDate
          value={comment.submittedAt}
          className="text-foreground-secondary text-[10px] tracking-wide uppercase"
        />
      </div>
      {editing ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (updateComment(comment.id, draft)) {
              setEditing(false);
              toast.success(i18n.t('web:toasts.commentUpdated'));
            }
          }}
        >
          <Textarea
            tone="secondary"
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label={t('admin:adminPageCommentsPanel.editPageComment')}
            className="min-h-[4rem] text-sm"
            submitOnModEnter
          />
          <div className="flex flex-wrap gap-1">
            <Button size="sm" type="submit" disabled={!draft.trim()}>
              {t('admin:adminPageCommentsPanel.save')}
            </Button>
            <Button
              size="sm"
              variant="text"
              onClick={() => {
                setDraft(comment.text);
                setEditing(false);
              }}
            >
              {t('admin:adminPageCommentsPanel.cancel')}
            </Button>
          </div>
        </form>
      ) : (
        <p className="whitespace-pre-wrap">{comment.text}</p>
      )}
      {!editing ? (
        <div className="mt-2 flex flex-wrap gap-1">
          <EditIconButton
            label={t('admin:adminPageCommentsPanel.editComment')}
            variant="text"
            onClick={() => {
              setDraft(comment.text);
              setEditing(true);
            }}
          />
          {resolved ? (
            <Button
              size="sm"
              variant="text"
              onClick={() => unresolveComment(comment.id)}
            >
              {t('admin:adminPageCommentsPanel.reopen')}
            </Button>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                resolveComment(comment.id);
                toast.success(i18n.t('web:toasts.commentResolved'));
              }}
            >
              <CheckIcon size={12} aria-hidden className="mr-1" />
              {t('admin:adminPageCommentsPanel.resolve')}
            </Button>
          )}
        </div>
      ) : null}
    </li>
  );
}

/** Board-only right-rail panel: same map-notes store as the Tahti atlas. */
export function AdminPageCommentsPanel() {
  const { t } = useTranslation(['web', 'admin']);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const target = useMemo(() => mapPageTargetForPath(pathname), [pathname]);
  const comments = useMapNotesStore((s) => s.comments);
  const closePanel = usePageCommentsRailStore((s) => s.close);
  const setRightCollapsed = useLayoutStore((s) => s.setRightCollapsed);

  const forPage = comments.filter(
    (c) =>
      (c.kind === target.kind && c.targetId === target.targetId) ||
      (target.mapCase &&
        (c.kind === 'case' || c.kind === 'flow') &&
        c.targetId === target.mapCase.id),
  );
  const openCount = forPage.filter((c) => !c.resolvedAt).length;

  return (
    <div
      className="flex h-full min-h-0 flex-col gap-3"
      data-testid="admin-page-comments"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-foreground truncate text-sm font-semibold">
            {target.title}
          </p>
          <p className="text-foreground-secondary font-mono text-[11px] break-all">
            {pathname}
          </p>
          <p className="text-foreground-secondary mt-1 text-[11px]">
            Same store as Tahti atlas · {forPage.length} here · {openCount} open
          </p>
        </div>
        <Tooltip
          content={t('admin:adminPageCommentsPanel.closePageComments')}
          side="top"
        >
          <Button
            size="icon-sm"
            variant="text"
            aria-label={t('admin:adminPageCommentsPanel.closePageComments')}
            onClick={() => {
              closePanel();
              setRightCollapsed(false);
            }}
          >
            <XIcon size={16} aria-hidden />
          </Button>
        </Tooltip>
      </div>

      <MapCommentForm
        kind={target.kind}
        targetId={target.targetId}
        title={target.title}
        label={t('admin:adminPageCommentsPanel.newComment')}
        placeholder={t('admin:adminPageCommentsPanel.whatNeedsFixingOnThis')}
        className="flex flex-col gap-2"
      />

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={comments.length === 0}
          onClick={() => downloadMapCommentsCsv(comments)}
        >
          {t('admin:adminPageCommentsPanel.exportAllCsv')}
        </Button>
      </div>

      {forPage.length === 0 ? (
        <PageEmpty
          title={t('empties.noCommentsForThisPageYet')}
          description={t('empties.savedNotesAlsoAppearUnderSaved')}
        />
      ) : (
        <ul className="tahti-hide-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
          {forPage.map((c) => (
            <PageCommentRow key={c.id} comment={c} />
          ))}
        </ul>
      )}
    </div>
  );
}

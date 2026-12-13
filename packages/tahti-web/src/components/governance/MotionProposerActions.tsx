import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  EditIconButton,
  InlineError,
  Input,
  Textarea,
} from '@tahti-player/ui';

import {
  editMotionDraft,
  withdrawMotionDraft,
} from '../../api/governance-drafts';
import type { GovernanceMotion } from '../../api/types';
import { isMotionProposer } from '../../lib/motionProposer';
import { useAuthStore } from '../../stores/authStore';
import { ConfirmDialog } from '../ConfirmDialog';

function savedMessage(secondsCleared: number): string {
  if (secondsCleared === 0) {
    return i18n.t('governance:motionDraftSaved.saved');
  }
  return secondsCleared === 1
    ? i18n.t('governance:motionDraftSaved.clearedOne')
    : i18n.t('governance:motionDraftSaved.clearedMany', {
        count: secondsCleared,
      });
}

export function MotionProposerActions({
  motion,
  description,
  onChanged,
}: {
  motion: GovernanceMotion;
  description?: string;
  onChanged: () => void;
}) {
  const { t } = useTranslation(['web', 'governance']);
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(motion.title);
  const [text, setText] = useState(description ?? '');

  if (motion.state !== 'DRAFT' || !isMotionProposer(motion, user)) {
    return null;
  }

  const withdraw = () => {
    setConfirming(false);
    setBusy(true);
    setError(null);
    void withdrawMotionDraft(motion.id).then((result) => {
      setBusy(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onChanged();
      void navigate({ to: '/governance' });
    });
  };

  const save = () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    void editMotionDraft(motion.id, {
      title: title.trim(),
      description: text.trim(),
    }).then((result) => {
      setBusy(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setEditing(false);
      setNotice(savedMessage(result.secondsCleared));
      onChanged();
    });
  };

  if (editing) {
    return (
      <form
        className="mt-3 flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label={t('governance:motionProposer.draftTitle')}
          maxLength={200}
        />
        <Textarea
          submitOnModEnter
          tone="secondary"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          maxLength={10000}
          aria-label={t('governance:motionProposer.draftText')}
          className="text-sm"
        />
        {(motion.secondCount ?? 0) > 0 && (
          <p className="text-foreground-secondary text-xs">
            {t('governance:motionProposer.changingTheTextClearsThe')}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={busy || !title.trim() || !text.trim()}
            type="submit"
          >
            {t('governance:motionProposer.saveDraft')}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => setEditing(false)}
          >
            {t('governance:motionProposer.cancel')}
          </Button>
        </div>
        {error && <InlineError textSize="xs">{error}</InlineError>}
      </form>
    );
  }

  return (
    <div className="mt-3 flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-foreground-secondary text-xs">
          {t('governance:motionProposer.youProposedThisDraft')}
        </span>
        {description !== undefined && (
          <EditIconButton
            label={t('governance:motionProposer.editDraft')}
            disabled={busy}
            onClick={() => {
              setTitle(motion.title);
              setText(description);
              setNotice(null);
              setEditing(true);
            }}
          />
        )}
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => setConfirming(true)}
        >
          {t('governance:motionProposer.withdrawDraft')}
        </Button>
      </div>
      {notice && (
        <p role="status" className="text-foreground-secondary text-xs">
          {notice}
        </p>
      )}
      {error && <InlineError textSize="xs">{error}</InlineError>}
      <ConfirmDialog
        destructive
        isOpen={confirming}
        title={t('governance:motionProposer.withdrawThisMotion')}
        description={t('governance:motionProposer.theDraftItsDiscussionAnd')}
        confirmLabel={t('governance:motionProposer.withdraw')}
        onCancel={() => setConfirming(false)}
        onConfirm={withdraw}
      />
    </div>
  );
}

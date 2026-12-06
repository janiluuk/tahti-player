import { Link } from '@tanstack/react-router';
import { PlusIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  EditIconButton,
  InlineError,
  Input,
  Textarea,
  Toggle,
} from '@tahti-player/ui';

import {
  createDiscussionTopic,
  fetchDiscussionTopics,
  updateDiscussionTopic,
  type DiscussionTopic,
  type UpdateDiscussionTopicInput,
} from '../../../../api/governance-discussions';
import {
  PageEmpty,
  PageError,
  PageLoading,
} from '../../../../components/PageStates';
import { StudioPanel } from '../../../../components/StudioPanel';
import { adminT } from '../../../../lib/webT';

function NewTopicForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = title.trim().length >= 3 && body.trim().length > 0;

  const submit = async () => {
    setBusy(true);
    setError(null);
    const result = await createDiscussionTopic({
      title: title.trim(),
      body: body.trim(),
      pinned,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    toast.success(i18n.t('admin:toasts.topicOpened'));
    setTitle('');
    setBody('');
    setPinned(false);
    onClose();
    onCreated();
  };

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <Input
        label={t('admin:adminDiscussions.title')}
        value={title}
        maxLength={160}
        onChange={(event) => setTitle(event.target.value)}
        required
      />
      <Textarea
        label={t('admin:adminDiscussions.whatShouldMembersTalkAbout')}
        submitOnModEnter
        value={body}
        maxLength={10000}
        rows={5}
        onChange={(event) => setBody(event.target.value)}
      />
      <Toggle
        label={t('admin:adminDiscussions.pinToTheTop')}
        checked={pinned}
        onChange={setPinned}
      />
      {error ? <InlineError>{error}</InlineError> : null}
      <p className="text-foreground-secondary text-xs">
        {t('admin:adminDiscussions.everyMemberGetsANotification')}
      </p>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy || !canSubmit}>
          {busy
            ? t('admin:discussionsAdminPanelStates.opening')
            : t('admin:discussionsAdminPanelStates.openTopic')}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="text"
          onClick={() => onClose()}
        >
          {t('admin:adminDiscussions.cancel')}
        </Button>
      </div>
    </form>
  );
}

function EditTopicForm({
  topic,
  onDone,
}: {
  topic: DiscussionTopic;
  onDone: (saved: boolean) => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const [title, setTitle] = useState(topic.title);
  const [body, setBody] = useState(topic.body);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const changed = title.trim() !== topic.title || body.trim() !== topic.body;
  const valid = title.trim().length >= 3 && body.trim().length > 0;

  const save = async () => {
    setBusy(true);
    setError(null);
    const result = await updateDiscussionTopic(topic.id, {
      title: title.trim(),
      body: body.trim(),
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    toast.success(i18n.t('admin:toasts.topicUpdated'));
    onDone(true);
  };

  return (
    <form
      className="flex w-full flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <Input
        label={t('admin:adminDiscussions.title')}
        value={title}
        maxLength={160}
        onChange={(event) => setTitle(event.target.value)}
        required
      />
      <Textarea
        label={t('admin:adminDiscussions.topicText')}
        submitOnModEnter
        value={body}
        maxLength={10000}
        rows={5}
        onChange={(event) => setBody(event.target.value)}
      />
      {error ? <InlineError>{error}</InlineError> : null}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy || !changed || !valid}>
          {busy
            ? t('admin:discussionsAdminPanelStates.saving')
            : t('admin:discussionsAdminPanelStates.save')}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="text"
          onClick={() => onDone(false)}
        >
          {t('admin:adminDiscussions.cancel')}
        </Button>
      </div>
    </form>
  );
}

function TopicRow({
  topic,
  onChanged,
}: {
  topic: DiscussionTopic;
  onChanged: () => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);

  const update = async (input: UpdateDiscussionTopicInput, done: string) => {
    setBusy(true);
    const result = await updateDiscussionTopic(topic.id, input);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(done);
    onChanged();
  };

  if (editing) {
    return (
      <li className="py-2">
        <EditTopicForm
          topic={topic}
          onDone={(saved) => {
            setEditing(false);
            if (saved) {
              onChanged();
            }
          }}
        />
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <div className="flex min-w-0 flex-col">
        <Link
          to="/governance/discussions/$id"
          params={{ id: topic.id }}
          className="font-medium hover:underline"
        >
          {topic.title}
        </Link>
        <span className="text-foreground-secondary flex flex-wrap items-center gap-2 text-xs">
          {adminT()('admin:governanceErrors30i.replyCount', {
            count: topic.postCount,
          })}
          {topic.pinned ? (
            <Badge variant="pill" color="yellow">
              {t('admin:adminDiscussions.pinned')}
            </Badge>
          ) : null}
          <Badge
            variant="pill"
            color={topic.status === 'OPEN' ? 'green' : 'secondary'}
          >
            {topic.status === 'OPEN'
              ? t('admin:discussionsAdminPanelStates.open')
              : t('admin:discussionsAdminPanelStates.closed')}
          </Badge>
        </span>
      </div>
      <div className="flex gap-2">
        <EditIconButton
          label={t('admin:discussionsAdminPanelLabels.editTitle', {
            title: topic.title,
          })}
          variant="text"
          disabled={busy}
          onClick={() => setEditing(true)}
        />
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() =>
            void update(
              { pinned: !topic.pinned },
              topic.pinned
                ? t('admin:discussionsAdminPanelStates.topicUnpinned')
                : t('admin:discussionsAdminPanelStates.topicPinned'),
            )
          }
        >
          {topic.pinned
            ? t('admin:discussionsAdminPanelStates.unpin')
            : t('admin:discussionsAdminPanelStates.pin')}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() =>
            void update(
              { status: topic.status === 'OPEN' ? 'CLOSED' : 'OPEN' },
              topic.status === 'OPEN'
                ? t('admin:discussionsAdminPanelStates.topicClosedToRepliesIts')
                : t('admin:discussionsAdminPanelStates.topicReopened'),
            )
          }
        >
          {topic.status === 'OPEN'
            ? t('admin:discussionsAdminPanelStates.close')
            : t('admin:discussionsAdminPanelStates.reopen')}
        </Button>
      </div>
    </li>
  );
}

/** Admin → Governance → Discussions: open topics for members and keep them
 * tidy (pin, close, reopen). */
export function DiscussionsAdminPanel() {
  const { t } = useTranslation(['web', 'admin']);
  const [topics, setTopics] = useState<DiscussionTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const showEmpty = !loading && !loadError && topics.length === 0;

  const load = useCallback(() => {
    void fetchDiscussionTopics().then((result) => {
      setTopics(result.data);
      setLoadError(
        result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
      );
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <StudioPanel
      title={t('admin:adminDiscussions.discussions')}
      description={t('admin:adminDiscussions.topicsMembersCanReplyTo')}
    >
      <div className="flex flex-col gap-4">
        {composing ? (
          <NewTopicForm onClose={() => setComposing(false)} onCreated={load} />
        ) : loading || showEmpty ? null : (
          <div>
            <Button size="sm" onClick={() => setComposing(true)}>
              <PlusIcon size={16} aria-hidden />
              {t('admin:adminGovernance.openTopic')}
            </Button>
          </div>
        )}
        {loading ? (
          <PageLoading label={t('admin:loading.loadingTopics')} />
        ) : loadError && topics.length === 0 ? (
          <PageError
            title={t('admin:loadErrors.couldNotLoadTheTopics')}
            description={loadError}
            onRetry={load}
          />
        ) : topics.length === 0 ? (
          <PageEmpty
            title={t('admin:empties.noTopicsYet')}
            action={
              composing ? undefined : (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setComposing(true)}
                >
                  <PlusIcon size={16} aria-hidden />
                  {t('admin:adminGovernance.openTopic')}
                </Button>
              )
            }
          />
        ) : (
          <ul
            className="divide-border divide-y"
            aria-label={t('admin:adminDiscussions.topics')}
          >
            {topics.map((topic) => (
              <TopicRow key={topic.id} topic={topic} onChanged={load} />
            ))}
          </ul>
        )}
      </div>
    </StudioPanel>
  );
}

import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  GuidelinesBanner,
  resetGuidelinesFirstPaint,
  STICKY_NOTICE_KEY,
} from '@tahti-web/components/GuidelinesBanner';
import { useNotificationInboxStore } from '@tahti-web/stores/notificationInboxStore';
import { useEffect, type ReactNode } from 'react';
import { expect, waitFor, within } from 'storybook/test';

import { toast, Toaster } from '@tahti-player/ui';

import { MOCK_USERS, withMockAuth } from './_lib/decorators';

const NOTICE = {
  id: 'story-guidelines',
  type: 'GUIDELINES',
  actor: null,
  title: 'Community guidelines updated',
  body: 'Acknowledge once you have read the summary.',
  url: 'https://tahti.live/guidelines',
  readAt: null,
  sticky: true,
  createdAt: '2026-11-01T00:00:00.000Z',
};

/**
 * Listen's sticky guidelines notice. A notice cached for this account from
 * an earlier visit shows inline from the first paint; one that only arrives
 * when the inbox loads shows as a sticky toast instead of pushing down the
 * Listen sections that are already on screen.
 */
const meta: Meta<typeof GuidelinesBanner> = {
  title: 'Tahti/Listen/GuidelinesBanner',
  component: GuidelinesBanner,
  parameters: { layout: 'padded' },
  decorators: [withMockAuth(MOCK_USERS.listener)],
};

export default meta;
type Story = StoryObj<typeof meta>;

function ResetInbox({ children }: { children: ReactNode }) {
  useEffect(
    () => () => {
      useNotificationInboxStore.setState({ items: [], loaded: false });
      localStorage.removeItem(STICKY_NOTICE_KEY);
      resetGuidelinesFirstPaint(MOCK_USERS.listener.id);
      toast.dismiss(NOTICE.id);
    },
    [],
  );
  return <>{children}</>;
}

export const RememberedAtFirstPaint: Story = {
  render: () => {
    resetGuidelinesFirstPaint(MOCK_USERS.listener.id);
    useNotificationInboxStore.setState({ items: [], loaded: false });
    localStorage.setItem(
      STICKY_NOTICE_KEY,
      JSON.stringify({
        userId: MOCK_USERS.listener.id,
        id: NOTICE.id,
        title: NOTICE.title,
        body: NOTICE.body,
        url: NOTICE.url,
      }),
    );
    return (
      <ResetInbox>
        <GuidelinesBanner />
        <p className="text-foreground-secondary text-sm">Listen sections</p>
      </ResetInbox>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('guidelines-banner')).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Read guidelines' }),
    ).toBeVisible();
  },
};

export const ArrivesAfterFirstPaint: Story = {
  render: () => {
    resetGuidelinesFirstPaint(MOCK_USERS.listener.id);
    useNotificationInboxStore.setState({ items: [], loaded: false });
    localStorage.removeItem(STICKY_NOTICE_KEY);
    return (
      <ResetInbox>
        <Toaster expand />
        <GuidelinesBanner />
        <p
          className="text-foreground-secondary text-sm"
          data-testid="listen-sections-stand-in"
        >
          Listen sections
        </p>
      </ResetInbox>
    );
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const doc = canvasElement.ownerDocument;
    const sections = await canvas.findByTestId('listen-sections-stand-in', {
      timeout: 10_000,
    });
    const topBefore = sections.getBoundingClientRect().top;

    // Sonner's list outlives a story; clear leftovers before asserting this one.
    toast.dismiss();

    await step('the inbox loads with a sticky notice', async () => {
      useNotificationInboxStore.setState({ items: [NOTICE], loaded: true });
      await waitFor(() => {
        expect(useNotificationInboxStore.getState().loaded).toBe(true);
        expect(useNotificationInboxStore.getState().items).toHaveLength(1);
      });
    });

    await step('it shows as a toast and the content stays put', async () => {
      // Sonner portals to document.body. Use the class from GuidelinesBanner
      // and wait for data-mounted (opacity 1) instead of matching body text
      // among leftover toasts from earlier stories.
      const toastElement = await waitFor(
        () => {
          const live = doc.querySelectorAll<HTMLElement>(
            '.guidelines-sticky-toast[data-sonner-toast][data-mounted="true"]:not([data-removed="true"])',
          );
          const element = live[live.length - 1] ?? null;
          expect(element).not.toBeNull();
          return element!;
        },
        { timeout: 10_000 },
      );
      const stickyToast = within(toastElement);
      await waitFor(() =>
        expect(stickyToast.getByText(NOTICE.title)).toBeVisible(),
      );
      await waitFor(() =>
        expect(
          stickyToast.getByRole('button', { name: 'Acknowledge' }),
        ).toBeVisible(),
      );
      await expect(
        stickyToast.getByRole('link', { name: 'Read guidelines' }),
      ).toHaveAttribute('href', NOTICE.url);
      await expect(canvas.queryByTestId('guidelines-banner')).toBeNull();
      await expect(sections.getBoundingClientRect().top).toBe(topBefore);
    });
  },
};

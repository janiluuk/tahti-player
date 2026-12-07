import { Link } from '@tanstack/react-router';

import { useAuthStore } from '../../stores/authStore';

const YOUR_CHANNEL = /(your channel)/i;

export function useOwnChannelSlug(): string | null {
  return useAuthStore((s) => s.user?.channel?.slug ?? null);
}

export function mentionsYourChannel(
  notification: { title: string; body?: string | null },
  slug: string | null,
): boolean {
  if (!slug) {
    return false;
  }
  return (
    YOUR_CHANNEL.test(notification.title) ||
    YOUR_CHANNEL.test(notification.body ?? '')
  );
}

export function NotificationChannelText({ text }: { text: string }) {
  const slug = useOwnChannelSlug();
  const parts = text.split(YOUR_CHANNEL);
  if (!slug || parts.length === 1) {
    return <>{text}</>;
  }
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <Link
            key={index}
            to="/channel/$slug"
            params={{ slug }}
            data-testid="notification-your-channel"
            className="text-primary-strong relative z-10 underline underline-offset-2 hover:no-underline"
          >
            {part}
          </Link>
        ) : (
          part
        ),
      )}
    </>
  );
}

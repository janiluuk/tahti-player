// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { RadioNowPlayingOverlay } from './RadioNowPlayingOverlay';

vi.mock('@tahti-player/i18n', async () => {
  const actual =
    await vi.importActual<typeof import('@tahti-player/i18n')>(
      '@tahti-player/i18n',
    );
  return {
    ...actual,
    useTranslation: () => ({
      t: (key: string) => {
        if (key === 'radio.nextLine') {
          return 'Next:';
        }
        if (key === 'broadcastControls.rotation247') {
          return '24/7 rotation';
        }
        return key;
      },
    }),
  };
});

function mockWidths(scrollWidth: number, clientWidth: number) {
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(
    scrollWidth,
  );
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(
    clientWidth,
  );
}

describe('RadioNowPlayingOverlay', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the full title and scrolls when it overflows', () => {
    mockWidths(480, 200);
    const long =
      'A very long radio title that should not stay truncated forever when the panel is narrow';
    render(
      <RadioNowPlayingOverlay
        label="Now playing"
        current={{ title: long, subtitle: 'Northern Lights' }}
        next={null}
      />,
    );

    const title = screen.getByTestId('radio-now-playing-title');
    expect(title).toHaveTextContent(long);
    expect(title).toHaveAttribute('data-marquee', 'scrolling');
    expect(title.querySelector('.tahti-marquee-track')).not.toBeNull();
  });

  it('keeps a short title static', () => {
    mockWidths(100, 200);
    render(
      <RadioNowPlayingOverlay
        label="Now playing"
        current={{ title: 'Short', subtitle: 'Artist' }}
        next={null}
      />,
    );

    const title = screen.getByTestId('radio-now-playing-title');
    expect(title).toHaveTextContent('Short');
    expect(title).toHaveAttribute('data-marquee', 'fits');
    expect(title.querySelector('.tahti-marquee-track')).toBeNull();
  });

  it('names the show on air beside the label', () => {
    mockWidths(100, 200);
    render(
      <RadioNowPlayingOverlay
        label="Now playing"
        current={{ title: 'Slow guitars', subtitle: 'Aino' }}
        next={null}
        show={{ name: 'Mitä täällä tapahtuu', description: 'Mellow evening' }}
      />,
    );
    expect(screen.getByTestId('radio-now-playing-show')).toHaveTextContent(
      'Mitä täällä tapahtuu',
    );
  });
});

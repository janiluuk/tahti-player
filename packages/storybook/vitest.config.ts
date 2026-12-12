import { fileURLToPath } from 'node:url';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// Hooks for scripts/census-plays.mjs and Chromium experiments
// (docs/todo/storybook-play-runner-disconnect.md).
const extraChromiumArgs = (process.env.STORYBOOK_CHROMIUM_ARGS ?? '')
  .split(/\s+/)
  .filter(Boolean);
const chromiumPath = process.env.STORYBOOK_CHROMIUM_PATH || undefined;

// Every story runs as a render smoke test plus its `play` function, in
// headless Chromium.
export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        plugins: [
          storybookTest({
            configDir: fileURLToPath(new URL('./.storybook', import.meta.url)),
          }),
        ],
        test: {
          name: 'storybook',
          // CI runners have a small /dev/shm and ~7GB RAM; with one page per
          // CPU, Chromium's renderer got killed mid-run ("Browser connection
          // was closed"). Use regular memory for shared buffers and cap the
          // number of story files running at once there.
          maxWorkers: process.env.CI ? 2 : undefined,
          retry: process.env.CI ? 1 : 0,
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({
              // Plays click through synthetic events, which never count as a
              // user gesture, so without the autoplay flag an AudioContext
              // stays suspended. The fake capture device (a beeping
              // microphone, permission granted) lets the clip recorder story
              // record for real.
              launchOptions: {
                args: [
                  '--disable-dev-shm-usage',
                  '--autoplay-policy=no-user-gesture-required',
                  '--use-fake-device-for-media-stream',
                  '--use-fake-ui-for-media-stream',
                  ...extraChromiumArgs,
                ],
                executablePath: chromiumPath,
              },
              contextOptions: { reducedMotion: 'reduce' },
            }),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});

import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import svgr from 'vite-plugin-svgr';

import { generateAdvancedThemeCSS } from '../themes/src/advanced/generator';
import pkg from './package.json';
import { pruneDiagnosticsAssets } from './scripts/lib/diagnosticsAssets';
import {
  E2E_MOCK_MODE,
  validateProductionBuildEnvironment,
} from './src/lib/buildPolicy';
import { sandboxDocumentHtml } from './src/lib/disco-widget-sandbox';
import {
  GRUVBOX_THEME,
  GRUVBOX_THEME_ID,
} from './src/plugins/themes/presets-community-claude-to-neon';
import { inlineThemeBoot } from './vite/themeBootInline';

function defaultThemeBootStylePlugin(): Plugin {
  return {
    name: 'tahti-default-theme-boot-style',
    transformIndexHtml: () => [
      {
        tag: 'style',
        attrs: {
          id: 'advanced-theme-boot',
          'data-theme-for': GRUVBOX_THEME_ID,
        },
        children: generateAdvancedThemeCSS(GRUVBOX_THEME),
        injectTo: 'head-prepend',
      },
    ],
  };
}

function inlineThemeBootPlugin(): Plugin {
  return {
    name: 'tahti-inline-theme-boot',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => inlineThemeBoot(html),
    },
  };
}

function diagnosticsAssetsPlugin(diagnostics: boolean): Plugin {
  let outDir = '';
  return {
    name: 'tahti-diagnostics-assets',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const result = pruneDiagnosticsAssets(outDir, diagnostics);
      const removed = (result.removedBytes / 1024 / 1024).toFixed(1);
      const output = (result.outputBytes / 1024 / 1024).toFixed(1);
      if (result.removedBytes > 0) {
        console.log(`pruned ${removed} MiB diagnostics atlas`);
      }
      console.log(`tahti-web output: ${output} MiB`);
    },
  };
}

const commitHash = (() => {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    return 'unknown';
  }
})();

// Commit date of the checked-out HEAD -- the release each deploy is built
// from is tagged `tahti-web@<version>` against this same commit (see
// .github/workflows/deploy-production.yml), so this doubles as
// "when this release was tagged" without needing to fetch tag metadata.
const releaseTagDate = (() => {
  try {
    return execSync('git log -1 --format=%cI').toString().trim();
  } catch {
    return new Date().toISOString();
  }
})();

// Written by the "Apply review" button on /more (ScreenAtlas). Claude Code
// reads this file to see which pages still need changes vs. which are
// approved — see tahti-fit/README.md for the review workflow.
const REVIEW_STATE_PATH = join(
  process.cwd(),
  '../../tahti-fit/review-state.json',
);

/** Dev-only endpoint: POST /__api/apply-review writes the current review
 * state (comments + approvals) to a repo file instead of just localStorage,
 * so it survives outside the browser and Claude Code can act on it. */
function discoWidgetSandboxMiddleware(
  req: { url?: string },
  res: {
    statusCode: number;
    setHeader: (name: string, value: string) => void;
    end: (body: string) => void;
  },
  next: () => void,
) {
  const pathname = req.url?.split('?')[0] ?? '';
  const page = /^\/widget-sandbox\/([0-9a-f]{64})\/?$/.exec(pathname);
  if (!page?.[1]) {
    next();
    return;
  }
  const html = sandboxDocumentHtml(page[1]);
  if (!html) {
    res.statusCode = 404;
    res.end('Not found');
    return;
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src https: data:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'",
  );
  res.end(html);
}

function discoWidgetSandboxPlugin(): Plugin {
  return {
    name: 'disco-widget-sandbox',
    configureServer(server) {
      server.middlewares.use(discoWidgetSandboxMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(discoWidgetSandboxMiddleware);
    },
  };
}

function reviewStateApiPlugin(): Plugin {
  return {
    name: 'tahti-review-state-api',
    configureServer(server) {
      server.middlewares.use('/__api/apply-review', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method not allowed');
          return;
        }
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          try {
            const payload = JSON.parse(body);
            mkdirSync(dirname(REVIEW_STATE_PATH), { recursive: true });
            writeFileSync(
              REVIEW_STATE_PATH,
              `${JSON.stringify(payload, null, 2)}\n`,
              'utf8',
            );
            res.setHeader('Content-Type', 'application/json');
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true, path: REVIEW_STATE_PATH }));
          } catch (err) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
        });
      });
    },
  };
}

const MOCK_MODULE = /[\\/]src[\\/]api[\\/](?:.*[\\/])?mock[^\\/]*\.ts$/;

export default defineConfig(({ command, mode }) => {
  if (process.env.VITEST) {
    // ICU reads the locale once at process start, so it has to be in the
    // environment the test workers are forked with. Tests assert en-US
    // collation and number formatting, as on CI; a Finnish or Estonian
    // shell otherwise sorts and groups differently.
    process.env.LC_ALL = 'en_US.UTF-8';
  }
  const env = loadEnv(mode, process.cwd(), '');
  validateProductionBuildEnvironment(command, env, mode);
  const e2eMock = mode === E2E_MOCK_MODE;
  const buildDiagnostics = env.VITE_ENABLE_DIAGNOSTICS === '1';
  const deployVersion =
    env.VITE_DEPLOY_VERSION ?? new Date().toISOString().replace(/\D/g, '');
  const tahtiApi =
    env.VITE_TAHTI_API_PROXY_TARGET ||
    env.VITE_TAHTI_API_URL ||
    'http://localhost:15011';

  return {
    define: {
      __APP_VERSION__: JSON.stringify(`${pkg.version}+${deployVersion}`),
      __COMMIT_HASH__: JSON.stringify(commitHash),
      // Baked in at build time, not request time — reflects when this
      // bundle was built, which for beta is deploy time (deploy-vimage.sh
      // builds and ships the same dist/ in one step).
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
      __RELEASE_TAG_DATE__: JSON.stringify(releaseTagDate),
    },
    plugins: [
      react(),
      tailwindcss(),
      svgr(),
      reviewStateApiPlugin(),
      discoWidgetSandboxPlugin(),
      defaultThemeBootStylePlugin(),
      inlineThemeBootPlugin(),
      // The journeys only read the /more page text, not the 166 MB atlas
      // screenshots the shards would otherwise download.
      diagnosticsAssetsPlugin(buildDiagnostics && !e2eMock),
    ],
    clearScreen: false,
    build: {
      // A mock bundle never lands in dist/, the directory deploys ship.
      outDir: e2eMock ? 'dist-e2e-mock' : 'dist',
      rollupOptions: {
        treeshake: {
          // Mock fixtures only build data; marking them side-effect free lets
          // a production build drop whatever only `isForceMock()` paths use.
          moduleSideEffects: (id) => !MOCK_MODULE.test(id),
        },
      },
    },
    server: {
      host: process.env.VITE_HOST ?? 'localhost',
      port: 5180,
      strictPort: true,
      proxy: {
        '/tahti-api': {
          target: tahtiApi,
          changeOrigin: true,
          // Production scopes the session cookie to `.tahti.live`; drop the
          // domain so it attaches to the dev origin instead of being rejected.
          cookieDomainRewrite: '',
          rewrite: (path) => path.replace(/^\/tahti-api/, ''),
        },
        '/widget-sandbox/bundle': {
          target: tahtiApi,
          changeOrigin: true,
          rewrite: (path) =>
            path.replace(/^\/widget-sandbox\/bundle/, '/api/v1/addons/bundle'),
        },
      },
    },
    preview: {
      port: 5180,
    },
    test: {
      globals: true,
      clearMocks: true,
      environment: 'jsdom',
      // Node 25+ ships a global localStorage without getItem unless given
      // --localstorage-file; it shadows jsdom's Storage.
      execArgv: ['--no-experimental-webstorage'],
      setupFiles: ['./src/test/setup.ts'],
      // setup.ts resets the DOM, storage, stubs and module registry after each
      // file; see docs/agent/TESTING.md for what can still leak.
      isolate: false,
    },
  };
});

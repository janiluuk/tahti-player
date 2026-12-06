import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  OpsError,
  playerRoot,
  requireOrgScript,
  resolveOrgRoot,
} from '../paths.mjs';
import { runCheckMailDns } from './check-mail-dns.mjs';

export const PROD_READINESS_CHECKS = [
  'minio-cors',
  'minio-dr',
  'app-url',
  'hcaptcha',
  'csrf',
  'mail-dns',
];

/** Related dry checks not in the single prod-readiness report (run separately). */
export const PROD_READINESS_RELATED = [
  'public-cover-migrate (pnpm tahti-ops check public-cover-migrate --dry-run)',
];

function readEnvValue(filePath, key) {
  if (!filePath || !existsSync(filePath)) {
    return null;
  }
  const line = readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .filter((row) => row.startsWith(`${key}=`))
    .at(-1);
  if (!line) {
    return null;
  }
  return line
    .slice(key.length + 1)
    .trim()
    .replace(/^['"]|['"]$/g, '');
}

function resolveStackEnvPath(env = process.env) {
  if (env.STACK_ENV) {
    return resolve(env.STACK_ENV);
  }
  const org = resolveOrgRoot(env);
  const candidates = [
    resolve(org, 'infra/stack.env'),
    '/srv/tahti/infra/stack.env',
    '/srv/tahti/stack.env',
  ];
  return candidates.find((path) => existsSync(path)) ?? candidates[0];
}

export function reportCsrfMode({
  env = process.env,
  stackEnvPath = resolveStackEnvPath(env),
} = {}) {
  const fromEnv = env.CSRF_PROTECTION?.trim();
  const fromFile = readEnvValue(stackEnvPath, 'CSRF_PROTECTION');
  const mode = (fromEnv || fromFile || 'off').toLowerCase();
  const source = fromEnv ? 'env' : fromFile ? stackEnvPath : 'default (unset)';
  const known = mode === 'off' || mode === 'report' || mode === 'enforce';
  return {
    ok: known,
    mode: known ? mode : mode || 'off',
    output: known
      ? `CSRF mode: ${mode} (from ${source})`
      : `CSRF mode: unexpected value ${JSON.stringify(mode)} (from ${source})`,
  };
}

export function reportHcaptchaParity({ env = process.env } = {}) {
  const secret = env.HCAPTCHA_SECRET?.trim() ?? '';
  const sitekey = env.VITE_HCAPTCHA_SITEKEY?.trim() ?? '';
  if (secret && !sitekey) {
    return {
      ok: false,
      output:
        'hCaptcha: HCAPTCHA_SECRET set without VITE_HCAPTCHA_SITEKEY (signup will fail closed)',
    };
  }
  if (secret && sitekey) {
    return {
      ok: true,
      output: 'hCaptcha: secret and site key are both set',
    };
  }
  return {
    ok: true,
    output:
      'hCaptcha: HCAPTCHA_SECRET unset (parity skipped; captcha not enforced)',
  };
}

function runCaptured(program, args, { cwd, env } = {}) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(program, args, {
      cwd,
      env: { ...env, TAHTI_OPS_QUIET: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (error) => {
      reject(new OpsError(`Failed to run ${program}: ${error.message}`));
    });
    child.on('close', (code, signal) => {
      const combined = [stdout.trim(), stderr.trim()]
        .filter(Boolean)
        .join('\n');
      resolvePromise({
        exitCode: signal ? 1 : (code ?? 1),
        output: combined,
      });
    });
  });
}

async function defaultRunOrg(script, args = [], env = process.env) {
  const path = requireOrgScript(script, env);
  return runCaptured('bash', [path, ...args], {
    cwd: resolveOrgRoot(env),
    env,
  });
}

async function defaultRunHcaptchaScript(env = process.env) {
  const script = resolve(
    playerRoot(),
    'packages/tahti-web/scripts/check-hcaptcha-env.mjs',
  );
  if (!existsSync(script)) {
    return null;
  }
  return runCaptured('node', [script], { cwd: playerRoot(), env });
}

/** One report: MinIO CORS/DR, APP_URL apex, hCaptcha parity, CSRF mode, DKIM. */
export async function runCheckProdReadiness({
  dryRun = false,
  env = process.env,
  runMailDns = runCheckMailDns,
  csrf = reportCsrfMode,
  hcaptcha = reportHcaptchaParity,
  runOrg = defaultRunOrg,
  runHcaptchaScript = defaultRunHcaptchaScript,
} = {}) {
  if (dryRun) {
    return {
      exitCode: 0,
      output: `dry-run: check prod-readiness — ${PROD_READINESS_CHECKS.join(', ')}; also ${PROD_READINESS_RELATED.join('; ')}`,
    };
  }

  const sections = [];

  for (const [label, script] of [
    ['minio-cors', 'assert-minio-cors.sh'],
    ['minio-dr', 'assert-minio-dr.sh'],
    ['app-url', 'assert-app-url-apex.sh'],
  ]) {
    try {
      const result = await runOrg(script, [], env);
      const body =
        result.output?.trim() || (result.exitCode === 0 ? 'ok' : 'failed');
      sections.push({
        label,
        ok: result.exitCode === 0,
        output: body
          .split('\n')
          .map((line) => `  ${line}`)
          .join('\n'),
      });
    } catch (error) {
      sections.push({
        label,
        ok: false,
        output: `  ${error.message}`,
      });
    }
  }

  const parity = hcaptcha({ env });
  let captchaOk = parity.ok;
  let captchaBody = parity.output;
  if (parity.ok) {
    try {
      const ran = await runHcaptchaScript(env);
      if (ran) {
        captchaOk = ran.exitCode === 0;
        captchaBody = [parity.output, ran.output?.trim()]
          .filter(Boolean)
          .join('\n');
      }
    } catch (error) {
      captchaOk = false;
      captchaBody = `${parity.output}\n${error.message}`;
    }
  }
  sections.push({
    label: 'hcaptcha',
    ok: captchaOk,
    output: captchaBody
      .split('\n')
      .map((line) => `  ${line}`)
      .join('\n'),
  });

  const csrfReport = csrf({ env });
  sections.push({
    label: 'csrf',
    ok: csrfReport.ok,
    output: `  ${csrfReport.output}`,
  });

  try {
    const mail = await runMailDns({ dryRun: false });
    const body = mail.output?.trim() || (mail.exitCode === 0 ? 'ok' : 'failed');
    sections.push({
      label: 'mail-dns',
      ok: mail.exitCode === 0,
      output: body
        .split('\n')
        .map((line) => `  ${line}`)
        .join('\n'),
    });
  } catch (error) {
    sections.push({
      label: 'mail-dns',
      ok: false,
      output: `  ${error.message}`,
    });
  }

  const failed = sections.filter((section) => !section.ok).length;
  const lines = [
    `Production readiness report (${sections.length - failed} ok, ${failed} failed)`,
    ...sections.flatMap((section) => [
      `${(section.ok ? 'OK' : 'FAIL').padEnd(4)} ${section.label}`,
      section.output,
    ]),
  ];
  return {
    exitCode: failed > 0 ? 1 : 0,
    output: lines.join('\n'),
  };
}

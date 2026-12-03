#!/usr/bin/env node
/**
 * Runs Storybook play tests in ONE Chromium session and samples what the
 * browser holds open over Chrome DevTools while files run: targets by type
 * (pages, workers, service workers), frames and DOM documents, open
 * WebSockets per page, and the browser processes' TCP sockets. Used to chase
 * the session drop in docs/todo/storybook-play-runner-disconnect.md.
 *
 *   node scripts/census-plays.mjs src/tahti-web
 *   options: --port <cdp port> (default 9333), --interval <ms> (default 2000),
 *            --out <csv> (default census.csv in the cwd)
 *   env: STORYBOOK_CHROMIUM_ARGS / STORYBOOK_CHROMIUM_PATH as for vitest.config.ts
 *
 * Exits with vitest's exit code. The CSV has one row per sample, vitest's
 * output goes next to it (`<out>.vitest.log`), and the last lines of stdout
 * summarise peaks and when the connection dropped.
 */
import { execFileSync, spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const packageDir = fileURLToPath(new URL('..', import.meta.url));

function parseArgs(argv) {
  const options = {
    port: 9333,
    interval: 2000,
    out: 'census.csv',
    filters: [],
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--port') {
      options.port = Number(argv[++i]);
    } else if (arg === '--interval') {
      options.interval = Number(argv[++i]);
    } else if (arg === '--out') {
      options.out = argv[++i];
    } else {
      options.filters.push(arg);
    }
  }
  return options;
}

/** One DevTools connection per page target, kept open so WebSocket
 * created/closed events can be counted for the page's whole life. */
class PageWatch {
  constructor(target) {
    this.id = target.id;
    this.openSockets = new Set();
    this.socketsCreated = 0;
    this.nextId = 1;
    this.pending = new Map();
    this.closed = false;
    this.ws = new WebSocket(target.webSocketDebuggerUrl);
    this.ready = new Promise((resolve) => {
      this.ws.addEventListener('open', () => {
        void this.send('Network.enable').catch(() => {});
        void this.send('Performance.enable').catch(() => {});
        resolve();
      });
      this.ws.addEventListener('error', () => resolve());
    });
    this.ws.addEventListener('close', () => {
      this.closed = true;
      for (const { reject } of this.pending.values()) {
        reject(new Error('closed'));
      }
      this.pending.clear();
    });
    this.ws.addEventListener('message', (event) => this.onMessage(event));
  }

  onMessage(event) {
    const message = JSON.parse(String(event.data));
    if (message.id && this.pending.has(message.id)) {
      const { resolve, reject } = this.pending.get(message.id);
      this.pending.delete(message.id);
      if (message.error) {
        reject(new Error(message.error.message));
      } else {
        resolve(message.result);
      }
      return;
    }
    if (message.method === 'Network.webSocketCreated') {
      this.socketsCreated += 1;
      this.openSockets.add(message.params.requestId);
    } else if (message.method === 'Network.webSocketClosed') {
      this.openSockets.delete(message.params.requestId);
    }
  }

  send(method, params = {}) {
    if (this.closed || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error('not open'));
    }
    const id = this.nextId;
    this.nextId += 1;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.delete(id)) {
          reject(new Error('timeout'));
        }
      }, 1500);
    });
  }

  async metrics() {
    try {
      const result = await this.send('Performance.getMetrics');
      return Object.fromEntries(
        result.metrics.map((metric) => [metric.name, metric.value]),
      );
    } catch {
      return {};
    }
  }

  close() {
    this.closed = true;
    this.ws.close();
  }
}

function browserPids(port) {
  let rows;
  try {
    rows = execFileSync('ps', ['-A', '-o', 'pid=,ppid=,command='], {
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    }).split('\n');
  } catch {
    return [];
  }
  const parsed = rows
    .map((row) => /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(row))
    .filter(Boolean)
    .map(([, pid, ppid, command]) => ({ pid, ppid, command }));
  const root = parsed.find((row) =>
    row.command.includes(`--remote-debugging-port=${port}`),
  );
  if (!root) {
    return [];
  }
  const pids = new Set([root.pid]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const row of parsed) {
      if (pids.has(row.ppid) && !pids.has(row.pid)) {
        pids.add(row.pid);
        grew = true;
      }
    }
  }
  return [...pids];
}

function tcpSockets(pids) {
  if (pids.length === 0) {
    return { established: 0, local: 0 };
  }
  let lines = [];
  try {
    lines = execFileSync(
      'lsof',
      ['-nP', '-a', '-iTCP', '-sTCP:ESTABLISHED', '-p', pids.join(',')],
      { encoding: 'utf8' },
    )
      .split('\n')
      .slice(1)
      .filter(Boolean);
  } catch {
    return { established: 0, local: 0 };
  }
  return {
    established: lines.length,
    local: lines.filter((line) =>
      /->(127\.0\.0\.1|\[::1\]|localhost)/.test(line),
    ).length,
  };
}

async function listTargets(port) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/json/list`);
    return await response.json();
  } catch {
    return null;
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const env = {
    ...process.env,
    STORYBOOK_CHROMIUM_ARGS: [
      process.env.STORYBOOK_CHROMIUM_ARGS ?? '',
      `--remote-debugging-port=${options.port}`,
    ]
      .join(' ')
      .trim(),
  };
  const started = Date.now();
  const seconds = () => ((Date.now() - started) / 1000).toFixed(1);
  const filesDone = new Set();
  let droppedAt = null;
  let output = '';

  const child = spawn(
    'pnpm',
    [
      'exec',
      'vitest',
      'run',
      '--project',
      'storybook',
      '--no-file-parallelism',
      '--reporter=verbose',
      ...options.filters,
    ],
    { cwd: packageDir, env },
  );
  const onData = (data) => {
    const text = String(data);
    output += text;
    for (const match of text.matchAll(/(src\/\S+\.stories\.tsx)/g)) {
      filesDone.add(match[1]);
    }
    if (droppedAt === null && /Browser connection was closed/.test(text)) {
      droppedAt = { seconds: seconds(), files: filesDone.size };
    }
  };
  child.stdout.on('data', onData);
  child.stderr.on('data', onData);
  const exited = new Promise((resolve) => child.on('close', resolve));

  const watches = new Map();
  const header = [
    't_s',
    'files_seen',
    'pages',
    'iframes_oopif',
    'workers',
    'service_workers',
    'other_targets',
    'frames',
    'documents',
    'js_event_listeners',
    'js_heap_mb',
    'open_websockets',
    'websockets_created',
    'tcp_established',
    'tcp_local',
  ];
  const rows = [header.join(',')];
  const peaks = {};
  let running = true;
  void exited.then(() => {
    running = false;
  });

  while (running) {
    await new Promise((resolve) => setTimeout(resolve, options.interval));
    const targets = await listTargets(options.port);
    if (!targets) {
      continue;
    }
    const byType = (type) => targets.filter((t) => t.type === type).length;
    const pages = targets.filter((t) => t.type === 'page');
    for (const page of pages) {
      if (!watches.has(page.id) && page.webSocketDebuggerUrl) {
        watches.set(page.id, new PageWatch(page));
      }
    }
    let frames = 0;
    let documents = 0;
    let listeners = 0;
    let heap = 0;
    let openSockets = 0;
    let created = 0;
    for (const watch of watches.values()) {
      await watch.ready;
      const metrics = await watch.metrics();
      frames += metrics.Frames ?? 0;
      documents += metrics.Documents ?? 0;
      listeners += metrics.JSEventListeners ?? 0;
      heap += metrics.JSHeapUsedSize ?? 0;
      openSockets += watch.openSockets.size;
      created += watch.socketsCreated;
    }
    const tcp = tcpSockets(browserPids(options.port));
    const known = ['page', 'iframe', 'worker', 'service_worker'];
    const sample = {
      t_s: seconds(),
      files_seen: filesDone.size,
      pages: pages.length,
      iframes_oopif: byType('iframe'),
      workers: byType('worker'),
      service_workers: byType('service_worker'),
      other_targets: targets.filter((t) => !known.includes(t.type)).length,
      frames,
      documents,
      js_event_listeners: listeners,
      js_heap_mb: (heap / 1024 / 1024).toFixed(1),
      open_websockets: openSockets,
      websockets_created: created,
      tcp_established: tcp.established,
      tcp_local: tcp.local,
    };
    for (const key of header.slice(2)) {
      peaks[key] = Math.max(peaks[key] ?? 0, Number(sample[key]));
    }
    rows.push(header.map((key) => sample[key]).join(','));
    writeFileSync(options.out, `${rows.join('\n')}\n`);
  }

  const code = await exited;
  for (const watch of watches.values()) {
    watch.close();
  }
  writeFileSync(options.out, `${rows.join('\n')}\n`);
  writeFileSync(`${options.out.replace(/\.csv$/, '')}.vitest.log`, output);
  const tail = output
    .split('\n')
    .filter((line) => /Test Files|Tests {2}/.test(line))
    .join('\n');
  process.stdout.write(
    `${tail}\nsamples: ${rows.length - 1} -> ${options.out}\npeaks: ${JSON.stringify(peaks)}\n` +
      `dropped: ${droppedAt ? `after ${droppedAt.seconds}s, ${droppedAt.files} files seen` : 'no'}\n` +
      `wall: ${seconds()}s, files seen: ${filesDone.size}, exit ${code}\n`,
  );
  process.exitCode = code ?? 1;
}

await main();

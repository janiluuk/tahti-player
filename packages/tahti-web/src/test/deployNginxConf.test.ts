import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const conf = readFileSync(
  join(__dirname, '..', '..', 'deploy', 'nginx.conf'),
  'utf8',
);

function mapBlock(variable: string): string {
  const match = new RegExp(
    `map \\$request_uri \\$${variable} \\{([^}]*)\\}`,
  ).exec(conf);
  if (!match?.[1]) {
    throw new Error(`map $${variable} not found`);
  }
  return match[1];
}

function locationBlock(selector: string): string {
  const start = conf.indexOf(`location ${selector} {`);
  if (start < 0) {
    throw new Error(`location ${selector} not found`);
  }
  return conf.slice(start, conf.indexOf('\n    }', start));
}

describe('deploy/nginx.conf', () => {
  it('301-redirects beta and app hosts to the apex, keeping path and query', () => {
    for (const host of ['beta.tahti.live', 'app.tahti.live']) {
      expect(conf).toContain(`if ($host = ${host}) {`);
    }
    const redirects = conf.match(
      /return 301 https:\/\/tahti\.live\$request_uri;/g,
    );
    expect(redirects?.length).toBeGreaterThanOrEqual(3);
    expect(conf).toContain('$http_x_forwarded_host ~* ^app\\.tahti\\.live');
  });

  it('lets only /embed/* pages be framed by other sites', () => {
    const ancestors = mapBlock('tahti_frame_ancestors');
    expect(ancestors).toMatch(/default "'self'";/);
    expect(ancestors).toMatch(/~\^\/embed\/ "\*";/);
    expect(mapBlock('tahti_csp')).toContain(
      'frame-ancestors $tahti_frame_ancestors;',
    );
  });

  it('sends the one shared CSP from the server block, index.html and the service worker', () => {
    const cspHeaders = conf.match(/add_header Content-Security-Policy .*;/g);
    expect(cspHeaders?.filter((h) => h.includes('$tahti_csp'))).toHaveLength(3);
    expect(locationBlock('= /index.html')).toContain(
      'add_header Content-Security-Policy $tahti_csp always;',
    );
    expect(conf).not.toMatch(/Content-Security-Policy "default-src 'self'/);
  });

  it('keeps the security headers on locations that set their own headers', () => {
    for (const selector of [
      '= /index.html',
      '^~ /assets/',
      '= /theme-boot.js',
      '= /sw.js',
      '~* \\.(?:svg|png|jpe?g|webp|ico)$',
      '~ "^/widget-sandbox/([0-9a-f]{64})/?$"',
    ]) {
      const block = locationBlock(selector);
      expect(block, selector).toContain('X-Content-Type-Options "nosniff"');
      expect(block, selector).toContain('Referrer-Policy');
    }
  });

  it('never lets a browser cache the service worker', () => {
    expect(locationBlock('= /sw.js')).toContain(
      'add_header Cache-Control "no-cache, must-revalidate" always;',
    );
  });

  it('lets the SPA frame the widget sandbox on the apex and channel hosts', () => {
    const sandbox = locationBlock('~ "^/widget-sandbox/([0-9a-f]{64})/?$"');
    expect(sandbox).toContain(
      "frame-ancestors 'self' https://tahti.live https://*.tahti.live",
    );
    expect(sandbox).not.toContain("frame-ancestors 'none'");
  });

  it('keeps the widget sandbox CSP locked down aside from framing', () => {
    const sandbox = locationBlock('~ "^/widget-sandbox/([0-9a-f]{64})/?$"');
    expect(sandbox).toContain("default-src 'none'");
    expect(sandbox).toContain("connect-src 'none'");
    expect(sandbox).toContain("base-uri 'none'");
    expect(sandbox).toContain("form-action 'none'");
    expect(sandbox).toMatch(/script-src 'self'/);
  });

  it('lets the admin dashboard frame Grafana', () => {
    const frameSrc = /frame-src ([^;]*);/.exec(mapBlock('tahti_csp'))?.[1];
    expect(frameSrc?.split(' ')).toContain('https://grafana.tahti.live');
  });

  it('does not open frame-ancestors for non-embed SPA routes', () => {
    const ancestors = mapBlock('tahti_frame_ancestors');
    expect(ancestors).not.toMatch(/~\^\/library\//);
    expect(ancestors).not.toMatch(/~\^\/studio\//);
    expect(ancestors).toMatch(/~\^\/embed\/ "\*";/);
  });

  it('caches unhashed images for a day and theme-boot.js briefly', () => {
    expect(locationBlock('~* \\.(?:svg|png|jpe?g|webp|ico)$')).toContain(
      'max-age=86400, stale-while-revalidate=604800',
    );
    expect(locationBlock('= /theme-boot.js')).toContain(
      'max-age=600, stale-while-revalidate=86400',
    );
  });
});

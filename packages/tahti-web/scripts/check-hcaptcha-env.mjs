#!/usr/bin/env node

const secret = process.env.HCAPTCHA_SECRET?.trim() ?? '';
const sitekey = process.env.VITE_HCAPTCHA_SITEKEY?.trim() ?? '';

if (secret && !sitekey) {
  console.error(
    'hCaptcha env parity: HCAPTCHA_SECRET is set but VITE_HCAPTCHA_SITEKEY is empty.\n' +
      'Signup, password reset and chat join will fail closed. Set the site key in the\n' +
      'web build (CI var HCAPTCHA_SITEKEY / deploy VITE_HCAPTCHA_SITEKEY) before enabling\n' +
      'a real API secret. See packages/tahti-web/deploy/README.md.',
  );
  process.exit(1);
}

if (secret && sitekey) {
  console.log('hCaptcha env parity: secret and site key are both set.');
} else {
  console.log(
    'hCaptcha env parity: HCAPTCHA_SECRET unset (check skipped; site key optional).',
  );
}

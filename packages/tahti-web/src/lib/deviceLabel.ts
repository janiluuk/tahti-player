export type DeviceDescription =
  | { kind: 'browser'; browser: string; os: string | null }
  | { kind: 'commandLine' }
  | { kind: 'label'; label: string };

const BROWSERS: Array<[RegExp, string]> = [
  [/\bEdgA?\//, 'Edge'],
  [/\bOPR\//, 'Opera'],
  [/\bSamsungBrowser\//, 'Samsung Internet'],
  [/\bFirefox\/|\bFxiOS\//, 'Firefox'],
  [/\b(?:Headless)?Chrome\/|\bCriOS\//, 'Chrome'],
  [/\bVersion\/[\d.]+.*Safari\//, 'Safari'],
];

const SYSTEMS: Array<[RegExp, string]> = [
  [/\bAndroid\b/, 'Android'],
  [/\biPad\b/, 'iPadOS'],
  [/\biPhone\b|\biPod\b/, 'iOS'],
  [/\bCrOS\b/, 'ChromeOS'],
  [/\bMac OS X\b|\bMacintosh\b/, 'macOS'],
  [/\bWindows\b/, 'Windows'],
  [/\bLinux\b|\bX11\b/, 'Linux'],
];

/** Turns the sign-in label a client sent (a browser's user agent, `node`
 * for scripts and the CLI, or a name the user gave) into something to show
 * on the Devices list. */
export function describeDevice(label: string): DeviceDescription {
  const trimmed = label.trim();
  if (/^(node|undici|tahti(-cli)?)(\/[\w.]+)?$/i.test(trimmed)) {
    return { kind: 'commandLine' };
  }
  if (!/^Mozilla\/|AppleWebKit|Gecko\//.test(trimmed)) {
    return { kind: 'label', label: trimmed };
  }
  const browser = BROWSERS.find(([pattern]) => pattern.test(trimmed))?.[1];
  const os = SYSTEMS.find(([pattern]) => pattern.test(trimmed))?.[1] ?? null;
  return browser
    ? { kind: 'browser', browser, os }
    : { kind: 'label', label: trimmed };
}

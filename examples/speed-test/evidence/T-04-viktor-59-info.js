// The details in the info row: IP, Provider and OS (Q-03, SF-10, SF-11, SF-12).

export const META_URL = 'https://speed.cloudflare.com/meta';

/**
 * The public IP and the provider, as Cloudflare's speed servers see this
 * connection. Anything it can't read comes back as null, never as a guess.
 */
export async function readConnection({ fetch = (...args) => globalThis.fetch(...args) } = {}) {
  try {
    const response = await fetch(META_URL, { cache: 'no-store' });
    if (!response.ok) return { ip: null, provider: null };
    const meta = await response.json();
    return { ip: text(meta?.clientIp), provider: text(meta?.asOrganization) };
  } catch {
    return { ip: null, provider: null };
  }
}

const text = value => (typeof value === 'string' && value.trim() ? value.trim() : null);

const PLATFORMS = { macOS: 'macOS', Windows: 'Windows', iOS: 'iOS', Android: 'Android', 'Chrome OS': 'ChromeOS', 'Chromium OS': 'ChromeOS', Linux: 'Linux' };

/** This device's operating system as SF-11 names it, or null when the browser doesn't say. */
export function operatingSystem(nav = globalThis.navigator) {
  const platform = PLATFORMS[nav?.userAgentData?.platform];
  if (platform) return platform;
  const agent = nav?.userAgent ?? '';
  if (/iPhone|iPad|iPod/.test(agent)) return 'iOS';
  if (/Android/.test(agent)) return 'Android';
  if (/CrOS/.test(agent)) return 'ChromeOS';
  if (/Windows/.test(agent)) return 'Windows';
  if (/Macintosh|Mac OS X/.test(agent)) return nav?.maxTouchPoints > 1 ? 'iOS' : 'macOS'; // iPads ask for desktop pages as a Mac
  if (/Linux/.test(agent)) return 'Linux';
  return null;
}

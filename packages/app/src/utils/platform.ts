/** Detect macOS — synchronous, stable for the lifetime of the page. */
export function isMac(): boolean {
  const ua = navigator as Navigator & { userAgentData?: { platform: string } };
  return /mac/i.test(ua.userAgentData?.platform ?? navigator.platform);
}

import { exec } from 'node:child_process';
import net from 'node:net';

/**
 * Find a free TCP port. If `preferred` is available, use it; otherwise pick a random one.
 */
async function findFreePort(preferred: number): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', () => {
      // Preferred port busy — pick a random one
      const fallback = net.createServer();
      fallback.once('error', reject);
      fallback.listen(0, () => {
        const addr = fallback.address();
        const port = typeof addr === 'object' && addr !== null ? addr.port : 0;
        fallback.close(() => resolve(port));
      });
    });
    server.listen(preferred, () => {
      server.close(() => resolve(preferred));
    });
  });
}

/**
 * Open a URL in the user's default browser (platform-aware).
 */
function openBrowser(url: string): void {
  const platform = process.platform;
  const cmd =
    platform === 'darwin'
      ? 'open'
      : platform === 'win32'
        ? 'start'
        : 'xdg-open';

  exec(`${cmd} ${url}`, (err) => {
    if (err) {
      console.error(`[mockscene] Failed to open browser: ${err.message}`);
    }
  });
}

export { findFreePort, openBrowser };

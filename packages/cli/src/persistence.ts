import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

const ACTIVE_FILE = '.active';

// ─── Utilities ────────────────────────────────────────────

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk: Buffer) => {
      body += chunk.toString();
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function jsonResponse(res: ServerResponse, status: number, data: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function listStoryboardSlugs(storyboardDir: string): string[] {
  if (!fs.existsSync(storyboardDir)) return [];
  return fs
    .readdirSync(storyboardDir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.replace(/\.json$/, ''));
}

interface StoryboardEntry {
  slug: string;
  name: string;
}

function listStoryboards(storyboardDir: string): StoryboardEntry[] {
  const slugs = listStoryboardSlugs(storyboardDir);
  const storyboards: StoryboardEntry[] = [];
  for (const slug of slugs) {
    const filePath = path.join(storyboardDir, `${slug}.json`);
    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const name = typeof parsed['name'] === 'string' ? parsed['name'] : slug;
      storyboards.push({ slug, name });
    } catch {
      storyboards.push({ slug, name: slug });
    }
  }
  return storyboards;
}

function readActiveSlug(storyboardDir: string): string | null {
  const activePath = path.join(storyboardDir, ACTIVE_FILE);
  if (!fs.existsSync(activePath)) return null;
  try {
    const content = fs.readFileSync(activePath, 'utf-8').trim();
    return content || null;
  } catch {
    return null;
  }
}

function writeActiveSlug(storyboardDir: string, slug: string): void {
  ensureDir(storyboardDir);
  fs.writeFileSync(path.join(storyboardDir, ACTIVE_FILE), slug, 'utf-8');
}

// ─── Route Handlers ───────────────────────────────────────

function handleStoryboardsList(storyboardDir: string, _req: IncomingMessage, res: ServerResponse): void {
  const storyboards = listStoryboards(storyboardDir);
  jsonResponse(res, 200, { storyboards });
}

async function handleStoryboardBySlug(
  storyboardDir: string,
  slug: string,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const filePath = path.join(storyboardDir, `${slug}.json`);

  if (req.method === 'GET') {
    if (!fs.existsSync(filePath)) {
      jsonResponse(res, 404, { error: `Storyboard not found: ${slug}` });
      return;
    }
    const data = fs.readFileSync(filePath, 'utf-8');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(data);
    return;
  }

  if (req.method === 'POST') {
    const body = await readBody(req);
    try {
      JSON.parse(body);
      ensureDir(storyboardDir);
      fs.writeFileSync(filePath, body, 'utf-8');
      jsonResponse(res, 200, { ok: true });
    } catch {
      jsonResponse(res, 400, { error: 'Invalid JSON' });
    }
    return;
  }

  if (req.method === 'DELETE') {
    if (!fs.existsSync(filePath)) {
      jsonResponse(res, 404, { error: `Storyboard not found: ${slug}` });
      return;
    }
    fs.unlinkSync(filePath);
    jsonResponse(res, 200, { ok: true });
    return;
  }

  res.writeHead(405);
  res.end();
}

function handleActiveGet(storyboardDir: string, _req: IncomingMessage, res: ServerResponse): void {
  const slug = readActiveSlug(storyboardDir);
  jsonResponse(res, 200, { slug });
}

async function handleActivePost(storyboardDir: string, req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readBody(req);
  const slug = body.trim();
  if (!slug) {
    jsonResponse(res, 400, { error: 'slug is required' });
    return;
  }
  writeActiveSlug(storyboardDir, slug);
  jsonResponse(res, 200, { ok: true });
}

// ─── Request Handler ─────────────────────────────────────

/**
 * Handle an incoming HTTP request for the persistence API.
 * Returns `true` if the request was handled, `false` otherwise.
 */
function handlePersistence(storyboardDir: string, req: IncomingMessage, res: ServerResponse): boolean {
  ensureDir(storyboardDir);

  const url = req.url ?? '/';

  // /api/mockscene-storyboards
  if (url === '/api/mockscene-storyboards' || url === '/api/mockscene-storyboards/') {
    if (req.method === 'GET') {
      handleStoryboardsList(storyboardDir, req, res);
      return true;
    }
    res.writeHead(405);
    res.end();
    return true;
  }

  // /api/mockscene-storyboards/:slug
  const slugMatch = /^\/api\/mockscene-storyboards\/([a-z0-9][a-z0-9-]*)$/.exec(url);
  if (slugMatch?.[1]) {
    void handleStoryboardBySlug(storyboardDir, slugMatch[1], req, res);
    return true;
  }

  // /api/mockscene-active
  if (url === '/api/mockscene-active') {
    if (req.method === 'GET') {
      handleActiveGet(storyboardDir, req, res);
      return true;
    }
    if (req.method === 'POST') {
      void handleActivePost(storyboardDir, req, res);
      return true;
    }
    res.writeHead(405);
    res.end();
    return true;
  }

  return false;
}

export { handlePersistence };

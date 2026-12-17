import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import fs from 'node:fs/promises';
import path from 'node:path';
import { broadcast, subscribe } from './hub';
import {
  countCustomCocktails,
  countMembers,
  deleteCocktail,
  getCocktail,
  getDataDir,
  getMember,
  getState,
  initDatabase,
  insertCocktail,
  insertMember,
  nextSortOrder,
  upsertRanking,
} from './db';
import type { ServerEvent } from '../shared/types';
import { parseCocktail, parseMember, parseRanking } from './validate';

const MEMBER_LIMIT = 40;
const CUSTOM_LIMIT = 40;

function readJson(request: Request): Promise<unknown> {
  return request.json().catch(() => null);
}

export function createApp(): Hono {
  initDatabase();
  const app = new Hono();

  app.onError((error, c) => {
    console.error(error);
    return c.json({ error: 'Something went wrong at the bar.' }, 500);
  });

  app.get('/health', (c) => c.text('OK', 200));

  const api = new Hono();
  api.use('*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store');
  });

  api.get('/state', (c) => c.json(getState()));

  api.get('/events', (c) => {
    const encoder = new TextEncoder();
    let cleanup = () => {};
    const stream = new ReadableStream({
      start(controller) {
        const send = (data: unknown) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        };
        const listener = (event: ServerEvent) => {
          try {
            send(event);
          } catch {
            cleanup();
          }
        };
        const unsubscribe = subscribe(listener);
        const ping = setInterval(() => {
          try {
            controller.enqueue(encoder.encode(': ping\n\n'));
          } catch {
            cleanup();
          }
        }, 15000);
        if (typeof ping === 'object' && ping && 'unref' in ping) ping.unref();
        let closed = false;
        cleanup = () => {
          if (closed) return;
          closed = true;
          clearInterval(ping);
          unsubscribe();
          try {
            controller.close();
          } catch {
            // The stream is already closed.
          }
        };
        c.req.raw.signal.addEventListener('abort', cleanup);
        send({ type: 'hello' });
      },
      cancel() {
        cleanup();
      },
    });
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  });

  api.post('/members', async (c) => {
    const parsed = parseMember(await readJson(c.req.raw));
    if (!parsed.ok) return c.json({ error: parsed.error }, 400);
    if (countMembers() >= MEMBER_LIMIT) return c.json({ error: 'This house is full.' }, 400);
    const member = insertMember({
      id: crypto.randomUUID(),
      name: parsed.value.name,
      colour: parsed.value.colour,
      emoji: parsed.value.emoji,
      createdAt: new Date().toISOString(),
    });
    broadcast({ type: 'member', member });
    return c.json(member, 201);
  });

  api.put('/rankings', async (c) => {
    const parsed = parseRanking(await readJson(c.req.raw));
    if (!parsed.ok) return c.json({ error: parsed.error }, 400);
    if (!getMember(parsed.value.memberId)) return c.json({ error: 'That taster is not in the house.' }, 404);
    if (!getCocktail(parsed.value.cocktailId)) return c.json({ error: 'That cocktail is not on the list.' }, 404);
    const ranking = upsertRanking(parsed.value.memberId, parsed.value.cocktailId, parsed.value.patch);
    broadcast({ type: 'ranking', ranking });
    return c.json(ranking);
  });

  api.post('/cocktails', async (c) => {
    const parsed = parseCocktail(await readJson(c.req.raw));
    if (!parsed.ok) return c.json({ error: parsed.error }, 400);
    if (!getMember(parsed.value.createdBy)) return c.json({ error: 'Join the house before adding a flavour.' }, 404);
    if (countCustomCocktails() >= CUSTOM_LIMIT) {
      return c.json({ error: 'The house list is full of added flavours.' }, 400);
    }
    const cocktail = insertCocktail({
      id: `custom-${crypto.randomUUID()}`,
      name: parsed.value.name,
      spirit: parsed.value.spirit,
      description: parsed.value.description,
      sweeter: parsed.value.sweeter,
      spiritsNote: parsed.value.spiritsNote,
      custom: true,
      createdBy: parsed.value.createdBy,
      createdAt: new Date().toISOString(),
      sortOrder: nextSortOrder(),
    });
    broadcast({ type: 'cocktail', cocktail });
    return c.json(cocktail, 201);
  });

  api.delete('/cocktails/:id', (c) => {
    const id = c.req.param('id');
    const existing = getCocktail(id);
    if (!existing) return c.json({ error: 'That cocktail is not on the list.' }, 404);
    if (!existing.custom) return c.json({ error: 'Catalogue flavours stay on the list.' }, 400);
    deleteCocktail(id);
    broadcast({ type: 'cocktail-deleted', cocktailId: id });
    return c.json({ ok: true });
  });

  app.route('/api', api);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    const files = serveStatic({ root: distDir });
    app.use('*', async (c, next) => {
      const pathname = new URL(c.req.url).pathname;
      if (pathname.startsWith('/api') || pathname === '/health') return next();
      return files(c, next);
    });
    app.get('*', async (c) => {
      const pathname = new URL(c.req.url).pathname;
      if (pathname.startsWith('/assets/')) return c.text('Not found', 404);
      const html = await fs.readFile(path.join(distDir, 'index.html'), 'utf8');
      return c.html(html, 200, { 'Cache-Control': 'no-cache' });
    });
  }

  return app;
}

export function logStartup(port: number): void {
  console.log(`The House Bar is listening on 0.0.0.0:${port} (data: ${getDataDir()})`);
}

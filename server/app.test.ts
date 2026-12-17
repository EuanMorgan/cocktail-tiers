import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Hono } from 'hono';
import { EMOJIS, PALETTE } from '../shared/palette';
import type { Cocktail, HouseState, Member, Ranking } from '../shared/types';

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'house-bar-'));
process.env.DATA_DIR = dataDir;

let app: Hono;
let closeDb: () => void;

beforeAll(async () => {
  const application = await import('./app');
  const db = await import('./db');
  closeDb = db.closeDb;
  app = application.createApp();
});

afterAll(() => {
  closeDb();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

async function readEvents(response: Response) {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  return {
    async next() {
      while (!buffer.includes('\n\n')) {
        const { value, done } = await reader.read();
        if (done) throw new Error('The live stream ended early');
        buffer += decoder.decode(value, { stream: true });
      }
      const splitAt = buffer.indexOf('\n\n');
      const chunk = buffer.slice(0, splitAt);
      buffer = buffer.slice(splitAt + 2);
      const dataLine = chunk.split('\n').find((line) => line.startsWith('data: '));
      if (!dataLine) throw new Error(`No data in live chunk: ${chunk}`);
      return JSON.parse(dataLine.slice('data: '.length)) as { type: string; member?: Member; ranking?: Ranking };
    },
    async stop() {
      await reader.cancel();
    },
  };
}

describe('house API', () => {
  it('answers the health check', async () => {
    const response = await app.request('/health');
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('OK');
  });

  it('seeds the 22 catalogue cocktails once', async () => {
    const first = (await (await app.request('/api/state')).json()) as HouseState;
    expect(first.cocktails).toHaveLength(22);
    expect(first.members).toEqual([]);
    expect(first.cocktails.map((item) => item.name)).toContain('Espresso Martini');
    const again = await import('./app');
    again.createApp();
    const second = (await (await app.request('/api/state')).json()) as HouseState;
    expect(second.cocktails).toHaveLength(22);
  });

  it('streams new members and keeps partial ranking updates apart', async () => {
    const controller = new AbortController();
    const stream = await app.request('/api/events', { signal: controller.signal });
    expect(stream.headers.get('content-type')).toContain('text/event-stream');
    const events = await readEvents(stream);
    expect((await events.next()).type).toBe('hello');

    const created = await app.request('/api/members', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: '  Alex   Stone  ', colour: PALETTE[0], emoji: EMOJIS[0].emoji }),
    });
    expect(created.status).toBe(201);
    const member = (await created.json()) as Member;
    expect(member.name).toBe('Alex Stone');
    const live = await events.next();
    expect(live.type).toBe('member');
    expect(live.member?.id).toBe(member.id);

    const ranked = await app.request('/api/rankings', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ memberId: member.id, cocktailId: 'espresso-martini', tier: 'S' }),
    });
    expect(ranked.status).toBe(200);
    const noted = await app.request('/api/rankings', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ memberId: member.id, cocktailId: 'espresso-martini', note: 'Rich, not bitter' }),
    });
    const ranking = (await noted.json()) as Ranking;
    expect(ranking.tier).toBe('S');
    expect(ranking.note).toBe('Rich, not bitter');

    const unranked = await app.request('/api/rankings', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ memberId: member.id, cocktailId: 'espresso-martini', tier: null }),
    });
    const cleared = (await unranked.json()) as Ranking;
    expect(cleared.tier).toBeNull();
    expect(cleared.note).toBe('Rich, not bitter');

    controller.abort();
    await events.stop();
  });

  it('adds and removes a house flavour without touching the catalogue', async () => {
    const state = (await (await app.request('/api/state')).json()) as HouseState;
    const member = state.members[0];
    const created = await app.request('/api/cocktails', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Garden Cup',
        spirit: 'gin',
        description: 'Cucumber, mint and a dry finish',
        sweeter: false,
        spiritsNote: 'Gin',
        createdBy: member.id,
      }),
    });
    expect(created.status).toBe(201);
    const cocktail = (await created.json()) as Cocktail;
    expect(cocktail.custom).toBe(true);

    const seeded = await app.request(`/api/cocktails/espresso-martini`, { method: 'DELETE' });
    expect(seeded.status).toBe(400);

    const removed = await app.request(`/api/cocktails/${cocktail.id}`, { method: 'DELETE' });
    expect(removed.status).toBe(200);
    const after = (await (await app.request('/api/state')).json()) as HouseState;
    expect(after.cocktails.some((item) => item.id === cocktail.id)).toBe(false);
    expect(after.cocktails).toHaveLength(22);
  });

  it('rejects a nameless taster and an unknown tier', async () => {
    const nameless = await app.request('/api/members', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: '   ', colour: PALETTE[1], emoji: EMOJIS[1].emoji }),
    });
    expect(nameless.status).toBe(400);

    const state = (await (await app.request('/api/state')).json()) as HouseState;
    const badTier = await app.request('/api/rankings', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ memberId: state.members[0].id, cocktailId: 'bramble', tier: 'Z' }),
    });
    expect(badTier.status).toBe(400);
  });
});

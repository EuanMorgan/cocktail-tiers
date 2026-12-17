import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { CATALOGUE, SEEDED_AT } from '../shared/catalogue';
import type { Cocktail, HouseState, Member, Ranking, RankingPatch, Spirit, Tier } from '../shared/types';

interface MemberRow {
  id: string;
  name: string;
  colour: string;
  emoji: string;
  created_at: string;
}

interface CocktailRow {
  id: string;
  name: string;
  spirit: Spirit;
  description: string;
  sweeter: number;
  spirits_note: string | null;
  custom: number;
  created_by: string | null;
  created_at: string;
  sort_order: number;
}

interface RankingRow {
  member_id: string;
  cocktail_id: string;
  tier: Tier | null;
  note: string;
  updated_at: string;
}

let database: DatabaseSync | null = null;
let ready = false;

export function getDataDir(): string {
  return process.env.DATA_DIR || '/app/data';
}

export function getDb(): DatabaseSync {
  if (database) return database;
  const dataDir = getDataDir();
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(path.join(dataDir, 'house.db'));
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA busy_timeout = 3000');
  database = db;
  return db;
}

export function closeDb(): void {
  if (!database) return;
  try {
    database.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  } catch {
    // The file may already be closing.
  }
  database.close();
  database = null;
  ready = false;
}

const MIGRATION_SQL = `
CREATE TABLE members (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  colour TEXT NOT NULL,
  emoji TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE cocktails (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  spirit TEXT NOT NULL CHECK (spirit IN ('gin', 'vodka', 'tequila', 'rum', 'whisky', 'mixed')),
  description TEXT NOT NULL DEFAULT '',
  sweeter INTEGER NOT NULL DEFAULT 0 CHECK (sweeter IN (0, 1)),
  spirits_note TEXT,
  custom INTEGER NOT NULL DEFAULT 0 CHECK (custom IN (0, 1)),
  created_by TEXT,
  created_at TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE rankings (
  member_id TEXT NOT NULL,
  cocktail_id TEXT NOT NULL,
  tier TEXT CHECK (tier IS NULL OR tier IN ('S', 'A', 'B', 'C', 'D')),
  note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (member_id, cocktail_id),
  FOREIGN KEY (member_id) REFERENCES members(id),
  FOREIGN KEY (cocktail_id) REFERENCES cocktails(id)
);

CREATE INDEX idx_rankings_cocktail ON rankings (cocktail_id);
`;

export function initDatabase(): void {
  const db = getDb();
  if (ready) return;
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);
  const applied = db.prepare('SELECT id FROM schema_migrations WHERE id = 1').get() as { id: number } | undefined;
  if (!applied) {
    db.exec('BEGIN');
    try {
      db.exec(MIGRATION_SQL);
      db.prepare('INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)').run(1, new Date().toISOString());
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  seedCatalogue(db);
  ready = true;
}

function seedCatalogue(db: DatabaseSync): void {
  const insert = db.prepare(`
    INSERT INTO cocktails (
      id, name, spirit, description, sweeter, spirits_note, custom, created_by, created_at, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, 0, NULL, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      spirit = excluded.spirit,
      description = excluded.description,
      sweeter = excluded.sweeter,
      spirits_note = excluded.spirits_note,
      sort_order = excluded.sort_order
    WHERE cocktails.custom = 0
  `);
  db.exec('BEGIN');
  try {
    CATALOGUE.forEach((entry, index) => {
      insert.run(
        entry.id,
        entry.name,
        entry.spirit,
        entry.description,
        entry.sweeter ? 1 : 0,
        entry.spiritsNote ?? null,
        SEEDED_AT,
        index,
      );
    });
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function mapMember(row: MemberRow): Member {
  return {
    id: row.id,
    name: row.name,
    colour: row.colour,
    emoji: row.emoji,
    createdAt: row.created_at,
  };
}

function mapCocktail(row: CocktailRow): Cocktail {
  return {
    id: row.id,
    name: row.name,
    spirit: row.spirit,
    description: row.description,
    sweeter: row.sweeter === 1,
    spiritsNote: row.spirits_note,
    custom: row.custom === 1,
    createdBy: row.created_by,
    createdAt: row.created_at,
    sortOrder: row.sort_order,
  };
}

function mapRanking(row: RankingRow): Ranking {
  return {
    memberId: row.member_id,
    cocktailId: row.cocktail_id,
    tier: row.tier,
    note: row.note,
    updatedAt: row.updated_at,
  };
}

export function getState(): HouseState {
  const db = getDb();
  const members = (db.prepare('SELECT * FROM members ORDER BY created_at ASC, name ASC').all() as unknown as MemberRow[]).map(mapMember);
  const cocktails = (db.prepare('SELECT * FROM cocktails ORDER BY sort_order ASC, name COLLATE NOCASE ASC').all() as unknown as CocktailRow[]).map(mapCocktail);
  const rankings = (db.prepare('SELECT * FROM rankings').all() as unknown as RankingRow[]).map(mapRanking);
  return { members, cocktails, rankings };
}

export function countMembers(): number {
  const row = getDb().prepare('SELECT COUNT(*) AS count FROM members').get() as { count: number };
  return row.count;
}

export function countCustomCocktails(): number {
  const row = getDb().prepare('SELECT COUNT(*) AS count FROM cocktails WHERE custom = 1').get() as { count: number };
  return row.count;
}

export function insertMember(member: Member): Member {
  getDb()
    .prepare('INSERT INTO members (id, name, colour, emoji, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(member.id, member.name, member.colour, member.emoji, member.createdAt);
  return member;
}

export function getMember(id: string): Member | null {
  const row = getDb().prepare('SELECT * FROM members WHERE id = ?').get(id) as MemberRow | undefined;
  return row ? mapMember(row) : null;
}

export function getCocktail(id: string): Cocktail | null {
  const row = getDb().prepare('SELECT * FROM cocktails WHERE id = ?').get(id) as CocktailRow | undefined;
  return row ? mapCocktail(row) : null;
}

export function nextSortOrder(): number {
  const row = getDb().prepare('SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM cocktails').get() as { max_order: number };
  return Math.max(row.max_order + 1, CATALOGUE.length);
}

export function insertCocktail(cocktail: Cocktail): Cocktail {
  getDb()
    .prepare(`
      INSERT INTO cocktails (
        id, name, spirit, description, sweeter, spirits_note, custom, created_by, created_at, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      cocktail.id,
      cocktail.name,
      cocktail.spirit,
      cocktail.description,
      cocktail.sweeter ? 1 : 0,
      cocktail.spiritsNote,
      cocktail.custom ? 1 : 0,
      cocktail.createdBy,
      cocktail.createdAt,
      cocktail.sortOrder,
    );
  return cocktail;
}

export function deleteCocktail(id: string): boolean {
  const db = getDb();
  const existing = getCocktail(id);
  if (!existing?.custom) return false;
  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM rankings WHERE cocktail_id = ?').run(id);
    db.prepare('DELETE FROM cocktails WHERE id = ? AND custom = 1').run(id);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return true;
}

export function upsertRanking(memberId: string, cocktailId: string, patch: RankingPatch): Ranking {
  const db = getDb();
  const updatedAt = new Date().toISOString();
  const setTier = patch.tier !== undefined ? 1 : 0;
  const setNote = patch.note !== undefined ? 1 : 0;
  const tier = patch.tier === undefined ? null : patch.tier;
  const note = patch.note === undefined ? '' : patch.note;
  db.prepare(`
    INSERT INTO rankings (member_id, cocktail_id, tier, note, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(member_id, cocktail_id) DO UPDATE SET
      tier = CASE WHEN ? = 1 THEN ? ELSE rankings.tier END,
      note = CASE WHEN ? = 1 THEN ? ELSE rankings.note END,
      updated_at = ?
  `).run(memberId, cocktailId, tier, note, updatedAt, setTier, tier, setNote, note, updatedAt);
  const row = db.prepare('SELECT * FROM rankings WHERE member_id = ? AND cocktail_id = ?').get(memberId, cocktailId) as unknown as RankingRow;
  return mapRanking(row);
}

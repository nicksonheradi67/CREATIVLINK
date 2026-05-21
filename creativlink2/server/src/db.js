import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const currentFile = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(currentFile), '..');
const dataDir = path.join(rootDir, 'data');
const dbPath = path.join(dataDir, 'creativlink.sqlite');
const schemaPath = path.join(rootDir, 'src', 'schema.sql');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');

const schema = fs.readFileSync(schemaPath, 'utf-8');
db.exec(schema);

export function nowIso() {
  return new Date().toISOString();
}

export function uid(prefix = '_') {
  return prefix + Math.random().toString(36).slice(2, 11);
}

export function run(sql, params = {}) {
  return db.prepare(sql).run(params);
}

export function all(sql, params = {}) {
  return db.prepare(sql).all(params);
}

export function get(sql, params = {}) {
  return db.prepare(sql).get(params);
}

export function tx(fn) {
  return (...args) => {
    db.exec('BEGIN IMMEDIATE;');
    try {
      const result = fn(...args);
      db.exec('COMMIT;');
      return result;
    } catch (error) {
      db.exec('ROLLBACK;');
      throw error;
    }
  };
}

export function dbFilePath() {
  return dbPath;
}

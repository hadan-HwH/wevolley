#!/usr/bin/env node
/* eslint-disable no-console */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeSql } from './sql-comments.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'supabase', 'migrations');
const LOCK = path.join(ROOT, 'supabase', 'applied-migrations.lock');
const SCHEME = 'sql-without-comments';
const USAGE = [
  '사용: npm run migrations:lock -- <prod 의 마지막 마이그레이션 번호>   잠금을 그 번호까지 올린다',
  '      node scripts/migrations-lock.mjs --check                     잠긴 파일의 SQL 이 바뀌었는지 본다',
  '      node scripts/migrations-lock.mjs --hash <파일>               주석을 뺀 SQL 의 지문',
].join('\n');

const sqlHash = (text) => crypto.createHash('sha256').update(normalizeSql(text)).digest('hex');
const numberOf = (file) => Number(/^(\d+)/.exec(file)?.[1] ?? NaN);
const migrationFiles = () => fs.readdirSync(DIR).filter((f) => f.endsWith('.sql'));

function readLock() {
  const text = fs.readFileSync(LOCK, 'utf8');
  const watermark = Number(/^# watermark: (\d+)$/m.exec(text)?.[1] ?? NaN);
  const scheme = /^# hash: (\S+)$/m.exec(text)?.[1] ?? null;
  const locked = new Map();
  for (const line of text.split('\n')) {
    const m = /^([0-9a-f]{64}) {2}(\S+)$/.exec(line);
    if (m) locked.set(m[2], m[1]);
  }
  return { watermark, scheme, locked };
}

function check() {
  const { watermark, scheme, locked } = readLock();
  const problems = [];
  if (scheme !== SCHEME) problems.push(`잠금 방식이 '${scheme ?? '없음'}' 이에요. npm run migrations:lock -- ${watermark} 로 다시 만드세요.`);
  for (const [file, hash] of locked) {
    const p = path.join(DIR, file);
    if (!fs.existsSync(p)) problems.push(`지워짐: ${file}`);
    else if (sqlHash(fs.readFileSync(p, 'utf8')) !== hash) problems.push(`SQL 이 바뀜: ${file}`);
  }
  for (const f of migrationFiles()) {
    if (numberOf(f) <= watermark && !locked.has(f)) problems.push(`워터마크(${watermark}) 아래에 끼어든 새 파일: ${f}`);
  }
  console.log(JSON.stringify({ watermark, locked: locked.size, problems }, null, 1));
  process.exit(problems.length ? 1 : 0);
}

function write(watermark) {
  if (fs.existsSync(LOCK)) {
    const prev = readLock().watermark || 0;
    if (watermark < prev) {
      console.error(`워터마크는 내려가지 않아요 (지금 ${prev}, 요청 ${watermark}).`);
      process.exit(1);
    }
  }
  const files = migrationFiles()
    .filter((f) => numberOf(f) <= watermark)
    .sort();
  const lines = files.map((f) => `${sqlHash(fs.readFileSync(path.join(DIR, f), 'utf8'))}  ${f}`);
  fs.writeFileSync(
    LOCK,
    [
      '# prod 에 올라간 마이그레이션 잠금. 손으로 고치지 말고 npm run migrations:lock -- <번호> 로 다시 만든다.',
      `# hash: ${SCHEME}`,
      `# watermark: ${watermark}`,
      ...lines,
      '',
    ].join('\n'),
  );
  console.log(`잠금 ${files.length}개 (워터마크 ${String(watermark).padStart(5, '0')})`);
}

const [arg, value] = process.argv.slice(2);
if (arg === '--check') check();
else if (arg === '--hash' && value) console.log(sqlHash(fs.readFileSync(value, 'utf8')));
else if (Number.isInteger(Number(arg)) && Number(arg) > 0) write(Number(arg));
else {
  console.error(USAGE);
  process.exit(1);
}

import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'supabase', 'migrations');
const SCRIPT = path.join(ROOT, 'scripts', 'migrations-lock.mjs');
const LOCK = path.join(ROOT, 'supabase', 'applied-migrations.lock');

const run = (...args: string[]) => {
  try {
    return { code: 0, out: execFileSync('node', [SCRIPT, ...args], { encoding: 'utf8' }) };
  } catch (error) {
    const e = error as { status: number; stdout: string };
    return { code: e.status, out: e.stdout };
  }
};

const hashOf = (sql: string) => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mig-lock-')), 'x.sql');
  fs.writeFileSync(file, sql);
  return run('--hash', file).out.trim();
};

describe('prod 에 올라간 마이그레이션 잠금', () => {
  test('잠금 파일을 읽었다 (헛돌지 않게)', () => {
    const text = fs.readFileSync(LOCK, 'utf8');
    expect(Number(/^# watermark: (\d+)$/m.exec(text)?.[1])).toBeGreaterThanOrEqual(411);
    expect(text).toMatch(/^# hash: sql-without-comments$/m);
    expect(text.match(/^[0-9a-f]{64} {2}\S+$/gm)?.length ?? 0).toBeGreaterThan(300);
  });

  test('잠긴 파일의 SQL 이 그대로고 워터마크 아래에 새 파일이 없다 (db push 는 올라간 번호를 건너뛰어 고치면 로컬과 prod 가 갈린다)', () => {
    const { code, out } = run('--check');
    if (code !== 0) {
      throw new Error(`prod 에 이미 올라간 마이그레이션은 고치지 말고 새 번호로 만드세요.\n${out}`);
    }
  });

  test('주석만 바뀌면 같은 지문, SQL 이 바뀌면 다른 지문', () => {
    const base = "CREATE FUNCTION f() RETURNS int LANGUAGE sql AS $$ SELECT 1 $$;\nSELECT '-- 글자';\n";
    const commented = "-- 설명\nCREATE FUNCTION f() RETURNS int LANGUAGE sql AS $$\n  -- 본문 설명\n  SELECT /* 값 */ 1\n$$;\nSELECT '-- 글자'; -- 끝\n";
    expect(hashOf(commented)).toBe(hashOf(base));
    expect(hashOf(base.replace('SELECT 1', 'SELECT 2'))).not.toBe(hashOf(base));
    expect(hashOf(base.replace("'-- 글자'", "'-- 글짜'"))).not.toBe(hashOf(base));
  });

  test('번호가 겹치는 마이그레이션이 없다 (가지를 합친 직후 main 의 새 번호와 부딪히는 일)', () => {
    const byNum = new Map<string, string[]>();
    for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.sql'))) {
      const n = f.slice(0, 5);
      byNum.set(n, [...(byNum.get(n) ?? []), f]);
    }
    expect([...byNum.values()].filter((group) => group.length > 1)).toEqual([]);
  });
});

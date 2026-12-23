import { execSync } from 'node:child_process';

const DB = process.env.DIAG_DB_CONTAINER ?? 'supabase_db_we-volley';

function rows(sql: string): string[][] {
  return execSync(`docker exec -i ${DB} psql -U postgres -d postgres -At -q -F '\t'`, {
    input: sql,
  })
    .toString()
    .split('\n')
    .filter(Boolean)
    .map((l) => l.split('\t'));
}
const names = (sql: string) => rows(sql).map((r) => r[0]);

const DEFINER = `
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.prosecdef AND p.prorettype <> 'trigger'::regtype`;

describe('DB 상태 (pg_catalog 에 직접)', () => {
  test('정의자 함수는 모두 search_path 를 고정한다', () => {
    expect(
      names(`SELECT p.proname ${DEFINER}
        AND NOT EXISTS (SELECT 1 FROM unnest(coalesce(p.proconfig, '{}')) c WHERE c LIKE 'search_path=%')
        ORDER BY 1;`),
    ).toEqual([]);
  });

  test('비로그인 · 로그인 사용자는 뷰에 쓰지 못한다', () => {
    expect(
      names(`SELECT c.relname || ' ' || r
        FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace, unnest(ARRAY['anon', 'authenticated']) r
        WHERE n.nspname = 'public' AND c.relkind = 'v'
          AND (has_table_privilege(r, c.oid, 'INSERT') OR has_table_privilege(r, c.oid, 'UPDATE')
               OR has_table_privilege(r, c.oid, 'DELETE'))
        ORDER BY 1;`),
    ).toEqual([]);
  });

  test('public 의 표는 모두 RLS 가 켜져 있다', () => {
    expect(
      names(`SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND NOT c.relrowsecurity ORDER BY 1;`),
    ).toEqual([]);
  });

  test('계정(auth.users · profiles)을 잇는 FK 는 모두 ON DELETE 가 CASCADE · SET NULL · SET DEFAULT', () => {
    expect(
      names(`SELECT conrelid::regclass || '.' || conname FROM pg_constraint
        WHERE contype = 'f' AND confrelid IN ('auth.users'::regclass, 'public.profiles'::regclass)
          AND confdeltype IN ('a', 'r') ORDER BY 1;`),
    ).toEqual([]);
  });
});

// 일부러 뺐거나 고친 줄이면 같은 마이그레이션에 `-- fn-drop-ok: 함수이름: 이유` 를 남긴다.
import {
  checkRedefinitions,
  formatViolations,
  readMigrations,
  replayFunctions,
  type SqlFile,
} from './helpers/sql-functions';

const CHECK_AFTER = 421;

// 가드를 넣기 전에 이미 올라간 파일들. 이름은 발췌에서 뺐다.
const DEPLOYED_BEFORE_GUARD = new Set<string>();

const files = readMigrations();

describe('함수 재정의 가드', () => {
  test('파서가 마이그레이션의 함수 정의를 읽는다 (헛돌지 않게)', () => {
    const { history, redefinitions } = replayFunctions(files);
    const defs = [...history.values()].reduce((n, v) => n + v.length, 0);
    expect(defs).toBeGreaterThan(600);
    expect(redefinitions.length).toBeGreaterThan(300);
  });

  test(`${CHECK_AFTER} 뒤 마이그레이션의 재정의가 이전 본문의 줄을 잃지 않는다`, () => {
    const violations = checkRedefinitions(files, CHECK_AFTER).filter(
      (v) => !DEPLOYED_BEFORE_GUARD.has(v.next.file),
    );
    if (violations.length > 0) throw new Error(formatViolations(violations));
  });
});

describe('실사고를 이 가드가 잡는다', () => {
  const upTo = (n: number): SqlFile[] => files.filter((f) => Number(f.file.slice(0, 5)) <= n);

  test.each([
    [337, 'org_materialize_trainings', 'tr.title, tr.description,'],
    [
      350,
      'save_club_review',
      "body_status = CASE WHEN v_body IS NULL THEN 'none' WHEN v_row.body_status = 'hidden' THEN 'hidden' ELSE 'published' END,",
    ],
    [333, 'get_home_dashboard', "AND cm.role IN ('admin', 'coach', 'member')"],
    [338, 'org_ensure_club_settings', "true, 'member_summary',"],
  ])('%s: %s', (n, fn, line) => {
    const hit = checkRedefinitions(upTo(n), n - 1).find((v) => v.next.name === fn);
    expect(hit?.missing).toContain(line);
  });
});

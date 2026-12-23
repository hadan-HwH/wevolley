#!/usr/bin/env node
/* eslint-env node */
/* eslint-disable no-console */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);
process.chdir(root);
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const dryRun = flag('--dry-run');
const platform = opt('--platform', 'all');
const OTA_DIR = '.ota';
const DIST = path.join(OTA_DIR, 'dist');

const log = (m) => console.log(`[ota] ${m}`);
const fail = (m) => {
  console.error(`\n[ota] 중단: ${m}\n`);
  process.exit(1);
};

function run(cmd, cmdArgs, { env, allowFail = false } = {}) {
  const r = spawnSync(cmd, cmdArgs, {
    encoding: 'utf8',
    env: env ?? process.env,
    maxBuffer: 64 * 1024 * 1024,
  });
  if (r.status !== 0 && !allowFail) {
    fail(
      `${cmd} ${cmdArgs.join(' ')} 실패\n${(r.stdout || '').slice(-1500)}\n${(r.stderr || '').slice(-1500)}`,
    );
  }
  return r;
}
const git = (...a) => run('git', a).stdout.trim();
const eas = (a, o) => run('npx', ['eas', ...a], o);
const parseDotenv = (text) =>
  Object.fromEntries(
    text
      .split('\n')
      .map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/))
      .filter(Boolean)
      .map((m) => [m[1], m[2].replace(/^"(.*)"$/, '$1')]),
  );

const dirty = git('status', '--porcelain', '--untracked-files=no');
if (dirty && !flag('--allow-dirty'))
  fail(`커밋 안 된 변경이 있다 (--allow-dirty 로 무시 가능):\n${dirty}`);

if (flag('--skip-checks')) {
  log('품질 검사 건너뜀(--skip-checks)');
} else {
  for (const [name, cmd, cmdArgs] of [
    ['lint', 'npm', ['run', '-s', 'lint']],
    ['타입 검사', 'npx', ['tsc', '--noEmit']],
    ['단위 시험', 'npx', ['jest', '--silent']],
  ]) {
    const r = run(cmd, cmdArgs, { allowFail: true });
    if (r.status !== 0) {
      fail(
        `${name} 실패 → 고친 뒤 게시 (급한 되돌리기만 --skip-checks)\n${(r.stdout || '').slice(-1500)}\n${(r.stderr || '').slice(-1500)}`,
      );
    }
    log(`${name} 통과`);
  }
}
const head = git('rev-parse', 'HEAD');
const message = opt('--message', git('log', '-1', '--pretty=%s'));

log('마지막 production 스토어 빌드 조회 (EAS)');
const listRaw = eas([
  'build:list',
  '--json',
  '--non-interactive',
  '--limit',
  '50',
  '--status',
  'finished',
  '--buildProfile',
  'production',
]).stdout;
const builds = JSON.parse(listRaw.slice(listRaw.indexOf('[')));
const wantVersion = opt('--app-version', null);
const latest = {};
for (const b of builds) {
  const p = (b.platform || '').toLowerCase();
  if (wantVersion && b.appVersion !== wantVersion) continue;
  if (p && !latest[p]) latest[p] = b;
}
if (!latest.ios || !latest.android)
  fail(
    `iOS·Android 양쪽의 완료된 production 빌드가 필요하다${wantVersion ? ` (앱 버전 ${wantVersion})` : ''}`,
  );
if (latest.ios.appVersion !== latest.android.appVersion) {
  fail(
    `iOS(${latest.ios.appVersion})·Android(${latest.android.appVersion}) 스토어 버전이 달라 런타임이 갈린다. 한쪽을 먼저 맞춘 뒤 OTA`,
  );
}
const appVersion = latest.ios.appVersion;
const baseline = latest.ios.gitCommitHash;
log(
  `기준: 앱 버전 ${appVersion} (iOS ${latest.ios.appBuildVersion} / Android ${latest.android.appBuildVersion}), 빌드 커밋 ${baseline.slice(0, 8)}`,
);
if (run('git', ['cat-file', '-e', `${baseline}^{commit}`], { allowFail: true }).status !== 0) {
  fail(`빌드 커밋 ${baseline.slice(0, 8)} 이 로컬에 없다. git fetch 후 다시`);
}

const NATIVE_PATHS = [
  'package.json',
  'package-lock.json',
  'app.config.ts',
  'app.json',
  'eas.json',
  'patches',
  'ios',
  'android',
  'google-services.json',
  'modules',
];
const changed = git('diff', '--name-only', `${baseline}..HEAD`, '--', ...NATIVE_PATHS)
  .split('\n')
  .filter(Boolean);
const BUILD_ONLY_APP_CONFIG =
  /^(enableMinifyInReleaseBuilds|experimental_android|enableAndroidGradlePlugin|includeProguardMapping|autoUploadProguardMapping|uploadNativeSymbols|autoUploadNativeSymbols|includeNativeSources):/;
const packageJsonBody = (rev) => {
  const j = JSON.parse(git('show', `${rev}:package.json`));
  delete j.scripts;
  delete j.version;
  return JSON.stringify(j);
};
const nativeHits = [];
for (const f of changed) {
  if (f === 'package.json') {
    if (packageJsonBody(baseline) !== packageJsonBody('HEAD')) nativeHits.push(f);
    continue;
  }
  const diff = git('diff', `${baseline}..HEAD`, '--', f);
  const lines = diff.split('\n').filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l));
  const meaningful = lines.filter((l) => {
    const body = l.slice(1).trim();
    if (
      f === 'app.config.ts' &&
      (body.startsWith('//') ||
        /^version: /.test(body) ||
        BUILD_ONLY_APP_CONFIG.test(body) ||
        /^[}\]],?$/.test(body))
    )
      return false;
    if (
      (f === 'package.json' || f === 'package-lock.json') &&
      /^"version": "\d+\.\d+\.\d+",?$/.test(body)
    )
      return false;
    if (f === 'package-lock.json' && /^"name": /.test(body)) return false;
    return true;
  });
  if (meaningful.length > 0 || !['package.json', 'package-lock.json', 'app.config.ts'].includes(f))
    nativeHits.push(f);
}
if (nativeHits.length > 0 && !flag('--allow-native-diff')) {
  fail(
    `빌드 커밋 이후 네이티브에 영향 주는 변경이 있다 → 스토어 빌드가 필요하다 (정말 JS 뿐이면 --allow-native-diff):\n  ${nativeHits.join('\n  ')}`,
  );
}
log(
  nativeHits.length
    ? `네이티브 변경 무시(--allow-native-diff): ${nativeHits.join(', ')}`
    : '네이티브 변경 없음',
);

// 운영 DB 에 적용된 마이그레이션 번호를 읽는 부분은 접속 방법이라 발췌에서 뺐다.
const { ok, applied, reason } = readAppliedMigrations();
let lagging = [];
if (!ok) {
  if (!flag('--allow-db-lag'))
    fail(`prod DB 마이그레이션 기록을 못 읽었다 (--allow-db-lag 로 건너뛸 수 있다)\n${reason}`);
  log(`DB 확인 건너뜀(--allow-db-lag, 기록을 못 읽음): ${reason}`);
} else {
  lagging = fs
    .readdirSync('supabase/migrations')
    .map((f) => f.match(/^(\d+)_.*\.sql$/)?.[1])
    .filter((v) => v && !applied.has(v));
  if (lagging.length > 0 && !flag('--allow-db-lag')) {
    fail(
      `prod 에 아직 안 올라간 마이그레이션이 있다 → 먼저 서버에 적용 (--allow-db-lag 로 무시 가능):\n  ${lagging.join(', ')}`,
    );
  }
  log(
    lagging.length ? `DB 지연 무시(--allow-db-lag): ${lagging.join(', ')}` : 'prod 마이그레이션 최신',
  );
}

fs.rmSync(OTA_DIR, { recursive: true, force: true });
fs.mkdirSync(OTA_DIR, { recursive: true });
const pulledPath = path.join(OTA_DIR, 'env.eas');
const pull = eas([
  'env:pull',
  '--environment',
  'production',
  '--path',
  pulledPath,
  '--non-interactive',
]);
const pulled = parseDotenv(fs.readFileSync(pulledPath, 'utf8'));
const secretNames = (
  (pull.stdout + pull.stderr).match(
    /Set their values manually in your \.env file: ([^\n]+)/,
  )?.[1] ?? ''
)
  .split(',')
  .map((s) => s.trim().replace(/\.$/, ''))
  .filter((s) => s.startsWith('EXPO_PUBLIC_'));
const OTA_SECRETS = process.env.OTA_ENV_FILE ?? '.env.ota';
const localEnv = {
  ...(fs.existsSync('.env') ? parseDotenv(fs.readFileSync('.env', 'utf8')) : {}),
  ...(fs.existsSync(OTA_SECRETS) ? parseDotenv(fs.readFileSync(OTA_SECRETS, 'utf8')) : {}),
};
const merged = Object.fromEntries(Object.entries(pulled).filter(([, v]) => v !== ''));
for (const k of secretNames) {
  if (merged[k]) continue;
  if (!localEnv[k])
    fail(
      `EAS 가 secret 이라 못 내주는 ${k} 가 보충 파일 · 로컬 .env 어디에도 없다`,
    );
  merged[k] = localEnv[k];
}
const easJson = JSON.parse(fs.readFileSync('eas.json', 'utf8'));
Object.assign(merged, easJson.build?.production?.env ?? {});
const supabaseHost = (() => {
  try {
    return new URL(merged.EXPO_PUBLIC_SUPABASE_URL).host;
  } catch {
    return '';
  }
})();
const PROD_SUPABASE_HOSTS = ['api.example.com'];
if (!PROD_SUPABASE_HOSTS.includes(supabaseHost))
  fail(`EXPO_PUBLIC_SUPABASE_URL 이 prod 가 아니다: ${merged.EXPO_PUBLIC_SUPABASE_URL}`);
const shareHost = new URL(merged.EXPO_PUBLIC_SHARE_BASE_URL).host;
log(
  `환경 ${Object.keys(merged).length}키 (EAS ${Object.keys(pulled).length}, secret 보충 ${secretNames.join(',') || '-'}, eas.json ${Object.keys(easJson.build?.production?.env ?? {}).join(',')})`,
);

const cleanEnv = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => !k.startsWith('EXPO_PUBLIC_') && k !== 'APP_ENV'),
);
const buildEnv = {
  ...cleanEnv,
  ...merged,
  OTA_APP_VERSION: appVersion,
  CI: '1',
  EXPO_NO_DOTENV: '1',
};
const parked = [];
for (const f of ['.env', '.env.local', '.env.production', '.env.development']) {
  if (fs.existsSync(f)) {
    fs.renameSync(f, path.join(OTA_DIR, `${f}.parked`));
    parked.push(f);
  }
}
const restore = () => {
  for (const f of parked) {
    const p = path.join(OTA_DIR, `${f}.parked`);
    if (fs.existsSync(p)) fs.renameSync(p, f);
  }
};
process.on('exit', restore);
process.on('SIGINT', () => {
  restore();
  process.exit(130);
});

try {
  log(`export (버전 ${appVersion}, 플랫폼 ${platform})`);
  run('npx', ['expo', 'export', '--platform', platform, '--output-dir', DIST], { env: buildEnv });

  const bundles = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (p.endsWith('.hbc') || (p.includes('/web/') && p.endsWith('.js'))) bundles.push(p);
    }
  };
  walk(path.join(DIST, '_expo', 'static', 'js'));
  const native = bundles.filter((b) => b.endsWith('.hbc'));
  if (native.length === 0) fail('네이티브 번들(.hbc)이 없다');
  for (const b of native) {
    const buf = fs.readFileSync(b);
    const has = (s) => buf.includes(Buffer.from(s));
    if (has('localhost:54321') || has('127.0.0.1:54321'))
      fail(`${b} 에 로컬 스택 URL 이 들어 있다`);
    if (has('localhost:8790') || has('127.0.0.1:8790') || has('10.0.2.2:8790'))
      fail(`${b} 에 로컬 아바타 그림 주소가 들어 있다`);
    if (!has(supabaseHost)) fail(`${b} 에 prod Supabase 호스트(${supabaseHost})가 없다`);
    if (!has(shareHost)) fail(`${b} 에 공유 도메인(${shareHost})이 없다`);
    log(`검사 통과: ${path.relative(root, b)} (${(buf.length / 1024 / 1024).toFixed(1)}MB)`);
  }

  log(
    `대상: 커밋 ${head.slice(0, 8)} → 채널 production, 런타임 ${appVersion}\n[ota] 메시지: ${message}`,
  );
  if (dryRun) {
    log('--dry-run: 게시하지 않음. 번들은 .ota/dist 에 남겨 둠');
  } else {
    const pub = eas(
      [
        'update',
        '--channel',
        'production',
        '--environment',
        'production',
        '--skip-bundler',
        '--input-dir',
        DIST,
        '--message',
        message,
        '--non-interactive',
        ...(platform !== 'all' ? ['--platform', platform] : []),
      ],
      { env: buildEnv },
    );
    console.log(
      pub.stdout
        .split('\n')
        .filter((l) => /Published|Runtime version|Update group ID|EAS Dashboard|Platform/.test(l))
        .join('\n'),
    );
    const view = eas(['channel:view', 'production', '--non-interactive']).stdout;
    console.log(
      view
        .split('\n')
        .filter((l) => /^(Runtime Version|Message|Group ID)/.test(l))
        .join('\n'),
    );
    fs.rmSync(DIST, { recursive: true, force: true });
    log(
      '게시 완료. 사용자는 앱을 한 번 켤 때 받고 그다음 실행부터 적용된다. 되돌리기: eas update:republish',
    );
  }
} finally {
  restore();
  fs.rmSync(pulledPath, { force: true });
}

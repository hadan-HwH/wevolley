import fs from 'fs';
import path from 'path';

export const MIGRATIONS_DIR = path.join(__dirname, '..', '..', 'supabase', 'migrations');

export type SqlFile = { file: string; sql: string };

export type FnDef = {
  file: string;
  line: number;
  schema: string;
  name: string;
  args: string;
  key: string;
  statement: string;
  body: string;
  header: string;
};

export type FnDrop = {
  file: string;
  line: number;
  schema: string;
  name: string;
  args: string | null;
};

export type FnEvent = { kind: 'create'; def: FnDef } | { kind: 'drop'; drop: FnDrop };

type Stmt = { start: number; line: number; raw: string; code: string };

const PLAIN = /[^-/'"$;]+/y;
const DOLLAR_TAG = /\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/y;
const IDENT_CHAR = /[A-Za-z0-9_$]/;

function dollarTagAt(sql: string, i: number): string | null {
  if (i > 0 && IDENT_CHAR.test(sql[i - 1])) return null;
  DOLLAR_TAG.lastIndex = i;
  const m = DOLLAR_TAG.exec(sql);
  return m ? m[0] : null;
}

function skipQuoted(sql: string, i: number): number {
  const n = sql.length;
  const c = sql[i];
  if (c === "'") {
    const escapes = i > 0 && /[eE]/.test(sql[i - 1]) && !(i > 1 && IDENT_CHAR.test(sql[i - 2]));
    let j = i + 1;
    while (j < n) {
      if (escapes && sql[j] === '\\') {
        j += 2;
        continue;
      }
      if (sql[j] === "'") {
        if (sql[j + 1] === "'") {
          j += 2;
          continue;
        }
        return j + 1;
      }
      j++;
    }
    return n;
  }
  if (c === '"') {
    let j = i + 1;
    while (j < n) {
      if (sql[j] === '"') {
        if (sql[j + 1] === '"') {
          j += 2;
          continue;
        }
        return j + 1;
      }
      j++;
    }
    return n;
  }
  if (c === '$') {
    const tag = dollarTagAt(sql, i);
    if (!tag) return -1;
    const close = sql.indexOf(tag, i + tag.length);
    return close < 0 ? n : close + tag.length;
  }
  return -1;
}

function lineStarts(sql: string): number[] {
  const out = [0];
  for (let i = 0; i < sql.length; i++) if (sql[i] === '\n') out.push(i + 1);
  return out;
}

function lineOf(starts: number[], offset: number): number {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= offset) lo = mid;
    else hi = mid - 1;
  }
  return lo + 1;
}

export function splitStatements(sql: string): Stmt[] {
  const n = sql.length;
  const masked: string[] = [];
  const bounds: [number, number][] = [];
  let start = -1;
  let i = 0;
  const begin = (from: number, text: string) => {
    if (start >= 0) return;
    const k = text.search(/\S/);
    if (k >= 0) start = from + k;
  };
  while (i < n) {
    PLAIN.lastIndex = i;
    const plain = PLAIN.exec(sql);
    if (plain) {
      begin(i, plain[0]);
      masked.push(plain[0]);
      i += plain[0].length;
      continue;
    }
    const c = sql[i];
    if (c === '-' && sql[i + 1] === '-') {
      const e = sql.indexOf('\n', i);
      const end = e < 0 ? n : e;
      masked.push(' '.repeat(end - i));
      i = end;
      continue;
    }
    if (c === '/' && sql[i + 1] === '*') {
      let depth = 1;
      let j = i + 2;
      while (j < n && depth > 0) {
        if (sql.startsWith('/*', j)) {
          depth++;
          j += 2;
        } else if (sql.startsWith('*/', j)) {
          depth--;
          j += 2;
        } else j++;
      }
      masked.push(sql.slice(i, j).replace(/[^\n]/g, ' '));
      i = j;
      continue;
    }
    if (c === ';') {
      masked.push(';');
      if (start >= 0) bounds.push([start, i + 1]);
      start = -1;
      i++;
      continue;
    }
    begin(i, c);
    const end = skipQuoted(sql, i);
    const next = end < 0 ? i + 1 : end;
    masked.push(sql.slice(i, next));
    i = next;
  }
  if (start >= 0) bounds.push([start, n]);
  const code = masked.join('');
  const starts = lineStarts(sql);
  return bounds.map(([s, e]) => ({
    start: s,
    line: lineOf(starts, s),
    raw: sql.slice(s, e),
    code: code.slice(s, e),
  }));
}

const IDENT = /\s*(?:"((?:[^"]|"")+)"|([A-Za-z_][A-Za-z0-9_$]*))/y;

function readIdent(code: string, at: number): { name: string; end: number } | null {
  IDENT.lastIndex = at;
  const m = IDENT.exec(code);
  if (!m) return null;
  return {
    name: m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2].toLowerCase(),
    end: IDENT.lastIndex,
  };
}

function readQualifiedName(
  code: string,
  at: number,
): { schema: string; name: string; end: number } | null {
  const first = readIdent(code, at);
  if (!first) return null;
  const dot = /\s*\.\s*/y;
  dot.lastIndex = first.end;
  if (dot.exec(code)) {
    const second = readIdent(code, dot.lastIndex);
    if (second) return { schema: first.name, name: second.name, end: second.end };
  }
  return { schema: 'public', name: first.name, end: first.end };
}

function matchParen(code: string, open: number): number {
  let depth = 0;
  let i = open;
  while (i < code.length) {
    const c = code[i];
    if (c === "'" || c === '"' || c === '$') {
      const end = skipQuoted(code, i);
      if (end > 0) {
        i = end;
        continue;
      }
    }
    if (c === '(') depth++;
    else if (c === ')') {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  return -1;
}

function splitTopLevel(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === "'" || c === '"' || c === '$') {
      const end = skipQuoted(text, i);
      if (end > 0) {
        i = end;
        continue;
      }
    }
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === ',' && depth === 0) {
      out.push(text.slice(from, i));
      from = i + 1;
    }
    i++;
  }
  out.push(text.slice(from));
  return out;
}

const MULTI_WORD_TYPES = new Set([
  'double precision',
  'character varying',
  'bit varying',
  'timestamp with time zone',
  'timestamp without time zone',
  'time with time zone',
  'time without time zone',
]);

const TYPE_ALIASES: Record<string, string> = {
  int: 'integer',
  int4: 'integer',
  int8: 'bigint',
  int2: 'smallint',
  bool: 'boolean',
  float: 'double precision',
  float8: 'double precision',
  float4: 'real',
  varchar: 'character varying',
  char: 'character',
  bpchar: 'character',
  decimal: 'numeric',
  timestamptz: 'timestamp with time zone',
  timestamp: 'timestamp without time zone',
  timetz: 'time with time zone',
  time: 'time without time zone',
};

export function normalizeType(type: string): string {
  let t = type.trim().toLowerCase().replace(/\s+/g, ' ');
  // Postgres 는 배열 차원을 타입 정체성에 넣지 않는다(int[][] = int[]): https://www.postgresql.org/docs/current/arrays.html
  let array = '';
  const arr = /(\s*\[\s*\d*\s*\])+$/.exec(t);
  if (arr) {
    array = '[]';
    t = t.slice(0, arr.index).trim();
  }
  t = t.replace(/^(?:pg_catalog|public)\./, '');
  return (TYPE_ALIASES[t] ?? t) + array;
}

function normalizeArg(raw: string): string | null {
  let a = raw.trim();
  if (!a) return null;
  const d = a.search(/\s+DEFAULT\s|\s*=/i);
  if (d >= 0) a = a.slice(0, d);
  a = a
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+ARRAY\b/gi, '[]')
    .trim();
  let toks = a.split(/\s+/).filter(Boolean);
  let mode = 'in';
  if (toks.length > 1 && /^(in|out|inout|variadic)$/i.test(toks[0])) {
    mode = toks[0].toLowerCase();
    toks = toks.slice(1);
  }
  if (mode === 'out') return null;
  const whole = toks.join(' ');
  const wholeBase = whole.toLowerCase().replace(/(\s*\[\s*\d*\s*\])+$/, '');
  const type =
    toks.length === 1 || MULTI_WORD_TYPES.has(wholeBase) ? whole : toks.slice(1).join(' ');
  return normalizeType(type);
}

export function normalizeArgs(argsText: string): string {
  return splitTopLevel(argsText)
    .map(normalizeArg)
    .filter((t): t is string => t !== null)
    .join(',');
}

export function fnKey(schema: string, name: string, args: string): string {
  return `${schema}.${name}(${args})`;
}

export function displayKey(d: { schema: string; name: string; args: string | null }): string {
  const base = d.schema === 'public' ? d.name : `${d.schema}.${d.name}`;
  return d.args === null ? base : `${base}(${d.args})`;
}

const CREATE_FN = /^CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+/i;
const DROP_FN = /^DROP\s+FUNCTION\s+(?:IF\s+EXISTS\s+)?/i;

function parseCreate(file: string, s: Stmt): FnDef | null {
  const head = CREATE_FN.exec(s.code);
  if (!head) return null;
  const q = readQualifiedName(s.code, head[0].length);
  if (!q) return null;
  const open = s.code.indexOf('(', q.end);
  if (open < 0 || s.code.slice(q.end, open).trim()) return null;
  const close = matchParen(s.code, open);
  if (close < 0) return null;
  const args = normalizeArgs(s.code.slice(open + 1, close));

  let body = '';
  let header = s.code.slice(close + 1);
  for (let i = close + 1; i < s.code.length; i++) {
    if (s.code[i] === "'" || s.code[i] === '"') {
      i = skipQuoted(s.code, i) - 1;
      continue;
    }
    if (s.code[i] !== '$') continue;
    const tag = dollarTagAt(s.code, i);
    if (!tag) continue;
    const bodyStart = i + tag.length;
    const bodyEnd = s.code.indexOf(tag, bodyStart);
    if (bodyEnd < 0) break;
    body = s.code.slice(bodyStart, bodyEnd);
    header = s.code.slice(close + 1, i) + ' ' + s.code.slice(bodyEnd + tag.length);
    break;
  }
  return {
    file,
    line: s.line,
    schema: q.schema,
    name: q.name,
    args,
    key: fnKey(q.schema, q.name, args),
    statement: s.raw,
    body,
    header,
  };
}

function parseDrop(file: string, s: Stmt): FnDrop[] {
  const head = DROP_FN.exec(s.code);
  if (!head) return [];
  const out: FnDrop[] = [];
  let at = head[0].length;
  for (;;) {
    const q = readQualifiedName(s.code, at);
    if (!q) break;
    at = q.end;
    let args: string | null = null;
    const ws = /\s*/y;
    ws.lastIndex = at;
    ws.exec(s.code);
    if (s.code[ws.lastIndex] === '(') {
      const close = matchParen(s.code, ws.lastIndex);
      if (close < 0) break;
      args = normalizeArgs(s.code.slice(ws.lastIndex + 1, close));
      at = close + 1;
    }
    out.push({ file, line: s.line, schema: q.schema, name: q.name, args });
    const comma = /\s*,/y;
    comma.lastIndex = at;
    if (!comma.exec(s.code)) break;
    at = comma.lastIndex;
  }
  return out;
}

export function parseFunctionEvents(file: string, sql: string): FnEvent[] {
  const out: FnEvent[] = [];
  for (const s of splitStatements(sql)) {
    const def = parseCreate(file, s);
    if (def) {
      out.push({ kind: 'create', def });
      continue;
    }
    for (const drop of parseDrop(file, s)) out.push({ kind: 'drop', drop });
  }
  return out;
}

export function readMigrations(dir: string = MIGRATIONS_DIR): SqlFile[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((file) => ({ file, sql: fs.readFileSync(path.join(dir, file), 'utf8') }));
}

export function migrationNumber(file: string): number {
  const m = /^(\d+)/.exec(file);
  return m ? Number(m[1]) : NaN;
}

export type Redefinition = {
  prev: FnDef;
  next: FnDef;
  missing: string[];
};

export type Replay = {
  live: Map<string, FnDef>;
  history: Map<string, FnDef[]>;
  drops: Map<string, FnDrop[]>;
  redefinitions: Redefinition[];
};

export function replayFunctions(files: SqlFile[]): Replay {
  const live = new Map<string, FnDef>();
  const history = new Map<string, FnDef[]>();
  const drops = new Map<string, FnDrop[]>();
  const redefinitions: Redefinition[] = [];
  for (const { file, sql } of files) {
    const droppedHere: FnDef[] = [];
    for (const ev of parseFunctionEvents(file, sql)) {
      if (ev.kind === 'drop') {
        const d = ev.drop;
        drops.set(d.name, [...(drops.get(d.name) ?? []), d]);
        for (const [k, def] of live) {
          if (def.name !== d.name || def.schema !== d.schema) continue;
          if (d.args !== null && def.args !== d.args) continue;
          live.delete(k);
          droppedHere.push(def);
        }
        continue;
      }
      const def = ev.def;
      let prev = live.get(def.key);
      if (!prev) {
        const same = droppedHere.filter((x) => x.schema === def.schema && x.name === def.name);
        prev = same.find((x) => x.key === def.key) ?? (same.length === 1 ? same[0] : undefined);
      }
      if (prev) redefinitions.push({ prev, next: def, missing: missingLines(prev, def) });
      live.set(def.key, def);
      history.set(def.name, [...(history.get(def.name) ?? []), def]);
    }
  }
  return { live, history, drops, redefinitions };
}

export function liveDefinitions(files: SqlFile[], name: string): FnDef[] {
  const { schema, name: bare } = splitName(name);
  return [...replayFunctions(files).live.values()].filter(
    (d) => d.name === bare && d.schema === schema,
  );
}

function splitName(name: string): { schema: string; name: string } {
  const q = readQualifiedName(name, 0);
  return q ? { schema: q.schema, name: q.name } : { schema: 'public', name: name.toLowerCase() };
}

const cache = new Map<string, Replay>();

export function latestDefinition(name: string, args?: string): FnDef {
  let r = cache.get(MIGRATIONS_DIR);
  if (!r) {
    r = replayFunctions(readMigrations());
    cache.set(MIGRATIONS_DIR, r);
  }
  const { schema, name: bare } = splitName(name);
  const found = [...r.live.values()].filter(
    (d) => d.name === bare && d.schema === schema && (args === undefined || d.args === args),
  );
  if (found.length === 0) throw new Error(`${name} 의 살아 있는 정의가 마이그레이션에 없다`);
  if (found.length > 1) {
    throw new Error(
      `${name} 의 오버로드가 여럿이다 (${found.map(displayKey).join(', ')}) - args 로 고를 것`,
    );
  }
  return found[0];
}

function stripLineComment(line: string): string {
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'") inQuote = !inQuote;
    else if (!inQuote && c === '-' && line[i + 1] === '-') return line.slice(0, i);
  }
  return line;
}

export function normalizeLine(line: string): string {
  return stripLineComment(line)
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/^,+|,+$/g, '');
}

function headerAttributes(header: string): Map<string, string> {
  const out = new Map<string, string>();
  if (/\bSECURITY\s+DEFINER\b/i.test(header)) out.set('#security definer', 'SECURITY DEFINER');
  const set =
    /\bSET\s+([A-Za-z_][\w.]*)\s*(?:=|\bTO\b)\s*((?:'[^']*'|[\w.$"]+)(?:\s*,\s*(?:'[^']*'|[\w.$"]+))*)/gi;
  for (const m of header.matchAll(set)) {
    const value = m[2].replace(/['"\s]/g, '').toLowerCase();
    out.set(`#set ${m[1].toLowerCase()}=${value}`, `SET ${m[1]} = ${m[2]}`);
  }
  return out;
}

function definitionLines(def: FnDef): Map<string, string> {
  const out = headerAttributes(def.header);
  for (const raw of def.body.split('\n')) {
    const key = normalizeLine(raw);
    if (key && !out.has(key)) out.set(key, raw.trim());
  }
  return out;
}

export function missingLines(prev: FnDef, next: FnDef): string[] {
  const now = definitionLines(next);
  return [...definitionLines(prev)].filter(([k]) => !now.has(k)).map(([, raw]) => raw);
}

/** `-- fn-drop-ok: 이름: 이유` 표시 (이름 → 이유). 이유가 비면 표시로 치지 않는다 */
export function dropOkMarkers(sql: string): Map<string, string> {
  const out = new Map<string, string>();
  const re =
    /^[ \t]*--[ \t]*fn-drop-ok:[ \t]*(?:public\.)?([A-Za-z_][\w$]*)[ \t]*:[ \t]*(\S[^\n]*)$/gim;
  for (const m of sql.matchAll(re)) out.set(m[1].toLowerCase(), m[2].trim());
  return out;
}

export type Violation = Redefinition;

export function checkRedefinitions(files: SqlFile[], afterNumber: number): Violation[] {
  const sqlOf = new Map(files.map((f) => [f.file, f.sql]));
  return replayFunctions(files).redefinitions.filter((r) => {
    if (!(migrationNumber(r.next.file) > afterNumber) || r.missing.length === 0) return false;
    return !dropOkMarkers(sqlOf.get(r.next.file) ?? '').has(r.next.name);
  });
}

export function formatViolations(violations: Violation[]): string {
  return violations
    .map((v) =>
      [
        `${v.next.file}:${v.next.line} ${displayKey(v.next)} (이전 정의 ${v.prev.file}:${v.prev.line})`,
        `이전 본문에서 빠진 줄이 있어요. 최신 본문(npm run fn:latest ${v.next.name})에서 시작했는지 확인하고, ` +
          `일부러 뺀 거면 -- fn-drop-ok: ${v.next.name}: 이유 를 남기세요`,
        '빠진 줄:',
        ...v.missing.map((l) => `  - ${l}`),
      ].join('\n'),
    )
    .join('\n\n');
}

// Klienti SQL vetëm për testet (Java 14). Kthen një funksion `sql` me të njëjtën formë si neon():
// sql`SELECT ... WHERE id = ${id}` → Promise me rreshtat.
//
// - Nëse TEST_DATABASE_URL tregon te Neon (neon.tech): përdoret i njëjti driver si aplikacioni.
// - Përndryshe (Postgres lokal ose në CI): përdoret `psql`, që është në makinat e GitHub Actions.
//
// Siguria: testet nuk ekzekutohen kurrë mbi DATABASE_URL të aplikacionit.
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);

export function urlTesti() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) return null;
  if (process.env.DATABASE_URL && url === process.env.DATABASE_URL) {
    throw new Error("TEST_DATABASE_URL duhet të jetë databazë e veçantë, jo ajo e aplikacionit.");
  }
  return url;
}

// Vlerat futen si literale SQL të sigurta (vetëm për testet me të dhëna fiktive).
function literal(value) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number" || typeof value === "bigint") return String(value);
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return `'${String(value).replace(/'/g, "''")}'`;
}

// Lexon daljen CSV të psql (një rresht titujsh, pastaj vlerat).
function lexoCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [header, ...data] = rows;
  if (!header) return [];
  return data.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] === "" ? null : r[i]])));
}

function psqlKlient(url) {
  return async function sql(strings, ...values) {
    const query = strings.reduce((acc, part, i) => acc + part + (i < values.length ? literal(values[i]) : ""), "");
    try {
      const { stdout } = await run("psql", [url, "-X", "-q", "--csv", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose", "-c", query]);
      return lexoCsv(stdout);
    } catch (err) {
      // P.sh. "ERROR:  22012: division by zero" → error.code = "22012", si te driver-i i Neon.
      const code = /ERROR:\s+([0-9A-Z]{5}):/.exec(err.stderr ?? "")?.[1];
      throw Object.assign(new Error((err.stderr ?? String(err)).trim()), { code });
    }
  };
}

export async function krijoSql(url) {
  if (/neon\.tech/.test(url)) {
    const { neon } = await import("@neondatabase/serverless");
    return neon(url);
  }
  return psqlKlient(url);
}

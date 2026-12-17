// Java 14: tri raste për vendimin e pranimit në RideShare.
// Thërret funksionin e vërtetë pranoNeDb (lib/pranimi.mjs) mbi një databazë PostgreSQL të izoluar
// me të dhëna fiktive, pastaj e RILEXON gjendjen nga databaza: statusin e kërkesës dhe vendet e lira.
//
// Ekzekutimi:  TEST_DATABASE_URL=... npm test
// Pa TEST_DATABASE_URL testet anashkalohen (në GitHub Actions ekzekutohen me Postgres).
import test, { after } from "node:test";
import assert from "node:assert/strict";

import { KODET_HTTP, pranoNeDb } from "../lib/pranimi.mjs";
import { krijoSql, urlTesti } from "./support/sql.mjs";

const URL = urlTesti();
const skip = URL ? false : "TEST_DATABASE_URL mungon (testet e databazës ekzekutohen në CI)";
const sql = URL ? await krijoSql(URL) : null;

// Prapashtesë unike që çdo ekzekutim të ketë të dhënat e veta dhe të mos prekë asgjë tjetër.
const run = `j14-${process.pid}-${Date.now()}`;
const id = (emri) => `${emri}-${run}`;
const DRITONI = id("dritoni");
const BENI = id("beni");
const ARTA = id("arta");
const BLERIMI = id("blerimi");

async function profil(githubId, emri, roli) {
  await sql`INSERT INTO profilet (github_id, emri, roli) VALUES (${githubId}, ${emri}, ${roli})`;
}

async function udhetim(emri, shoferId, vende) {
  const udhetimId = id(emri);
  await sql`
    INSERT INTO udhetimet (id, nisja, destinacioni, ora, vendtakimi, vende, shofer_id)
    VALUES (${udhetimId}, 'Gjilan', 'AAB', '07:30', 'Sheshi i qytetit', ${vende}, ${shoferId})
  `;
  return udhetimId;
}

async function kerkese(udhetimId, udhetarId) {
  const rows = await sql`
    INSERT INTO kerkesat (udhetim_id, udhetar_id, status)
    VALUES (${udhetimId}, ${udhetarId}, 'ne_pritje')
    RETURNING id::text AS id
  `;
  return String(rows[0].id);
}

// Rileximi nga databaza, jo nga ajo që ktheu funksioni.
async function statusi(kerkesaId) {
  const rows = await sql`SELECT status FROM kerkesat WHERE id = ${kerkesaId}::bigint`;
  return rows[0].status;
}
async function vendet(udhetimId) {
  const rows = await sql`SELECT vende FROM udhetimet WHERE id = ${udhetimId}`;
  return Number(rows[0].vende);
}

if (URL) {
  await profil(DRITONI, "Dritoni", "shofer");
  await profil(BENI, "Beni", "shofer");
  await profil(ARTA, "Arta", "udhetar");
  await profil(BLERIMI, "Blerimi", "udhetar");
}

after(async () => {
  if (!URL) return;
  // Pastrimi: fshihen vetëm rreshtat e këtij ekzekutimi.
  await sql`DELETE FROM njoftimet WHERE perdorues_id LIKE ${"%-" + run}`;
  await sql`DELETE FROM kerkesat WHERE udhetar_id LIKE ${"%-" + run}`;
  await sql`DELETE FROM udhetimet WHERE id LIKE ${"%-" + run}`;
  await sql`DELETE FROM profilet WHERE github_id LIKE ${"%-" + run}`;
});

test("1 · pranimi i vlefshëm: Dritoni pranon K2 të Artës te U7 me 1 vend → 200, K2 pranuar, 0 vende", { skip }, async () => {
  const u7 = await udhetim("U7-r1", DRITONI, 1);
  const k2 = await kerkese(u7, ARTA);

  const rezultati = await pranoNeDb(sql, k2, DRITONI);

  assert.equal(rezultati, "pranuar");
  assert.equal(KODET_HTTP[rezultati], 200);
  assert.equal(await statusi(k2), "pranuar");
  assert.equal(await vendet(u7), 0);
});

test("2 · vendi i fundit është zënë: K1 pranohet, pastaj K2 → 409, K2 mbetet në pritje, 0 vende", { skip }, async () => {
  const u7 = await udhetim("U7-r2", DRITONI, 1);
  // K2 krijohet para pranimit të K1, kur ende ka vend.
  const k1 = await kerkese(u7, BLERIMI);
  const k2 = await kerkese(u7, ARTA);

  assert.equal(await pranoNeDb(sql, k1, DRITONI), "pranuar");
  const rezultati = await pranoNeDb(sql, k2, DRITONI);

  assert.equal(rezultati, "pa_vende");
  assert.equal(KODET_HTTP[rezultati], 409);
  assert.equal(await statusi(k1), "pranuar");
  assert.equal(await statusi(k2), "ne_pritje");
  assert.equal(await vendet(u7), 0);
});

test("3 · shoferi tjetër nuk ka leje: Beni (U9) provon K2 te U7 e Dritonit → 403, K2 në pritje, 1 vend", { skip }, async () => {
  const u7 = await udhetim("U7-r3", DRITONI, 1);
  await udhetim("U9-r3", BENI, 2);
  const k2 = await kerkese(u7, ARTA);

  const rezultati = await pranoNeDb(sql, k2, BENI);

  assert.equal(rezultati, "ndaluar");
  assert.equal(KODET_HTTP[rezultati], 403);
  assert.equal(await statusi(k2), "ne_pritje");
  assert.equal(await vendet(u7), 1);
});

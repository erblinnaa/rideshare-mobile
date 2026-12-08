import "server-only";

import { getSql } from "./db";
import type { GjendjaUdhetimit, KerkesaLive } from "./gjendja-tipet";
import { profiliIm } from "./lejet";

// Lexon gjendjen aktuale të një udhëtimi nga Neon.
// Thirret nga route-i /api/udhetimi/[id]/gjendja çdo 5 sekonda.
export async function lexoGjendjen(
  udhetimId: string,
): Promise<GjendjaUdhetimit | null> {
  const id = udhetimId.trim();
  if (!id) return null;

  const sql = getSql();
  const udhetimet = await sql`
    SELECT id, nisja, destinacioni, ora, vende, shofer_id
    FROM udhetimet
    WHERE id = ${id}
  `;
  const u = udhetimet[0];
  if (!u) return null;

  const profil = await profiliIm();
  const udhetim = {
    id: String(u.id),
    nisja: String(u.nisja),
    destinacioni: String(u.destinacioni),
    ora: String(u.ora),
    vende: Number(u.vende),
  };

  if (!profil) {
    return {
      udhetim,
      roli: "vizitor",
      kerkesat: [],
      lexuarMe: new Date().toISOString(),
    };
  }

  const eshteShoferi =
    profil.roli === "shofer" && u.shofer_id === profil.github_id;

  const kerkesat = eshteShoferi
    ? await sql`
        SELECT k.id::text AS id, k.udhetar_id, p.emri, k.status,
               k.updated_at::text AS updated_at
        FROM kerkesat AS k
        INNER JOIN profilet AS p ON p.github_id = k.udhetar_id
        WHERE k.udhetim_id = ${id}
          AND k.status IN ('ne_pritje', 'pranuar')
        ORDER BY k.created_at ASC
      `
    : await sql`
        SELECT k.id::text AS id, k.udhetar_id, p.emri, k.status,
               k.updated_at::text AS updated_at
        FROM kerkesat AS k
        INNER JOIN profilet AS p ON p.github_id = k.udhetar_id
        WHERE k.udhetim_id = ${id}
          AND k.udhetar_id = ${profil.github_id}
        ORDER BY k.created_at DESC
        LIMIT 1
      `;

  return {
    udhetim,
    roli: eshteShoferi ? "shofer" : "udhetar",
    kerkesat: kerkesat as KerkesaLive[],
    lexuarMe: new Date().toISOString(),
  };
}

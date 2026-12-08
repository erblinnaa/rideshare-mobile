import "server-only";

import { getSql } from "./db";
import { profiliIm } from "./lejet";
import type { ListaNjoftimeve, Njoftim, RezultatiHapjes } from "./njoftimet-tipet";

// Vetëm lexim (përdoret nga GET /api/njoftimet). Asnjë shkrim këtu.
export async function lexoNjoftimetEMia(): Promise<ListaNjoftimeve | null> {
  const profil = await profiliIm();
  if (!profil) return null;

  const sql = getSql();
  const rows = await sql`
    SELECT n.id::text AS id, n.kerkese_id::text AS kerkese_id,
           k.udhetim_id, n.lloji, u.nisja, u.destinacioni, u.ora,
           n.created_at::text AS created_at, n.read_at::text AS read_at
    FROM njoftimet AS n
    INNER JOIN kerkesat AS k ON k.id = n.kerkese_id
    INNER JOIN udhetimet AS u ON u.id = k.udhetim_id
    WHERE n.perdorues_id = ${profil.github_id}
    ORDER BY n.created_at DESC
    LIMIT 50
  `;

  const njoftimet = rows as Njoftim[];
  return {
    njoftimet,
    palexuara: njoftimet.filter((n) => n.read_at === null).length,
  };
}

// Hapja: serveri kontrollon që njoftimi i përket përdoruesit, pastaj vendos read_at.
// read_at vendoset vetëm herën e parë; historia nuk fshihet.
export async function hapNjoftiminDb(id: string): Promise<RezultatiHapjes> {
  const profil = await profiliIm();
  if (!profil) return { ok: false, arsyeja: "hyr" };
  if (!/^\d+$/.test(id)) return { ok: false, arsyeja: "mungon" };

  const sql = getSql();
  const rows = await sql`
    UPDATE njoftimet AS n
    SET read_at = COALESCE(n.read_at, NOW())
    FROM kerkesat AS k
    WHERE n.id = ${id}::bigint
      AND n.perdorues_id = ${profil.github_id}
      AND k.id = n.kerkese_id
      AND k.udhetar_id = ${profil.github_id}
    RETURNING k.udhetim_id
  `;

  if (rows.length === 0) return { ok: false, arsyeja: "mungon" };
  return { ok: true, udhetimId: String(rows[0].udhetim_id) };
}

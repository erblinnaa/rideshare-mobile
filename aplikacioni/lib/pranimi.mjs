// Java 14: vendimi i pranimit, i ndarë nga sesioni dhe nga Next.js që të testohet me databazë reale.
// Nuk importon "server-only", next-auth ose getSql: thirrësi jep klientin SQL dhe ID-në e shoferit
// (në aplikacion: getSql() dhe profili nga sesioni; në teste: databaza e izoluar e testeve).
//
// Java 10–12: statusi, njoftimi dhe vendet ndryshojnë në një deklaratë të vetme SQL (atomike):
// - kërkesa ndryshon vetëm nëse është ende 'ne_pritje' dhe udhëtimi është i këtij shoferi me vende > 0;
// - vendet zbresin vetëm nëse kërkesa sapo u pranua;
// - nëse kërkesa u pranua, por vendi nuk u zbrit (gara për vendin e fundit),
//   pjesëtimi me 0 hedh gabimin 22012 dhe Postgres e kthen mbrapsht gjithë deklaratën.

/** Kodi HTTP për çdo rezultat të pranimit (përdoret nga API-ja dhe nga testet). */
export const KODET_HTTP = {
  pranuar: 200,
  refuzuar: 200,
  tashme_pranuar: 409,
  pa_vende: 409,
  ndaluar: 403,
  hyr: 401,
  mungon: 404,
  i_pavlefshem: 400,
  databaza: 500,
};

/** ID e kërkesës duhet të jetë numër pozitiv (BIGINT). Kontrollohet para çdo shkrimi. */
export function eshteIdKerkeseValide(id) {
  return typeof id === "string" && /^[1-9]\d{0,17}$/.test(id);
}

/**
 * Shoferi `shoferId` pranon kërkesën `kerkesaId`.
 * @param {(strings: TemplateStringsArray, ...values: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {string} kerkesaId
 * @param {string} shoferId
 */
export async function pranoNeDb(sql, kerkesaId, shoferId) {
  if (!eshteIdKerkeseValide(kerkesaId)) return "i_pavlefshem";
  const id = kerkesaId;

  let rows;
  try {
    rows = await sql`
      WITH k AS (
        UPDATE kerkesat
        SET status = 'pranuar', updated_at = NOW()
        WHERE id = ${id}::bigint
          AND status = 'ne_pritje'
          AND EXISTS (
            SELECT 1 FROM udhetimet AS u
            WHERE u.id = kerkesat.udhetim_id
              AND u.shofer_id = ${shoferId}
              AND u.vende > 0
          )
        RETURNING id, udhetim_id, udhetar_id
      ),
      n AS (
        -- Java 11: njoftimi ruhet në të njëjtën deklaratë (transaksion) me pranimin.
        INSERT INTO njoftimet (perdorues_id, kerkese_id, lloji)
        SELECT udhetar_id, id, 'pranuar' FROM k
        ON CONFLICT (kerkese_id) DO NOTHING
      ),
      v AS (
        UPDATE udhetimet
        SET vende = vende - 1
        WHERE id IN (SELECT udhetim_id FROM k)
          AND vende > 0
        RETURNING vende
      )
      SELECT CASE
        WHEN (SELECT COUNT(*) FROM k) = (SELECT COUNT(*) FROM v)
          THEN (SELECT COUNT(*) FROM k)::int
        -- Pjesëtim me 0 vetëm në runtime (k=1, v=0): Postgres e kthen mbrapsht gjithçka.
        ELSE 1 / (SELECT COUNT(*) FROM v)::int
      END AS pranuar
    `;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "22012") {
      return "pa_vende";
    }
    throw error;
  }

  if (Number(rows[0]?.pranuar) === 1) return "pranuar";

  // Asgjë nuk ndryshoi: shpjego pse.
  const gjendja = await sql`
    SELECT k.status, u.shofer_id, u.vende
    FROM kerkesat AS k
    INNER JOIN udhetimet AS u ON u.id = k.udhetim_id
    WHERE k.id = ${id}::bigint
  `;
  const g = gjendja[0];
  if (!g) return "mungon";
  if (g.shofer_id !== shoferId) return "ndaluar";
  if (g.status === "pranuar") return "tashme_pranuar";
  if (Number(g.vende) <= 0) return "pa_vende";
  return "mungon";
}

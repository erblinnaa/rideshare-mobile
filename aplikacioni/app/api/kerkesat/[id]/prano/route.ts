import { revalidatePath } from "next/cache";

import type { RezultatiPranimit } from "@/lib/gjendja-tipet";
import { pranoKerkesenDb } from "@/lib/kerkesat";

export const dynamic = "force-dynamic";

// Java 12: endpoint-i i vetëm i pranimit. Klienti dërgon vetëm ID-në e kërkesës;
// roli, pronari dhe vendet lexohen në server nga sesioni dhe Neon.
const kodet: Record<RezultatiPranimit, number> = {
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

const mesazhet: Record<RezultatiPranimit, string> = {
  pranuar: "Kërkesa u pranua. Vendet u përditësuan.",
  refuzuar: "Kërkesa u refuzua.",
  tashme_pranuar: "Kjo kërkesë është pranuar tashmë. Asgjë nuk ndryshoi.",
  pa_vende: "Nuk ka më vende të lira. Kërkesa mbetet në pritje.",
  ndaluar: "Vetëm shoferi i këtij udhëtimi mund ta pranojë kërkesën.",
  hyr: "Hyr në llogari për të vazhduar.",
  mungon: "Kërkesa nuk u gjet ose nuk është më në pritje.",
  i_pavlefshem: "ID e kërkesës nuk është valide. Përdor një numër, p.sh. 4.",
  databaza: "Databaza nuk u përgjigj. Asgjë nuk u ruajt; provo përsëri.",
};

type Context = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Context) {
  const { id } = await params;
  let rezultat: RezultatiPranimit;

  try {
    rezultat = await pranoKerkesenDb(id);
  } catch {
    rezultat = "databaza";
  }

  if (rezultat === "pranuar") {
    revalidatePath("/");
    revalidatePath("/panel");
  }

  return Response.json(
    { rezultat, mesazh: mesazhet[rezultat] },
    { status: kodet[rezultat], headers: { "Cache-Control": "no-store" } },
  );
}

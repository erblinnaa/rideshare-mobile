import { lexoNjoftimetEMia } from "@/lib/njoftimet";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const noStore = { "Cache-Control": "no-store" };

// GET vetëm lexon. Njoftimet krijohen vetëm kur shoferi përgjigjet (POST/Server Action).
export async function GET() {
  try {
    const lista = await lexoNjoftimetEMia();
    if (!lista) return new Response(null, { status: 401, headers: noStore });
    return Response.json(lista, { headers: noStore });
  } catch {
    return new Response(null, { status: 500, headers: noStore });
  }
}

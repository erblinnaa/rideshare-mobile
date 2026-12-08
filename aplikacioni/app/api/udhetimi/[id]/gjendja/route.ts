import { lexoGjendjen } from "@/lib/gjendja";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const noStore = { "Cache-Control": "no-store" };

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;

  try {
    const gjendja = await lexoGjendjen(id);
    if (!gjendja) {
      return new Response(null, { status: 404, headers: noStore });
    }
    return Response.json(gjendja, { headers: noStore });
  } catch {
    return new Response(null, { status: 500, headers: noStore });
  }
}

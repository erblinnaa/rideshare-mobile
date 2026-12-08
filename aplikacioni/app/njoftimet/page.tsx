import { getServerSession } from "next-auth/next";

import Hyrja from "@/components/Hyrja";
import NjoftimetLive from "@/components/NjoftimetLive";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NjoftimetPage() {
  let session = null;
  try {
    session = await getServerSession(authOptions);
  } catch {
    session = null;
  }

  if (!session?.user) {
    return (
      <main className="page-shell page-shell--narrow">
        <div className="empty-state">
          <p className="eyebrow">RIDE SHARE · NJOFTIMET</p>
          <h1>Kyçu për të parë njoftimet</h1>
          <Hyrja callbackUrl="/njoftimet" />
        </div>
      </main>
    );
  }

  return (
    <main className="page-shell page-shell--narrow">
      <header className="page-header">
        <p className="eyebrow">RIDE SHARE · NJOFTIMET</p>
        <h1>Njoftimet e mia</h1>
        <p className="intro">
          Njoftimet ruhen në Neon dhe shfaqen vetëm për llogarinë tënde.
        </p>
      </header>
      <NjoftimetLive pamja="lista" />
    </main>
  );
}

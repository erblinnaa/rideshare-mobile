"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";

import { refuzoKerkesen } from "@/app/panel/actions";
import type {
  GjendjaUdhetimit,
  RezultatiPranimit,
  StatusiLive,
} from "@/lib/gjendja-tipet";

// Java 10: sinkronizim me polling.
// Rilexon /api/udhetimi/[id]/gjendja çdo 5 sekonda në të dy ekranet.
const INTERVALI_MS = 5000;

const statuset: Record<StatusiLive, string> = {
  ne_pritje: "Në pritje",
  pranuar: "Pranuar",
  refuzuar: "Refuzuar",
  anuluar: "Anuluar",
};

const klasat: Record<StatusiLive, string> = {
  ne_pritje: "status-badge--pending",
  pranuar: "status-badge--accepted",
  refuzuar: "status-badge--rejected",
  anuluar: "status-badge--rejected",
};

const mesazhetPranimit: Record<RezultatiPranimit, string> = {
  pranuar: "Kërkesa u pranua. Vendet u përditësuan.",
  refuzuar: "Kërkesa u refuzua. Udhëtari u njoftua.",
  tashme_pranuar: "Kjo kërkesë është pranuar tashmë. Vendet nuk ndryshuan.",
  pa_vende: "Nuk ka më vende të lira. Kërkesa nuk u pranua.",
  ndaluar: "Nuk ke leje për këtë udhëtim.",
  hyr: "Hyr në llogari si shofer.",
  mungon: "Kërkesa nuk u gjet.",
  databaza: "Pranimi nuk u ruajt. Provo përsëri.",
  i_pavlefshem: "ID e kërkesës nuk është valide.",
};

type Props = {
  udhetimId: string;
  fillestare?: GjendjaUdhetimit | null;
};

export default function GjendjaLive({ udhetimId, fillestare = null }: Props) {
  const [gjendja, setGjendja] = useState<GjendjaUdhetimit | null>(fillestare);
  const [rilidhje, setRilidhje] = useState(false);
  const [mesazh, setMesazh] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const neLexim = useRef(false); // pengon leximet që mbivendosen
  const kontrolluesi = useRef<AbortController | null>(null);

  const lexo = useCallback(async () => {
    if (neLexim.current) return;
    neLexim.current = true;
    const ac = new AbortController();
    kontrolluesi.current = ac;

    try {
      const res = await fetch(
        `/api/udhetimi/${encodeURIComponent(udhetimId)}/gjendja`,
        { cache: "no-store", signal: ac.signal },
      );
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as GjendjaUdhetimit;
      setGjendja(data);
      setRilidhje(false); // paralajmërimi hiqet vetëm pas leximit të suksesshëm
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return;
      setRilidhje(true);
    } finally {
      neLexim.current = false;
    }
  }, [udhetimId]);

  useEffect(() => {
    let aktiv = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const cikli = async () => {
      await lexo();
      if (aktiv) timer = setTimeout(cikli, INTERVALI_MS);
    };
    cikli();

    const neOnline = () => void lexo();
    const neOffline = () => setRilidhje(true);
    window.addEventListener("online", neOnline);
    window.addEventListener("offline", neOffline);

    return () => {
      aktiv = false;
      if (timer) clearTimeout(timer);
      kontrolluesi.current?.abort();
      neLexim.current = false;
      window.removeEventListener("online", neOnline);
      window.removeEventListener("offline", neOffline);
    };
  }, [lexo]);

  function pergjigju(kerkesaId: string, pranim: boolean) {
    setMesazh(null);
    startTransition(async () => {
      let rezultat: RezultatiPranimit;
      if (pranim) {
        try {
          const res = await fetch(
            `/api/kerkesat/${encodeURIComponent(kerkesaId)}/prano`,
            { method: "POST" },
          );
          const data = (await res.json()) as { rezultat: RezultatiPranimit };
          rezultat = data.rezultat;
        } catch {
          rezultat = "databaza";
        }
      } else {
        rezultat = await refuzoKerkesen(kerkesaId);
      }
      setMesazh(mesazhetPranimit[rezultat]);
      await lexo(); // lexim i menjëhershëm, pa pritur 5 sekonda
    });
  }

  if (!gjendja) {
    return (
      <div className="panel-card" aria-live="polite">
        <p className="panel-card__meta">
          {rilidhje ? "Po rilidhemi me serverin…" : "Duke lexuar gjendjen…"}
        </p>
      </div>
    );
  }

  const { udhetim, roli, kerkesat } = gjendja;
  const imja = roli === "udhetar" ? kerkesat[0] : undefined;

  return (
    <section className="panel-card" aria-live="polite">
      {rilidhje ? (
        <p role="alert" className="status-badge status-badge--rejected">
          Lidhja u ndërpre. Po rilidhemi… (gjendja mund të jetë e vjetër)
        </p>
      ) : null}

      <p className="panel-card__meta">
        Vende të lira: <strong>{udhetim.vende}</strong>
      </p>

      {roli === "udhetar" && imja ? (
        <p className="panel-card__meta">
          Kërkesa ime:{" "}
          <span className={`status-badge ${klasat[imja.status]}`}>
            {statuset[imja.status]}
          </span>
        </p>
      ) : null}

      {roli === "shofer" ? (
        kerkesat.length === 0 ? (
          <p className="panel-empty">Nuk ka kërkesa aktive për këtë udhëtim.</p>
        ) : (
          <ul className="kerkesat-live">
            {kerkesat.map((k) => (
              <li key={k.id} className="panel-card__meta">
                {k.emri} ·{" "}
                <span className={`status-badge ${klasat[k.status]}`}>
                  {statuset[k.status]}
                </span>{" "}
                {k.status === "ne_pritje" ? (
                  <button
                    type="button"
                    className="button button--primary"
                    disabled={pending || udhetim.vende <= 0}
                    onClick={() => pergjigju(k.id, true)}
                  >
                    {udhetim.vende <= 0 ? "Pa vende" : "Prano"}
                  </button>
                ) : null}{" "}
                {k.status === "ne_pritje" ? (
                  <button
                    type="button"
                    className="button button--secondary"
                    disabled={pending}
                    onClick={() => pergjigju(k.id, false)}
                  >
                    Refuzo
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )
      ) : null}

      {mesazh ? <p role="status">{mesazh}</p> : null}

      <p className="simulation-note">
        Përditësohet automatikisht çdo 5 sekonda · lexuar më{" "}
        {new Date(gjendja.lexuarMe).toLocaleTimeString("sq-AL")}
      </p>
    </section>
  );
}

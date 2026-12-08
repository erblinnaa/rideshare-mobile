"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { hapNjoftimin } from "@/app/actions/njoftimet";
import type { ListaNjoftimeve, Njoftim } from "@/lib/njoftimet-tipet";

// Java 11: njoftimet lexohen me të njëjtin polling si në Java 10 (çdo 5 s).
const INTERVALI_MS = 5000;
const CELESI_TOAST = "rideshare-toast-shfaqur";

function tekstiNjoftimit(n: Njoftim) {
  const veprimi = n.lloji === "pranuar" ? "e pranoi" : "e refuzoi";
  return `Shoferi ${veprimi} kërkesën K-${n.kerkese_id} (${n.nisja} → ${n.destinacioni}, ${n.ora}).`;
}

// Toast-i shfaqet një herë për çdo ID të re në këtë sesion të browser-it.
function idTeShfaqura(): Set<string> {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(CELESI_TOAST) ?? "[]"));
  } catch {
    return new Set();
  }
}

function ruajIdTeShfaqura(ids: Set<string>) {
  try {
    sessionStorage.setItem(CELESI_TOAST, JSON.stringify([...ids]));
  } catch {
    // sessionStorage mund të mos jetë i disponueshëm; toast-i thjesht mund të përsëritet.
  }
}

type Props = { pamja: "badge" | "lista" };

export default function NjoftimetLive({ pamja }: Props) {
  const router = useRouter();
  const [lista, setLista] = useState<ListaNjoftimeve | null>(null);
  const [rilidhje, setRilidhje] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [gabim, setGabim] = useState<string | null>(null);
  const [duke_hapur, setDukeHapur] = useState<string | null>(null);

  const neLexim = useRef(false);
  const kontrolluesi = useRef<AbortController | null>(null);

  const lexo = useCallback(async () => {
    if (neLexim.current) return;
    neLexim.current = true;
    const ac = new AbortController();
    kontrolluesi.current = ac;

    try {
      const res = await fetch("/api/njoftimet", {
        cache: "no-store",
        signal: ac.signal,
      });
      if (res.status === 401) {
        setLista(null);
        setRilidhje(false);
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as ListaNjoftimeve;
      setLista(data);
      setRilidhje(false);

      if (pamja === "badge") {
        const shfaqur = idTeShfaqura();
        const iRi = data.njoftimet.find(
          (n) => n.read_at === null && !shfaqur.has(n.id),
        );
        if (iRi) {
          data.njoftimet.forEach((n) => {
            if (n.read_at === null) shfaqur.add(n.id);
          });
          ruajIdTeShfaqura(shfaqur);
          setToast(tekstiNjoftimit(iRi));
        }
      }
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return;
      setRilidhje(true);
    } finally {
      neLexim.current = false;
    }
  }, [pamja]);

  useEffect(() => {
    let aktiv = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const cikli = async () => {
      await lexo();
      if (aktiv) timer = setTimeout(cikli, INTERVALI_MS);
    };
    cikli();

    const neOnline = () => void lexo();
    window.addEventListener("online", neOnline);

    return () => {
      aktiv = false;
      if (timer) clearTimeout(timer);
      kontrolluesi.current?.abort();
      neLexim.current = false;
      window.removeEventListener("online", neOnline);
    };
  }, [lexo]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  async function hap(n: Njoftim) {
    setGabim(null);
    setDukeHapur(n.id);
    const rezultati = await hapNjoftimin(n.id);
    setDukeHapur(null);

    if (!rezultati.ok) {
      setGabim("Njoftimi nuk u hap. Provo përsëri.");
      return;
    }

    // Numri ulet vetëm pasi serveri e konfirmoi read_at.
    setLista((l) =>
      l
        ? {
            njoftimet: l.njoftimet.map((x) =>
              x.id === n.id ? { ...x, read_at: x.read_at ?? new Date().toISOString() } : x,
            ),
            palexuara: Math.max(0, l.palexuara - (n.read_at === null ? 1 : 0)),
          }
        : l,
    );
    router.push(
      `/udhetimi/${encodeURIComponent(rezultati.udhetimId)}/kerkesa?njoftim=${n.id}`,
    );
  }

  if (pamja === "badge") {
    if (!lista) return null;
    return (
      <>
        <Link className="njoftimet-link" href="/njoftimet">
          Njoftimet
          {lista.palexuara > 0 ? (
            <span className="njoftimet-numri" aria-label={`${lista.palexuara} të palexuara`}>
              {lista.palexuara}
            </span>
          ) : null}
        </Link>
        {toast ? (
          <div className="toast" role="status">
            {toast}{" "}
            <Link href="/njoftimet" onClick={() => setToast(null)}>
              Shiko
            </Link>
          </div>
        ) : null}
      </>
    );
  }

  return (
    <section aria-live="polite">
      {rilidhje ? (
        <p role="alert" className="status-badge status-badge--rejected">
          Lidhja u ndërpre. Po rilidhemi…
        </p>
      ) : null}
      {gabim ? <p role="alert">{gabim}</p> : null}

      {!lista ? (
        <p className="panel-card__meta">Duke lexuar njoftimet…</p>
      ) : (
        <>
          <p className="panel-card__meta">
            Të palexuara: <strong>{lista.palexuara}</strong>
          </p>
          {lista.njoftimet.length === 0 ? (
            <div className="empty-state">
              <h2>Nuk ke njoftime.</h2>
              <p>Kur shoferi i përgjigjet kërkesës tënde, njoftimi del këtu.</p>
            </div>
          ) : (
            <ul className="njoftimet-lista">
              {lista.njoftimet.map((n) => (
                <li
                  key={n.id}
                  className={`panel-card ${n.read_at ? "" : "njoftim--palexuar"}`}
                >
                  <p className="eyebrow">
                    {n.read_at ? "LEXUAR" : "I RI"} · K-{n.kerkese_id}
                  </p>
                  <p>{tekstiNjoftimit(n)}</p>
                  <p className="panel-card__meta">
                    {new Date(n.created_at).toLocaleString("sq-AL")}
                  </p>
                  <button
                    type="button"
                    className="button button--primary"
                    disabled={duke_hapur === n.id}
                    onClick={() => hap(n)}
                  >
                    {duke_hapur === n.id ? "Duke hapur…" : "Hap kërkesën"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

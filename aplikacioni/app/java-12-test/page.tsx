"use client";

import { useState } from "react";

// Java 12: faqe testi. Thërret të njëjtin endpoint që përdor paneli i shoferit.
// Nuk ka rrugë tjetër ruajtjeje; faqja vetëm dërgon ID dhe shfaq përgjigjen.

type Rresht = {
  etiketa: string;
  status: number | string;
  rezultat: string;
  nisi: number;
  mbaroi: number;
};

async function prano(id: string, etiketa: string, t0: number): Promise<Rresht> {
  const nisi = Math.round(performance.now() - t0);
  try {
    const res = await fetch(`/api/kerkesat/${encodeURIComponent(id)}/prano`, {
      method: "POST",
    });
    const data = await res.json().catch(() => ({}));
    return {
      etiketa,
      status: res.status,
      rezultat: data.rezultat ?? "-",
      nisi,
      mbaroi: Math.round(performance.now() - t0),
    };
  } catch {
    return { etiketa, status: "rrjeti", rezultat: "gabim", nisi, mbaroi: Math.round(performance.now() - t0) };
  }
}

async function vendet(udhetimId: string) {
  try {
    const res = await fetch(`/api/udhetimi/${encodeURIComponent(udhetimId)}/gjendja`, {
      cache: "no-store",
    });
    if (!res.ok) return `HTTP ${res.status}`;
    const d = await res.json();
    return `vende: ${d.udhetim.vende}; kërkesat: ${d.kerkesat
      .map((k: { id: string; status: string }) => `K-${k.id}=${k.status}`)
      .join(", ") || "(të dukshme vetëm për shoferin)"}`;
  } catch {
    return "gabim rrjeti";
  }
}

const stiliFushes = {
  display: "block",
  width: "100%",
  minHeight: 44,
  margin: "4px 0 12px",
  padding: "8px 12px",
  border: "1px solid #94a3b8",
  borderRadius: 8,
  fontSize: 16,
};

export default function Java12Test() {
  const [idA, setIdA] = useState("");
  const [idB, setIdB] = useState("");
  const [udhetimId, setUdhetimId] = useState("");
  const [rreshtat, setRreshtat] = useState<Rresht[]>([]);
  const [gjendja, setGjendja] = useState("");
  const [duke, setDuke] = useState(false);

  async function ekzekuto(fn: (t0: number) => Promise<Rresht[]>) {
    setDuke(true);
    const t0 = performance.now();
    const r = await fn(t0);
    setRreshtat(r);
    setGjendja(udhetimId ? await vendet(udhetimId) : "");
    setDuke(false);
  }

  return (
    <main className="page-shell page-shell--narrow">
      <header className="page-header">
        <p className="eyebrow">RIDE SHARE · JAVA 12 · TEST</p>
        <h1>Testi i pranimit</h1>
        <p className="intro">Vetëm të dhëna fiktive. Rezultati final lexohet nga serveri.</p>
      </header>

      <div className="panel-card">
        <label htmlFor="udh">ID e udhëtimit (për leximin final)</label>
        <input style={stiliFushes} inputMode="numeric" id="udh" value={udhetimId} onChange={(e) => setUdhetimId(e.target.value)} />
        <label htmlFor="a">ID e kërkesës A</label>
        <input style={stiliFushes} inputMode="numeric" id="a" value={idA} onChange={(e) => setIdA(e.target.value)} />
        <label htmlFor="b">ID e kërkesës B</label>
        <input style={stiliFushes} inputMode="numeric" id="b" value={idB} onChange={(e) => setIdB(e.target.value)} />

        <div className="action-row">
          <button className="button button--primary" disabled={duke}
            onClick={() => ekzekuto(async (t0) => [await prano(idA, "A", t0)])}>
            Prano A
          </button>
          <button className="button button--secondary" disabled={duke}
            onClick={() => ekzekuto(async (t0) => [await prano(idA, "A (1)", t0), await prano(idA, "A (2, riprovë)", t0)])}>
            Prano A dy herë
          </button>
          <button className="button button--secondary" disabled={duke}
            onClick={() => ekzekuto((t0) => Promise.all([prano(idA, "A", t0), prano(idB, "B", t0)]))}>
            Gara A + B (Promise.all)
          </button>
          <button className="button button--secondary" disabled={duke}
            onClick={() => ekzekuto(async (t0) => [await prano("abc", "ID 'abc'", t0), await prano("-1", "ID '-1'", t0)])}>
            ID të pavlefshme
          </button>
        </div>
      </div>

      {rreshtat.length > 0 ? (
        <section className="panel-card" aria-live="polite">
          <h2>Përgjigjet</h2>
          <ul>
            {rreshtat.map((r, i) => (
              <li key={i} className="panel-card__meta">
                {r.etiketa}: HTTP <strong>{r.status}</strong> · {r.rezultat} · nisi {r.nisi} ms, mbaroi {r.mbaroi} ms
              </li>
            ))}
          </ul>
          {gjendja ? <p className="panel-card__meta">Gjendja nga serveri: <strong>{gjendja}</strong></p> : null}
        </section>
      ) : null}
    </main>
  );
}

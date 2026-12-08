// Tipet e përbashkëta për gjendjen live (Java 10).
// Pa "server-only", që komponenti klient t'i importojë.

export type StatusiLive = "ne_pritje" | "pranuar" | "refuzuar" | "anuluar";

export type KerkesaLive = {
  id: string;
  udhetar_id: string;
  emri: string;
  status: StatusiLive;
  updated_at: string;
};

export type GjendjaUdhetimit = {
  udhetim: {
    id: string;
    nisja: string;
    destinacioni: string;
    ora: string;
    vende: number;
  };
  roli: "shofer" | "udhetar" | "vizitor";
  // Shoferi i sheh të gjitha kërkesat; udhëtari vetëm të vetën.
  kerkesat: KerkesaLive[];
  lexuarMe: string;
};

export type RezultatiPranimit =
  | "pranuar"
  | "refuzuar"
  | "tashme_pranuar"
  | "pa_vende"
  | "ndaluar"
  | "hyr"
  | "mungon"
  | "i_pavlefshem"
  | "databaza";

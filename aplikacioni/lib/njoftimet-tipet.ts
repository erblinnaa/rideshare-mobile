// Tipet e njoftimeve (Java 11). Pa "server-only", që t'i përdorë edhe klienti.

export type Njoftim = {
  id: string;
  kerkese_id: string;
  udhetim_id: string;
  lloji: "pranuar" | "refuzuar";
  nisja: string;
  destinacioni: string;
  ora: string;
  created_at: string;
  read_at: string | null;
};

export type ListaNjoftimeve = {
  njoftimet: Njoftim[];
  palexuara: number;
};

export type RezultatiHapjes =
  | { ok: true; udhetimId: string }
  | { ok: false; arsyeja: "hyr" | "mungon" | "databaza" };

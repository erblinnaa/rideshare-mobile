-- RideShare Java 11
-- Njoftimet personale për udhëtarin kur shoferi pranon ose refuzon kërkesën.
-- Ekzekutohet manualisht në Neon SQL Editor. Nuk fshin dhe nuk ndryshon të dhëna ekzistuese.

CREATE TABLE IF NOT EXISTS njoftimet (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  perdorues_id TEXT NOT NULL,
  kerkese_id BIGINT NOT NULL,
  lloji TEXT NOT NULL CHECK (lloji IN ('pranuar', 'refuzuar')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at TIMESTAMPTZ,

  CONSTRAINT njoftimet_perdorues_fk
    FOREIGN KEY (perdorues_id) REFERENCES profilet(github_id) ON DELETE CASCADE,
  CONSTRAINT njoftimet_kerkese_fk
    FOREIGN KEY (kerkese_id) REFERENCES kerkesat(id) ON DELETE CASCADE,
  -- Një përgjigje për kërkesë = një njoftim. Përgjigjja e përsëritur nuk krijon kopje.
  CONSTRAINT njoftimet_kerkese_unique UNIQUE (kerkese_id)
);

CREATE INDEX IF NOT EXISTS njoftimet_perdorues_idx
  ON njoftimet (perdorues_id, created_at DESC);

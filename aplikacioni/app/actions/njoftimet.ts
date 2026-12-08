"use server";

import { hapNjoftiminDb } from "@/lib/njoftimet";
import type { RezultatiHapjes } from "@/lib/njoftimet-tipet";

export async function hapNjoftimin(id: string): Promise<RezultatiHapjes> {
  try {
    return await hapNjoftiminDb(id);
  } catch {
    return { ok: false, arsyeja: "databaza" };
  }
}

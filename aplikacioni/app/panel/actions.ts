"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { RezultatiPranimit } from "@/lib/gjendja-tipet";
import { pranoKerkesenDb, refuzoKerkesenDb } from "@/lib/kerkesat";
import { ndryshoOren } from "@/lib/lejet";

export async function ruajOren(formData: FormData) {
  const id = String(formData.get("udhetimId") ?? formData.get("id") ?? "");
  const ora = String(formData.get("ora") ?? "");

  let mesazh: Awaited<ReturnType<typeof ndryshoOren>> | "databaza";
  try {
    mesazh = await ndryshoOren(id, ora);
  } catch {
    mesazh = "databaza";
  }

  if (mesazh === "ruajtur") {
    revalidatePath("/");
    revalidatePath(`/udhetimi/${id}`);
    revalidatePath("/panel");
  }

  redirect(`/panel?m=${mesazh}`);
}

export async function pranoKerkesen(
  kerkesaId: string,
): Promise<RezultatiPranimit> {
  try {
    const rezultat = await pranoKerkesenDb(kerkesaId);
    if (rezultat === "pranuar") {
      revalidatePath("/");
      revalidatePath("/panel");
    }
    return rezultat;
  } catch {
    return "databaza";
  }
}

export async function refuzoKerkesen(
  kerkesaId: string,
): Promise<RezultatiPranimit> {
  try {
    return await refuzoKerkesenDb(kerkesaId);
  } catch {
    return "databaza";
  }
}

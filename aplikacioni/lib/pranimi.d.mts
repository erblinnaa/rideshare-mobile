// Tipet për lib/pranimi.mjs (vendimi i pranimit, Java 14).
import type { RezultatiPranimit } from "./gjendja-tipet";

export type SqlTag = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<Record<string, unknown>[]>;

export const KODET_HTTP: Record<RezultatiPranimit, number>;
export function eshteIdKerkeseValide(id: unknown): id is string;
export function pranoNeDb(
  sql: SqlTag,
  kerkesaId: string,
  shoferId: string,
): Promise<RezultatiPranimit>;

import { z } from "zod";
import { esc, ctaButton } from "./layout";
import type { Brand, CampaignProps } from "../types";

// Éditeur par blocs : un modèle = une liste de blocs typés, rendus dans le layout
// de marque. Tout est échappé (pas de HTML libre) → sûr par construction.

const httpUrl = z
  .string()
  .trim()
  .min(1)
  .max(1000)
  .refine((s) => /^https?:\/\//i.test(s), { message: "URL invalide (doit commencer par http(s)://)" });

export const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("heading"), text: z.string().max(200) }),
  z.object({ type: z.literal("paragraph"), text: z.string().max(5000) }),
  z.object({ type: z.literal("button"), label: z.string().min(1).max(80), url: httpUrl }),
  z.object({ type: z.literal("image"), url: httpUrl, alt: z.string().max(200).default("") }),
  z.object({ type: z.literal("divider") }),
]);
export type Block = z.infer<typeof blockSchema>;

export const blocksSchema = z.array(blockSchema).max(50);

const DEF = { accent: "#b8860b", ink: "#2b2b2b", muted: "#ece6da" };

/** Échappe le texte puis injecte le prénom (échappé) à la place de `{prénom}`. */
function renderText(raw: string, firstName?: string): string {
  const safe = esc(raw);
  const name = firstName?.trim();
  return safe.replaceAll("{prénom}", name ? esc(name) : "");
}

function renderBlock(brand: Brand, b: Block, firstName?: string): string {
  const accent = brand.accent ?? DEF.accent;
  const ink = brand.ink ?? DEF.ink;
  switch (b.type) {
    case "heading":
      return `<h1 style="font-family:Georgia,'Times New Roman',serif;font-size:22px;color:${accent};margin:0 0 14px;font-weight:bold;">${renderText(b.text, firstName)}</h1>`;
    case "paragraph":
      return `<p style="margin:0 0 16px;color:${ink};font-size:16px;line-height:1.65;">${renderText(b.text, firstName).replaceAll("\n", "<br>")}</p>`;
    case "button":
      return ctaButton(brand, b.label, b.url);
    case "image":
      return `<div style="margin:0 0 16px;"><img src="${esc(b.url)}" alt="${esc(b.alt ?? "")}" style="display:block;max-width:100%;height:auto;border-radius:8px;" /></div>`;
    case "divider":
      return `<hr style="border:none;border-top:1px solid ${DEF.muted};margin:20px 0;" />`;
  }
}

/** Rend le CORPS HTML (à envelopper par emailLayout) d'une liste de blocs. */
export function renderBlocks(blocks: Block[], props: CampaignProps, brand: Brand): string {
  return blocks.map((b) => renderBlock(brand, b, props.firstName)).join("\n");
}

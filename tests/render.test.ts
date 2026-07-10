import { describe, it, expect } from "vitest";
import { emailLayout, blocksSchema, renderBlocks, type Block, type Brand } from "../src/index";

const BRAND: Brand = {
  productName: "Le Romancier",
  siteUrl: "https://leromancier.fr",
  emoji: "✍️",
  tagline: "un service Syntalink",
  accent: "#b8860b",
};

describe("emailLayout", () => {
  it("produit un HTML complet brandé avec le lien de désinscription", () => {
    const html = emailLayout(BRAND, { title: "Objet", bodyHtml: "<p>Corps</p>", unsubscribeUrl: "https://x/u" });
    expect(html).toContain("<!doctype html>");
    expect(html).toContain("Le Romancier");
    expect(html).toContain("https://x/u");
    expect(html).toContain("un service Syntalink");
  });
  it("échappe le lien de désinscription (& → &amp;)", () => {
    const html = emailLayout(BRAND, { title: "t", bodyHtml: "", unsubscribeUrl: "https://x/u?a=1&b=2" });
    expect(html).toContain("a=1&amp;b=2");
  });
});

describe("blocksSchema", () => {
  it("valide un tableau correct", () => {
    expect(
      blocksSchema.safeParse([
        { type: "heading", text: "T" },
        { type: "button", label: "Go", url: "https://x/go" },
        { type: "divider" },
      ]).success,
    ).toBe(true);
  });
  it("rejette une URL non http et un type inconnu", () => {
    expect(blocksSchema.safeParse([{ type: "image", url: "javascript:1" }]).success).toBe(false);
    expect(blocksSchema.safeParse([{ type: "video" }]).success).toBe(false);
  });
});

describe("renderBlocks", () => {
  const render = (blocks: Block[], firstName?: string) => renderBlocks(blocks, { firstName, unsubscribeUrl: "#" }, BRAND);

  it("titre, {prénom} personnalisé et échappement", () => {
    expect(render([{ type: "heading", text: "Titre" }])).toContain("Titre");
    expect(render([{ type: "paragraph", text: "Bonjour {prénom} !" }], "Léa")).toContain("Bonjour Léa !");
    expect(render([{ type: "paragraph", text: "x{prénom}" }])).not.toContain("{prénom}");
    expect(render([{ type: "paragraph", text: "<b>x</b>" }])).toContain("&lt;b&gt;x&lt;/b&gt;");
  });
  it("saut de ligne, bouton, image, séparateur", () => {
    expect(render([{ type: "paragraph", text: "l1\nl2" }])).toContain("l1<br>l2");
    expect(render([{ type: "button", label: "Écrire", url: "https://x/go" }])).toContain("https://x/go");
    expect(render([{ type: "image", url: "https://x/i.png", alt: "a" }])).toContain("<img");
    expect(render([{ type: "divider" }])).toContain("<hr");
  });
});

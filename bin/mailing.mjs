#!/usr/bin/env node
// CLI syntalink-mailing : `check` (preflight des prérequis) et `init` (dépose la
// config + les migrations SQL dans une app). Zéro dépendance obligatoire ; postgres
// est importé dynamiquement depuis l'app (optionnel).

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CWD = process.cwd();
const C = { g: "\x1b[32m", r: "\x1b[31m", y: "\x1b[33m", d: "\x1b[2m", x: "\x1b[0m", b: "\x1b[1m" };

function line(ok, label, detail = "") {
  const mark = ok === true ? `${C.g}✓${C.x}` : ok === false ? `${C.r}✗${C.x}` : `${C.y}∼${C.x}`;
  console.log(`  ${mark} ${label}${detail ? `  ${C.d}${detail}${C.x}` : ""}`);
}

/** Parse un .env (KEY=VALUE, ignore commentaires/guillemets simples). */
function parseEnvFile(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const l = raw.trim();
    if (!l || l.startsWith("#")) continue;
    const i = l.indexOf("=");
    if (i < 0) continue;
    let v = l.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[l.slice(0, i).trim()] = v;
  }
  return out;
}

function loadEnv() {
  return { ...parseEnvFile(path.join(CWD, ".env")), ...parseEnvFile(path.join(CWD, ".env.local")), ...process.env };
}

function readConfig() {
  const p = path.join(CWD, "mailing.config.json");
  if (!fs.existsSync(p)) {
    console.error(`${C.r}Aucun mailing.config.json trouvé.${C.x} Lancez « npx syntalink-mailing init » d'abord.`);
    process.exit(2);
  }
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

async function checkDb(env, cfg, results) {
  const url = env.DATABASE_URL_DIRECT || env.DATABASE_URL;
  if (!url) {
    line(null, "Base de données", "DATABASE_URL absent → vérif tables ignorée");
    return;
  }
  let postgres;
  try {
    postgres = (await import(path.join(CWD, "node_modules", "postgres", "src", "index.js"))).default;
  } catch {
    try {
      postgres = (await import("postgres")).default;
    } catch {
      line(null, "Base de données", "module 'postgres' introuvable → vérif tables ignorée");
      return;
    }
  }
  const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
  try {
    const present = (
      await sql`select table_name from information_schema.tables where table_schema = 'public' and table_name = any(${cfg.tables})`
    ).map((r) => r.table_name);
    const missing = cfg.tables.filter((t) => !present.includes(t));
    const okTables = missing.length === 0;
    results.push(okTables);
    line(okTables, `Tables (${present.length}/${cfg.tables.length})`, missing.length ? `manquantes : ${missing.join(", ")}` : "");

    const col = (
      await sql`select 1 from information_schema.columns where table_schema='public' and table_name=${cfg.optInTable} and column_name=${cfg.optInColumn}`
    ).length > 0;
    results.push(col);
    line(col, `Colonne opt-in ${cfg.optInTable}.${cfg.optInColumn}`, col ? "" : "absente");
  } catch (e) {
    line(false, "Base de données", String(e).slice(0, 80));
    results.push(false);
  } finally {
    await sql.end();
  }
}

async function checkResend(env, results) {
  const key = env.RESEND_API_KEY;
  if (!key) return; // déjà signalé par le check env
  try {
    const res = await fetch("https://api.resend.com/domains", { headers: { Authorization: `Bearer ${key}` } });
    const ok = res.ok;
    results.push(ok);
    let detail = ok ? "" : `HTTP ${res.status}`;
    if (ok) {
      const j = await res.json().catch(() => ({}));
      const verified = (j.data ?? []).filter((d) => d.status === "verified").length;
      detail = `${verified} domaine(s) vérifié(s)`;
    }
    line(ok, "Clé Resend valide", detail);
  } catch (e) {
    results.push(false);
    line(false, "Clé Resend valide", String(e).slice(0, 60));
  }
}

function checkFile(file, needle, label, results) {
  const p = path.join(CWD, file);
  if (!fs.existsSync(p)) {
    results.push(false);
    line(false, label, `${file} introuvable`);
    return;
  }
  const ok = fs.readFileSync(p, "utf8").includes(needle);
  results.push(ok);
  line(ok, label, ok ? "" : `« ${needle} » absent de ${file}`);
}

function writeStatus(cfg, results) {
  const pass = results.filter(Boolean).length;
  const total = results.length;
  const status = pass === total ? "ok" : "ko";
  const now = new Date().toISOString();
  try {
    fs.writeFileSync(path.join(CWD, "mailing.status.json"), JSON.stringify({ status, pass, total, checkedAt: now }, null, 2));
  } catch {
    /* best-effort */
  }
  // Met à jour la fiche registre (frontmatter) si un chemin est fourni.
  if (cfg.registrePath && fs.existsSync(cfg.registrePath)) {
    try {
      let md = fs.readFileSync(cfg.registrePath, "utf8");
      const set = (k, v) => {
        const re = new RegExp(`^${k}:.*$`, "m");
        if (re.test(md)) md = md.replace(re, `${k}: ${v}`);
        else md = md.replace(/^---\r?\n/, `---\n${k}: ${v}\n`);
      };
      set("mailing_preflight", `${status} (${pass}/${total})`);
      set("mailing_checked_at", now);
      fs.writeFileSync(cfg.registrePath, md);
    } catch {
      /* best-effort */
    }
  }
  return { status, pass, total };
}

async function check() {
  const cfg = readConfig();
  const env = loadEnv();
  console.log(`\n${C.b}Preflight mailing — ${cfg.productName ?? path.basename(CWD)}${C.x}\n`);
  const results = [];

  console.log(`${C.d}Variables d'environnement${C.x}`);
  for (const key of ["RESEND_API_KEY", "UNSUBSCRIBE_SECRET", "RESEND_WEBHOOK_SECRET", "NEXT_PUBLIC_SITE_URL"]) {
    const ok = !!env[key];
    results.push(ok);
    line(ok, key, ok ? "" : "absent");
  }
  const dbEnv = !!(env.DATABASE_URL || env.DATABASE_URL_DIRECT);
  results.push(dbEnv);
  line(dbEnv, "DATABASE_URL", dbEnv ? "" : "absent");

  console.log(`\n${C.d}Services${C.x}`);
  await checkResend(env, results);

  console.log(`\n${C.d}Base de données${C.x}`);
  await checkDb(env, cfg, results);

  console.log(`\n${C.d}Configuration projet${C.x}`);
  checkFile("vercel.json", cfg.cronPath ?? "/api/cron/marketing", "Cron marketing (vercel.json)", results);
  const nextCfg = fs.existsSync(path.join(CWD, "next.config.ts")) ? "next.config.ts" : "next.config.js";
  checkFile(nextCfg, "syntalink-mailing", "transpilePackages (next.config)", results);

  const { status, pass, total } = writeStatus(cfg, results);
  const color = status === "ok" ? C.g : C.r;
  console.log(`\n${C.b}Résultat : ${color}${pass}/${total}${C.x}${C.b} — ${status === "ok" ? "tout est OK ✅" : "prérequis manquants ⚠️"}${C.x}\n`);
  process.exit(status === "ok" ? 0 : 1);
}

function init() {
  const scaffold = path.join(HERE, "..", "scaffold");
  const targetCfg = path.join(CWD, "mailing.config.json");
  if (!fs.existsSync(targetCfg)) {
    fs.copyFileSync(path.join(scaffold, "mailing.config.example.json"), targetCfg);
    console.log(`${C.g}✓${C.x} mailing.config.json créé — À ADAPTER (tables, opt-in, registrePath).`);
  } else {
    console.log(`${C.y}∼${C.x} mailing.config.json existe déjà (inchangé).`);
  }
  const sqlDir = path.join(CWD, "lib", "db", "sql");
  fs.mkdirSync(sqlDir, { recursive: true });
  for (const f of fs.readdirSync(path.join(scaffold, "sql"))) {
    const dest = path.join(sqlDir, f);
    if (!fs.existsSync(dest)) {
      fs.copyFileSync(path.join(scaffold, "sql", f), dest);
      console.log(`${C.g}✓${C.x} migration copiée : lib/db/sql/${f}`);
    }
  }
  console.log(`\n${C.b}Prochaines étapes${C.x} (voir node_modules/syntalink-mailing/INSTALL.md) :`);
  console.log("  1. Appliquer les migrations (dev + prod) ; ajouter la colonne opt-in à votre table users.");
  console.log("  2. Poser RESEND_API_KEY, UNSUBSCRIBE_SECRET, RESEND_WEBHOOK_SECRET.");
  console.log("  3. transpilePackages: ['syntalink-mailing'] dans next.config ; cron dans vercel.json.");
  console.log("  4. Créer le webhook Resend → /api/webhooks/resend.");
  console.log(`  5. ${C.b}npx syntalink-mailing check${C.x}\n`);
}

const cmd = process.argv[2];
if (cmd === "check") await check();
else if (cmd === "init") init();
else {
  console.log(`Usage : syntalink-mailing <check|init>\n  check  vérifie les prérequis mailing de l'app courante\n  init   dépose mailing.config.json + les migrations SQL`);
  process.exit(cmd ? 1 : 0);
}

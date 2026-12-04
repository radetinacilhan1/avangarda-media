"use strict";
// Create-only companion to the Serbian laws import. Never updates or publishes an existing record.
const { createHash } = require("node:crypto");
const { AdminClient, normalizedTitle, LANGS } = require("./import-serbia-laws.cjs");
const catalogue = require("../data/legal-compass/conventions-forms.json");
const route = "/content-manager/collection-types/api::legal-resource.legal-resource";
const sources = new Set(["www.echr.coe.int","www.unicef.org","www.parlament.gov.rs","www.malocrnice.ls.gov.rs"]);

function checkEntry(entry) {
  const { data, bytes, sha256 } = entry;
  const url = new URL(data.officialSourceUrl);
  if (url.protocol !== "https:" || url.port || url.password || url.username || !sources.has(url.hostname)) throw Error("Nepoznat izvor: " + data.slug);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug) || !["international_document","template"].includes(data.type) ||
      !["council_of_europe","serbia","un"].includes(data.countryOrFramework) ||
      !Number.isInteger(bytes) || bytes <= 0 || bytes > 15*1024*1024 || !/^[a-f0-9]{64}$/.test(sha256)) throw Error("Neispravan zapis: " + data.slug);
  for (const lang of LANGS) for (const field of ["title","shortDescription","sourceName","legalArea","fileLabel"]) {
    const key = field + (lang === "sr" ? "" : "_" + lang);
    if (!data[key]?.trim()) throw Error("Nedostaje " + key + ": " + data.slug);
  }
}

async function verifyPdf(entry, fetchFile = fetch) {
  checkEntry(entry);
  const r = await fetchFile(entry.data.officialSourceUrl, { redirect: "error", signal: AbortSignal.timeout(40000) });
  if (!r.ok || !r.body || Number(r.headers.get("content-length")) > 15*1024*1024) throw Error("PDF nije dostupan: " + entry.data.slug);
  const parts = []; let n = 0;
  for await (const chunk of r.body) {
    n += chunk.length;
    if (n > entry.bytes) throw Error("Promenjen dokument: " + entry.data.slug);
    parts.push(chunk);
  }
  const bytes = Buffer.concat(parts);
  if (n !== entry.bytes || !bytes.subarray(0,5).equals(Buffer.from("%PDF-")) || !bytes.subarray(-4096).includes("%%EOF") ||
      createHash("sha256").update(bytes).digest("hex") !== entry.sha256) throw Error("Izvor je promenjen, potreban pregled: " + entry.data.slug);
}

function plan(entries, existing) {
  const slugs = new Set();
  return entries.map((entry) => {
    checkEntry(entry);
    const { slug, title, officialSourceUrl } = entry.data;
    if (slugs.has(slug)) throw Error("Duplikat u katalogu: " + slug);
    slugs.add(slug);
    const hits = existing.filter(x => x.slug === slug || normalizedTitle(x.title) === normalizedTitle(title) || x.officialSourceUrl === officialSourceUrl);
    if (!hits.length) return { entry, action: "create" };
    if (hits.length === 1 && hits[0].slug === slug && hits[0].type === entry.data.type && hits[0].officialSourceUrl === officialSourceUrl) return { entry, action: "skip" };
    throw Error("Postoji sličan unos, bez izmena: " + slug);
  });
}

async function run(client, entries, { apply = false, verify = verifyPdf } = {}) {
  await client.checkSchema();
  const makePlan = async () => plan(entries, await client.inventory());
  const actions = await makePlan();
  // Verify every document before the first write; a changed source needs editorial review.
  for (const { entry, action } of actions) if (action === "create") await verify(entry);
  if (!apply) return actions.map(({ entry, action }) => ({ slug: entry.data.slug, action }));
  const result = [];
  for (const { entry, action } of actions) {
    const slug = entry.data.slug;
    // Recheck immediately before creating. The Strapi UID uniqueness constraint covers races.
    if (action === "skip" || plan([entry], await client.list())[0].action === "skip") { result.push({ slug, action: "skip" }); continue; }
    const saved = await client.request(route, { method: "POST", body: { ...entry.data, publishedAt: null } });
    if (!Number.isInteger(saved?.id)) throw Error("Čuvanje nije potvrđeno: " + slug);
    const reopened = await client.one(saved.id);
    if (reopened.publishedAt || Object.entries(entry.data).some(([k,v]) => reopened[k] !== v)) throw Error("Proverite sačuvan nacrt pre nastavka: " + slug);
    result.push({ slug, action: "draft", id: saved.id });
  }
  return result;
}

const origin = "https://cms.avangarda.media";

async function interactiveLogin() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw Error("Za --login je potreban lični interaktivni terminal.");
  const { createInterface } = require("node:readline/promises");
  const { Writable } = require("node:stream");
  let silence = false;
  const output = new Writable({write(chunk,encoding,done) { if (!silence) process.stdout.write(chunk,encoding); done(); }});
  const rl = createInterface({input: process.stdin, output, terminal:true, historySize:0});
  const stop = new AbortController();
  rl.on("SIGINT", () => stop.abort());
  try {
    const email=(await rl.question("Strapi email: ",{signal:stop.signal})).trim();
    process.stdout.write("Strapi lozinka (skrivena): ");
    silence=true;
    const password=await rl.question("",{signal:stop.signal});
    if (!email || !password) throw Error("Prijava nije završena.");
    const res=await fetch(origin+"/admin/login",{method:"POST",redirect:"error",signal:AbortSignal.timeout(30000),
      headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});
    const token=res.ok && (await res.json())?.data?.token;
    if (typeof token!=="string" || !token) throw Error("Strapi prijava nije potvrđena. Proverite pristup u adminu.");
    return token;
  } finally { rl.close(); output.end(); process.stdout.write("\n"); }
}

async function main(args) {
  const modes=args.filter(a=>a!=="--login");
  if (modes.length>1 || new Set(args).size!==args.length || (modes.length && !["--verify-files","--dry-run","--create-drafts"].includes(modes[0])))
    throw Error("Koristite --verify-files, --dry-run ili --create-drafts; dodajte --login za ličnu prijavu.");
  if (modes[0]==="--verify-files") {
    for (const entry of catalogue) await verifyPdf(entry);
    console.log("Provereno PDF dokumenata: " + catalogue.length); return;
  }
  const token=args.includes("--login") ? await interactiveLogin() : process.env.AVANGARDA_CMS_ADMIN_TOKEN;
  const client = new AdminClient(origin, token);
  console.log(JSON.stringify(await run(client, catalogue, { apply: modes[0] === "--create-drafts" }), null, 2));
}
module.exports = { checkEntry, verifyPdf, plan, run };
if (require.main === module) main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1; });

// Funzione Supabase «invia-mail» (progetto zirrafa-sito, Francoforte).
// Riceve solo { type, id } dal trigger del database, legge la riga con la chiave
// di servizio e invia da info@zirrafa.com con Microsoft Graph.
// Ogni riga riceve al massimo una mail.
//
// Nessuna chiave da incollare: la prima chiamata { type: "setup" } crea la coppia di
// chiavi, chiude quella privata nel Vault del database e restituisce solo il
// certificato pubblico, da caricare nell'app Microsoft.
import { createClient } from "npm:@supabase/supabase-js@2";
import * as x509 from "npm:@peculiar/x509@1";

const FROM = Deno.env.get("MAIL_FROM") ?? "info@zirrafa.com";
const BROCHURE_URL =
  "https://corsidicomunicazionegentile.it/brochure/Brochure_Corso_Comunicazione_Gentile_Online_2027.pdf";
const MANIFESTO_URL = "https://www.zirrafa.com/manifesto";
const CALL_URL = "https://calendly.com/zirrafa";
const LINKEDIN_ORG = "101671354";
const MAX_PER_ADDRESS_PER_DAY = 3;

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
// Il nome arriva dal modulo: se contiene altro oltre a lettere, spazi, apostrofi e trattini si saluta senza nome.
const hello = (name: string) =>
  /^[\p{L}\p{M}' ’.-]+$/u.test(name.trim()) && !/\.\S/.test(name.trim()) ? `Buongiorno ${esc(name.trim())},` : "Buongiorno,";
const p = (html: string) => `<p style="margin:0 0 16px">${html}</p>`;
const h = (t: string) =>
  `<hr style="border:0;border-top:1px solid #111;margin:24px 0 16px"><h2 style="font-size:18px;margin:0 0 8px">${t}</h2>`;
const a = (url: string, text: string) => `<a href="${esc(url)}" style="color:#0b3d91">${esc(text)}</a>`;
const wrap = (body: string) =>
  `<!doctype html><html lang="it"><body style="margin:0;padding:16px;font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#111;text-align:left">${body}</body></html>`;
const INFO = a("mailto:info@zirrafa.com", "info@zirrafa.com");

function brochureMail(r: { name: string }) {
  return {
    subject: "La brochure del corso di comunicazione gentile",
    html: wrap(
      p(hello(r.name)) +
      p("grazie per aver richiesto la brochure del corso di comunicazione gentile online, che parte lunedì 1 marzo 2027.") +
      p(`Vai a questo link per scaricare la brochure: ${a(BROCHURE_URL, "scarica la brochure")}`) +
      p(`Vai a questo link se vuoi prenotare una call direttamente con Claudia Bocelli: ${a(CALL_URL, CALL_URL)}`) +
      p(`Per ulteriori comunicazioni con la Segreteria organizzativa, scrivici a ${INFO}.`) +
      p("Se vuoi la cancellazione dei tuoi dati, basta che ce lo fai sapere: sarà nostra premura provvedere quanto prima e darti conferma.") +
      p("La Segreteria organizzativa di ZIRRAFA"),
    ),
  };
}

function manifestoMail(r: { first_name: string; thanks_token: string; signed_at: string; signature_number: number }) {
  const page = `${MANIFESTO_URL}/grazie/${encodeURIComponent(r.thanks_token)}`;
  // Anno e mese italiani della firma, come sul badge: «Firma n. 123/2026».
  const [year, month] = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit" })
    .format(new Date(r.signed_at)).split("-").map(Number);
  const linkedin = "https://www.linkedin.com/profile/add?" + new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: "Manifesto della gentilezza",
    organizationId: LINKEDIN_ORG,
    issueYear: String(year),
    issueMonth: String(month),
    certUrl: MANIFESTO_URL,
    certId: `${r.signature_number}/${year}`,
  });
  return {
    subject: "Grazie per aver firmato il Manifesto della gentilezza",
    html: wrap(
      p(hello(r.first_name)) +
      p("grazie per aver firmato il Manifesto della gentilezza.") +
      p("Insieme possiamo far fiorire una nuova cultura della gentilezza per una società più rispettosa, accessibile e sostenibile per tutte e tutti!") +
      h("Stampa il manifesto") +
      p("Se vuoi stampa il manifesto e appendilo nella tua stanza così da diffondere il nostro messaggio a quante più persone possibile.") +
      p(`Vai a questo link per scaricare il manifesto da stampare: ${a(page, "scarica il manifesto")}`) +
      h("Condividi il manifesto") +
      p(`Aiutaci a diffondere il messaggio della gentilezza nel mondo. Invia questo link a chi vuoi tu per far firmare il manifesto anche ad altre persone: ${a(MANIFESTO_URL, MANIFESTO_URL)}`) +
      h("Fai sapere anche agli altri che hai firmato il manifesto") +
      p("Mostra la tua firma su LinkedIn.") +
      p(a(linkedin, "Aggiungi al profilo LinkedIn")) +
      p("Pubblica il tuo badge su Instagram e Facebook, come post o come storia.") +
      p(a(page, "Scarica il tuo badge")) +
      h("Resta in contatto con noi") +
      p(`Grazie ancora per la tua firma. Se vuoi restare in contatto con noi, scrivici a ${INFO}. Se vuoi la cancellazione dei tuoi dati, basta che ce lo fai sapere: sarà nostra premura provvedere quanto prima e darti conferma.`),
    ),
  };
}

// Avviso interno a Claudia per i messaggi del modulo zirrafa.com/scrivici.
// deno-lint-ignore no-explicit-any
function contattoMail(r: any) {
  const line = (label: string, v: unknown) => v ? p(`<strong>${label}:</strong> ${esc(v)}`) : "";
  return {
    subject: "Nuovo messaggio da zirrafa.com/scrivici",
    html: wrap(
      p("Buongiorno Claudia,") +
      p("è arrivato un messaggio dal modulo zirrafa.com/scrivici. Se rispondi a questa mail, la risposta arriva a chi ha scritto.") +
      line("Nome", `${r.first_name ?? ""} ${r.last_name ?? ""}`.trim()) +
      line("Mail", r.email) + line("Telefono", r.phone) + line("Azienda", r.company) + line("Ruolo", r.job_title) +
      p(`<strong>Messaggio:</strong><br>${esc(r.message).replace(/\r?\n/g, "<br>")}`),
    ),
    replyTo: r.email as string,
  };
}

const b64url = (d: ArrayBuffer | Uint8Array | string) =>
  btoa(String.fromCharCode(...(typeof d === "string" ? new TextEncoder().encode(d) : new Uint8Array(d))))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const RSA = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };

// Restituisce solo dati pubblici. Se la chiave esiste già non la cambia.
async function setup() {
  const old = await db.rpc("invia_mail_key");
  if (old.error) throw new Error("vault");
  if (old.data) return old.data.cert as string;
  const keys = await crypto.subtle.generateKey(
    { ...RSA, publicExponent: new Uint8Array([1, 0, 1]), modulusLength: 2048 }, true, ["sign", "verify"],
  ) as CryptoKeyPair;
  const cert = await x509.X509CertificateGenerator.createSelfSigned({
    serialNumber: "01",
    name: "CN=ZIRRAFA invio mail dal sito",
    notBefore: new Date(Date.now() - 3_600_000),
    notAfter: new Date(Date.now() + 2 * 365 * 86_400_000),
    signingAlgorithm: RSA,
    keys,
  }, crypto);
  const saved = await db.rpc("invia_mail_save_key", {
    _key: {
      jwk: await crypto.subtle.exportKey("jwk", keys.privateKey),
      cert: cert.toString("pem"),
      x5t: b64url(await crypto.subtle.digest("SHA-256", cert.rawData)),
    },
    _caller: Deno.env.get("SUPABASE_ANON_KEY"),
  });
  if (saved.error) throw new Error("vault");
  return cert.toString("pem");
}

async function assertion(aud: string) {
  const { data: k, error } = await db.rpc("invia_mail_key");
  if (error || !k) throw new Error("chiave assente");
  const key = await crypto.subtle.importKey("jwk", k.jwk, RSA, false, ["sign"]);
  const now = Math.floor(Date.now() / 1000);
  const id = Deno.env.get("MS_CLIENT_ID");
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT", "x5t#S256": k.x5t }));
  const claims = b64url(JSON.stringify({
    aud, iss: id, sub: id, jti: crypto.randomUUID(), nbf: now - 60, exp: now + 300,
  }));
  const sig = await crypto.subtle.sign(RSA, key, new TextEncoder().encode(`${head}.${claims}`));
  return `${head}.${claims}.${b64url(sig)}`;
}

async function send(to: string, mail: { subject: string; html: string; replyTo?: string }) {
  const url = `https://login.microsoftonline.com/${Deno.env.get("MS_TENANT_ID")}/oauth2/v2.0/token`;
  const tok = await fetch(
    url,
    {
      method: "POST",
      body: new URLSearchParams({
        client_id: Deno.env.get("MS_CLIENT_ID")!,
        client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer",
        client_assertion: await assertion(url),
        scope: "https://graph.microsoft.com/.default",
        grant_type: "client_credentials",
      }),
    },
  );
  if (!tok.ok) throw new Error(`token ${tok.status} ${(await tok.json().catch(() => null))?.error_codes ?? ""}`);
  const { access_token } = await tok.json();
  const res = await fetch(
    `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(FROM)}/sendMail`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: {
          subject: mail.subject,
          body: { contentType: "HTML", content: mail.html },
          toRecipients: [{ emailAddress: { address: to } }],
          ...(mail.replyTo ? { replyTo: [{ emailAddress: { address: mail.replyTo } }] } : {}),
        },
        saveToSentItems: true,
      }),
    },
  );
  if (res.status !== 202) {
    const code = (await res.json().catch(() => null))?.error?.code ?? "";
    throw new Error(`graph ${res.status} ${code}`);
  }
}

type Kind = {
  table: string; sent: string; created: string; maxPerHour: number;
  // deno-lint-ignore no-explicit-any
  build: (r: any) => { subject: string; html: string; replyTo?: string };
  to?: string; // destinatario fisso: avviso interno, senza limite per indirizzo
  only?: [string, string]; // solo le righe con questo valore
};
const KINDS: Record<string, Kind> = {
  brochure: { table: "brochure_requests", sent: "email_sent_at", created: "created_at", build: brochureMail, maxPerHour: 60 },
  manifesto: { table: "manifesto_signatures", sent: "thanks_email_sent_at", created: "signed_at", build: manifestoMail, maxPerHour: 300 },
  contatto: {
    table: "contact_requests", sent: "notice_sent_at", created: "created_at", build: contattoMail, maxPerHour: 60,
    to: "claudia@zirrafa.com", only: ["subject", "Scrivici - mail del 4 gennaio"],
  },
};

const reply = (status: number, result: string) => Response.json({ result }, { status });

Deno.serve(async (req) => {
  if (req.method !== "POST") return reply(405, "method");
  const body = await req.json().catch(() => null);
  if (body?.type === "setup") {
    try {
      return reply(200, await setup());
    } catch (e) {
      console.error("setup", (e as Error).message);
      return reply(500, "setup");
    }
  }
  const kind = Object.hasOwn(KINDS, body?.type) ? KINDS[body.type] : null;
  if (!kind || !/^[0-9a-f-]{36}$/i.test(body?.id ?? "")) return reply(400, "input");

  const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();

  // Prenota la riga: due chiamate insieme non producono due mail.
  let q = db.from(kind.table)
    .update({ [kind.sent]: new Date().toISOString() })
    .eq("id", body.id).is(kind.sent, null).gte(kind.created, dayAgo);
  if (kind.only) q = q.eq(...kind.only);
  const { data: row, error } = await q.select("*").maybeSingle();
  if (error) return reply(500, "db");
  if (!row) return reply(200, "skip");

  const release = () => db.from(kind.table).update({ [kind.sent]: null }).eq("id", row.id);

  // Limiti: evitano che il modulo venga usato per inondare di mail un indirizzo.
  const [perAddress, perHour] = await Promise.all([
    db.from(kind.table).select("id", { count: "exact", head: true })
      .eq("email", row.email).gte(kind.sent, dayAgo),
    db.from(kind.table).select("id", { count: "exact", head: true }).gte(kind.sent, hourAgo),
  ]);
  if (perAddress.error || perHour.error) {
    await release();
    return reply(500, "db");
  }
  if (!kind.to && perAddress.count! > MAX_PER_ADDRESS_PER_DAY) return reply(200, "limit-address");
  if (perHour.count! > kind.maxPerHour) {
    await release(); // riprova il controllo automatico
    return reply(429, "limit-hour");
  }

  try {
    await send(kind.to ?? row.email, kind.build(row));
    return reply(200, "sent");
  } catch (e) {
    await release();
    console.error(body.type, (e as Error).message); // nessun dato personale nei log
    return reply(502, "mail");
  }
});

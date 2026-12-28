// Funzione Supabase «invia-mail» (progetto zirrafa-sito, Francoforte).
// Riceve solo { type, id } dal trigger del database, legge la riga con la chiave
// di servizio e invia da info@zirrafa.com con Microsoft Graph.
// Ogni riga riceve al massimo una mail.
import { createClient } from "npm:@supabase/supabase-js@2";

const FROM = Deno.env.get("MAIL_FROM") ?? "info@zirrafa.com";
const BROCHURE_URL =
  "https://corsidicomunicazionegentile.it/brochure/Brochure_Corso_Comunicazione_Gentile_Online_2027.pdf";
const MANIFESTO_URL = "https://www.zirrafa.com/manifesto";
const CALL_URL = "https://calendly.com/zirrafa";
const LINKEDIN_ORG = "101671354";
const MAX_PER_ADDRESS_PER_DAY = 3;
const MAX_PER_HOUR = 60;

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

function manifestoMail(r: { first_name: string; thanks_token: string; signed_at: string }) {
  const page = `${MANIFESTO_URL}/grazie/${encodeURIComponent(r.thanks_token)}`;
  const d = new Date(r.signed_at);
  const linkedin = "https://www.linkedin.com/profile/add?" + new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: "Manifesto della gentilezza",
    organizationId: LINKEDIN_ORG,
    issueYear: String(d.getUTCFullYear()),
    issueMonth: String(d.getUTCMonth() + 1),
    certUrl: MANIFESTO_URL,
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

async function send(to: string, mail: { subject: string; html: string }) {
  const tok = await fetch(
    `https://login.microsoftonline.com/${Deno.env.get("MS_TENANT_ID")}/oauth2/v2.0/token`,
    {
      method: "POST",
      body: new URLSearchParams({
        client_id: Deno.env.get("MS_CLIENT_ID")!,
        client_secret: Deno.env.get("MS_CLIENT_SECRET")!,
        scope: "https://graph.microsoft.com/.default",
        grant_type: "client_credentials",
      }),
    },
  );
  if (!tok.ok) throw new Error(`token ${tok.status}`);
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

const KINDS = {
  brochure: { table: "brochure_requests", sent: "email_sent_at", created: "created_at", build: brochureMail },
  manifesto: { table: "manifesto_signatures", sent: "thanks_email_sent_at", created: "signed_at", build: manifestoMail },
} as const;

const reply = (status: number, result: string) => Response.json({ result }, { status });

Deno.serve(async (req) => {
  if (req.method !== "POST") return reply(405, "method");
  const body = await req.json().catch(() => null);
  const kind = Object.hasOwn(KINDS, body?.type) ? KINDS[body.type as keyof typeof KINDS] : null;
  if (!kind || !/^[0-9a-f-]{36}$/i.test(body?.id ?? "")) return reply(400, "input");

  const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();

  // Prenota la riga: due chiamate insieme non producono due mail.
  const { data: row, error } = await db.from(kind.table)
    .update({ [kind.sent]: new Date().toISOString() })
    .eq("id", body.id).is(kind.sent, null).gte(kind.created, dayAgo)
    .select("*").maybeSingle();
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
  if (perAddress.count! > MAX_PER_ADDRESS_PER_DAY) return reply(200, "limit-address");
  if (perHour.count! > MAX_PER_HOUR) {
    await release(); // riprova il controllo automatico
    return reply(429, "limit-hour");
  }

  try {
    // deno-lint-ignore no-explicit-any
    await send(row.email, kind.build(row as any));
    return reply(200, "sent");
  } catch (e) {
    await release();
    console.error(body.type, (e as Error).message); // nessun dato personale nei log
    return reply(502, "mail");
  }
});

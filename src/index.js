// Dziennik treningów: strona z listą treningów Ani i punkt zdrowia. Worker na Cloudflare Workers.
import { html, json, tekst } from "./odpowiedz.js";

export const TRENINGI = [
  { data: "2026-12-08", rodzaj: "bieg", minuty: 32 },
  { data: "2026-12-10", rodzaj: "rower", minuty: 55 },
];

export function strona(treningi) {
  const wiersze = treningi.map((t) => `<li>${t.data} · ${t.rodzaj} · ${t.minuty} min</li>`).join("");
  return `<!doctype html><html lang="pl"><meta charset="utf-8"><title>Dziennik treningów</title>` +
    `<h1>Dziennik treningów</h1><ul id="treningi">${wiersze}</ul></html>`;
}

const CIASTECZKO_FLAGI = "flaga-webhook-treningow=1";

// Porównanie w stałym czasie (CWE-208): nie kończy się na pierwszej różnicy.
function rowneWStalymCzasie(a, b) {
  let roznica = a.length ^ b.length;
  const dlugosc = Math.max(a.length, b.length);
  for (let i = 0; i < dlugosc; i++) {
    roznica |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return roznica === 0;
}

// Bramka flagi części: ciasteczko z linku flagi albo nagłówek X-Obejscie równy sekretowi OBEJSCIE.
export function dostepZFlagi(request, env) {
  const ciasteczka = (request.headers.get("cookie") || "").split(";").map((c) => c.trim());
  if (ciasteczka.includes(CIASTECZKO_FLAGI)) return true;
  const sekret = env && env.OBEJSCIE;
  const naglowek = request.headers.get("x-obejscie");
  return typeof sekret === "string" && sekret !== "" && naglowek !== null && naglowek !== "" &&
    rowneWStalymCzasie(naglowek, sekret);
}

function webhook(request) {
  if (request.method === "POST") {
    return json({ przyjeto: true });
  }
  if (request.method === "GET") {
    return tekst("Punkt /webhook: POST z JSON-em z polami data, rodzaj, minuty przyjmuje trening.");
  }
  return null;
}

const nieMaStrony = () => new Response("nie ma takiej strony", { status: 404 });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/zdrowie") {
      return tekst("ok");
    }
    if (url.pathname === "/") {
      return html(strona(TRENINGI));
    }
    if (url.pathname === "/flaga-webhook-treningow") {
      return tekst("flaga włączona", {
        "set-cookie": `${CIASTECZKO_FLAGI}; Path=/; HttpOnly; Secure; SameSite=Lax`,
      });
    }
    if (url.pathname === "/webhook" && dostepZFlagi(request, env)) {
      const odpowiedz = webhook(request);
      if (odpowiedz) return odpowiedz;
    }
    return nieMaStrony();
  },
};

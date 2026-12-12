// Odpowiedzi Workera: HTML strony dziennika, JSON i zwykły tekst.
export function html(tresc) {
  return new Response(tresc, { headers: { "content-type": "text/html; charset=utf-8" } });
}

export function json(dane, naglowki = {}) {
  return new Response(JSON.stringify(dane), {
    headers: { "content-type": "application/json", ...naglowki },
  });
}

export function tekst(tresc, naglowki = {}) {
  return new Response(tresc, {
    headers: { "content-type": "text/plain; charset=utf-8", ...naglowki },
  });
}

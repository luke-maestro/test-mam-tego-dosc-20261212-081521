// Sprawdzenie na żywo kroku „webhook-przyjecie”: POST /webhook z przykładowym treningiem, oczekiwane 200 i {"przyjeto":true}.
import { uruchom } from "./na_zywo_wzor.js";

await uruchom({
  nazwa: "POST /webhook",
  sciezka: "/webhook",
  opcje: {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ data: "2026-12-12", rodzaj: "bieg", minuty: 30 }),
  },
  ocen(odpowiedz, tekst) {
    let tresc = null;
    try { tresc = JSON.parse(tekst); } catch { /* zła treść = nie przeszło */ }
    return odpowiedz.status === 200 && tresc?.przyjeto === true
      ? { przeszlo: true, powod: "POST /webhook odpowiada 200 i potwierdza trening" }
      : { przeszlo: false, powod: `treść: ${tekst.slice(0, 80)}` };
  },
});

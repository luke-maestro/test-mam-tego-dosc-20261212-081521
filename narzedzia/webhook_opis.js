// Sprawdzenie na żywo kroku „webhook-opis”: GET /webhook, oczekiwane 200 z tekstem wymieniającym POST, data, rodzaj, minuty.
import { uruchom } from "./na_zywo_wzor.js";

const WYMAGANE = ["POST", "data", "rodzaj", "minuty"];

await uruchom({
  nazwa: "GET /webhook",
  sciezka: "/webhook",
  opcje: { method: "GET" },
  ocen(odpowiedz, tekst) {
    const brak = WYMAGANE.filter((slowo) => !tekst.includes(slowo));
    return odpowiedz.status === 200 && brak.length === 0
      ? { przeszlo: true, powod: "GET /webhook odpowiada 200 z opisem punktu" }
      : { przeszlo: false, powod: `w opisie brakuje: ${brak.join(", ") || "nic"}` };
  },
});

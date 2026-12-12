// Wspólny wzór sprawdzenia na żywo dla starterów webhooka (jak narzedzia/na_zywo.js, tylko zapytanie jest parametrem):
// z PORT starter uruchamia instancję testową Workera z losowym sekretem OBEJSCIE w jej środowisku i tym samym w
// nagłówku X-Obejscie; bez PORT sprawdza adres z NA_ZYWO_ADRES z nagłówkiem obejścia i ciasteczkiem, gdy autopilot
// je daje. Plik wyniku trafia pod NA_ZYWO_WYNIK, a serwer jest zamykany.
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { instancja } from "./lokalnie.js";

// opis: { nazwa, sciezka, opcje (init zapytania), ocen(odpowiedz, tekst) -> { przeszlo, powod } }
export async function uruchom(opis) {
  const lokalny = process.env.PORT ? randomUUID() : "";
  const serwer = lokalny
    ? await instancja(process.env.PORT, process.env.HOST || "127.0.0.1", { OBEJSCIE: lokalny })
    : null;
  const adres = process.env.NA_ZYWO_ADRES;
  const naglowki = { ...(opis.opcje?.headers ?? {}) };
  if (lokalny) naglowki["X-Obejscie"] = lokalny;
  if (process.env.NA_ZYWO_OBEJSCIE_NAGLOWEK) naglowki[process.env.NA_ZYWO_OBEJSCIE_NAGLOWEK] = process.env.NA_ZYWO_OBEJSCIE;
  if (process.env.NA_ZYWO_CIASTECZKO) naglowki.cookie = process.env.NA_ZYWO_CIASTECZKO;
  let wynik;
  let dowod = `${opis.nazwa}: brak odpowiedzi`;
  try {
    const odpowiedz = await fetch(new URL(opis.sciezka, adres), { ...opis.opcje, headers: naglowki });
    const tekst = await odpowiedz.text();
    dowod = `${opis.nazwa}: HTTP ${odpowiedz.status}`;
    const ocena = opis.ocen(odpowiedz, tekst);
    wynik = ocena.przeszlo
      ? { wynik: "przeszło", powod: ocena.powod }
      : { wynik: "nie przeszło", powod: `${opis.nazwa} odpowiada HTTP ${odpowiedz.status}: ${ocena.powod}` };
  } catch (blad) {
    wynik = { wynik: "nie przeszło", powod: `brak odpowiedzi: ${blad.message}` };
  }
  writeFileSync(process.env.NA_ZYWO_WYNIK, JSON.stringify({
    ...wynik, ustawienia: "docelowe", atrapy: [], uslugi: [], dowod,
    sprzatanie: { usuniete: [], wynik: "nic nie tworzy" },
  }));
  if (serwer) serwer.close();
}

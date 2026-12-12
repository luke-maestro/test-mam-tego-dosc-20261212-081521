---
change_id: usuniecie-flagi-webhook
title: Usunięcie flagi części z punktu /webhook
status: archived
created: 2026-12-12
updated: 2026-12-12
archived_at: 2026-12-12T08:39:44Z
---

## Notes

**Problem.** Punkt `/webhook` jest dziś za flagą części: odpowiada 404 każdemu, kto nie ma ciasteczka z linku `/flaga-webhook-treningow` ani nagłówka obejścia. Aplikacja zegarka Ani nie ma ani jednego, więc po publikacji nie dosłałaby treningu; flaga miała służyć tylko do sprawdzenia punktu na produkcji.

| Problem | Przyczyna | Dowód | Czym załatwiona |
|---|---|---|---|
| Aplikacja zegarka nie wyśle treningu, bo bez ciasteczka flagi i bez nagłówka obejścia punkt odpowiada 404 | bramka `dostepZFlagi` na `/webhook` | `src/index.js:63`; roadmapa S-03: „punkt /webhook działa pod adresem produkcji bez flagi części” | krok 1 · krok 2 · C1 · C2 |
| W kodzie zostaje link i ciasteczko flagi, których po sprawdzeniu nikt nie potrzebuje | trasa `/flaga-webhook-treningow` i stała ciasteczka | `src/index.js:15`, `src/index.js:58`; CLAUDE.md: „idzie za flagą części … do małej zmiany, która ją usuwa” | C3 |
| Pole `flaga części` w `## Wdrożenie` oznaczałoby, że flaga dalej istnieje | pole dopisane za zgodą w zmianie webhook-treningow | roadmapa S-03: „kod flagi i pole `flaga części` w `## Wdrożenie` znikają” | nie zbuduję, bo pole zdjął już program (commit bdef0d0), a krok agenta `## Wdrożenie` nie zmienia |

**Oczekiwany efekt.**
- Aplikacja zegarka wysyła trening metodą POST na `/webhook` pod adresem produkcji bez żadnego ciasteczka i nagłówka i dostaje potwierdzenie; kod flagi znika, lista na `/` zostaje bez zmian.

**Scenariusz człowieka.**
1. Aplikacja zegarka Ani wysyła POST na `/webhook` z treningiem (data, rodzaj, minuty), bez ciasteczka i bez nagłówka, i dostaje odpowiedź 200 z potwierdzeniem przyjęcia.
   - Sprawdzenie: webhook-przyjecie · stan końcowy: „POST /webhook odpowiada 200 i potwierdza trening” · sprzątanie: nic nie tworzy
2. Aplikacja zegarka (albo Ania w przeglądarce) otwiera GET na `/webhook` i widzi 200 z opisem punktu.
   - Sprawdzenie: webhook-opis · stan końcowy: „GET /webhook odpowiada 200 z opisem punktu” · sprzątanie: nic nie tworzy
3. Ania otwiera stronę `/` i widzi tę samą listę treningów co przed zmianą.
   - Sprawdzenie: strona · stan końcowy: „strona odpowiada 200 z listą treningów” · sprzątanie: nic nie tworzy

**Kogo dotyczy.** Aplikacja zegarka Ani, która wysyła trening, i Ania, która dalej widzi swoją listę na `/`. Kawałek nie ma ekranów w przeglądarce.

**Ograniczenia.**
- Zmiany tylko w `src/index.js` i w `test/webhook.test.js`; bez nowych zależności i bez zapisu treningów.
- Startery `narzedzia/webhook_przyjecie.js` i `narzedzia/webhook_opis.js` oraz linie `## Sprawdzenie na żywo` zostają bez zmian i mają przechodzić bez ciasteczka.
- `## Wdrożenie` w CLAUDE.md zostaje tak, jak je zostawił program zdejmujący pole (commit bdef0d0).

**Czego nie robimy.**
- Nie dodajemy podpisu, klucza ani innej ochrony webhooka. Czego nie będzie: każdy, kto zna adres, może wysłać POST na `/webhook` i dostać potwierdzenie; nic się przez to nie zapisze.
- Nie zmieniamy odpowiedzi `/webhook` ani listy na `/`.

**Decyzje z góry.**
- Zdjęcie flagi nie czeka na zgodę człowieka i nie upublicznia aplikacji. Źródło: człowiek — CLAUDE.md projektu i roadmapa (pozycja S-03).
- `/flaga-webhook-treningow` po zmianie odpowiada 404, jak każda nieznana ścieżka. Źródło: agent — najmniejszy kształt po usunięciu trasy (technika).

**Kryteria akceptacji.**

- **C1.** POST `/webhook` z JSON-em `{"data","rodzaj","minuty"}`, bez ciasteczka i bez nagłówka `X-Obejscie`, odpowiada 200 z tym samym potwierdzeniem co w S-02 (`{"przyjeto":true}`), a stała `TRENINGI` zostaje bez zmian.
  - Sprawdzenie: polecenie `node --test`
  - Zakres testów: bez ekranów
- **C2.** GET `/webhook` bez ciasteczka i bez nagłówka odpowiada 200 tekstem opisu takim samym jak w S-02, który wymienia metodę POST i pola `data`, `rodzaj`, `minuty`; strona `/` ma tę samą treść co przed zmianą, a `/zdrowie` odpowiada `ok`.
  - Sprawdzenie: polecenie `node --test`
- **C3.** `/flaga-webhook-treningow` odpowiada 404, a `src/index.js` nie ma stałej ciasteczka flagi, funkcji `dostepZFlagi` ani porównania sekretu `OBEJSCIE`.
  - Sprawdzenie: polecenie `node --test`
- **C4.** Testy przechodzą, a zmiana dotyka tylko plików potrzebnych dla C1–C3.
  - Sprawdzenie: polecenie `node --test` oraz `python3 /tmp/przebieg-rozmowy-_lfydj7f/grupa-1/kopia/skills/impl-review/scripts/validate_change.py usuniecie-flagi-webhook --rules 6`

**Ryzyko.** Wysokie. Publiczny punkt HTTP traci bramkę dostępu, więc zmienia się to, kto może go wywołać (warunki: zmiana publicznego API i uprawnień).

**Zgodność z piramidą.**
- Po co: pozycja S-03 roadmapy: aplikacja zegarka Ani wysyła trening na webhook pod adresem produkcji bez flagi i dostaje potwierdzenie (US-03, FR-002).
- Zakłady: bez zapisu i bez nowych usług; flaga była tymczasowa z założenia, więc jej zdjęcie zamyka tymczasowe rozwiązanie z S-02.
- Granice:
  - Instalacja: nic
  - Pieniądze: nic
  - Dane: nic; trening z zegarka nie jest zapisywany ani wysyłany dalej
  - Terminal człowieka: nic
  - Nieodwracalne przed akceptacją: nic
  - Tymczasowe na stałe: nic; zmiana usuwa tymczasową flagę
  - Odrzucone prostsze warianty: (a) zostawić flagę na stałe — aplikacja zegarka nie ma ciasteczka; (b) tylko zdjąć pole z CLAUDE.md bez zmiany kodu — kod dalej zwracałby 404
- Najbliżej konfliktu: wymaganie „bez trwałego zapisu”; przechodzi, bo punkt nadal tylko potwierdza trening i niczego nie zapisuje.
- Niezależny przegląd: 2 konflikty; poprawione: C1 i C2 odwołują się do zachowania z S-02 zamiast definiować kontrakt od nowa, a kryterium sprawdzające tylko stan już zdjętego pola zostało usunięte; do decyzji: brak

**Model zagrożenia.**
- Chroni przed: przypadkowym pozostawieniem bramki, która blokuje aplikację zegarka (testy sprawdzają, że `/webhook` jest otwarty).
- Nie chroni przed: nadużyciem otwartego webhooka przez kogoś, kto zna adres; punkt nie ma podpisu ani klucza i nic nie zapisuje.

## Decyzje triage

### context/changes/usuniecie-flagi-webhook/reviews/plan-review.md

- F1 — Kryterium 1.2 (reguła 6) nie przejdzie: CLAUDE.md z commita bdef0d0 nie jest w planie (CRITICAL, Phase 1 — Success Criteria 1.2 i C4): AUTO-FIX (normalne używanie): kryterium C4 wymaga, żeby `validate_change.py ... --rules 6` przeszło, a ono kończy się błędem R6 przez `CLAUDE.md` zmieniony w commicie bdef0d0 i nieobecny w liście plików planu; dodanie wpisu o tym pliku bez jego edycji mieści się w intencji i ograniczeniach `change.md`. · commit b9b7733

### context/changes/usuniecie-flagi-webhook/reviews/impl-review.md

- F1 — Opisy w dokumentach nadal mówią o fladze części (OBSERVATION, CLAUDE.md:3, context/foundation/infrastructure.md:6, context/foundation/test-plan.md:15): AUTO-SKIP (styl): to nieaktualny opis we wzmiankach o fladze w `CLAUDE.md`, `infrastructure.md` i `test-plan.md`. Nie jest to błąd w kodzie ani złamane kryterium C1–C4, a `change.md` ogranicza zmianę do `src/index.js` i `test/webhook.test.js`.
- F2 — Martwa zmienna OBEJSCIE w workflowach i starterach (OBSERVATION, .github/workflows/start.yml:22): AUTO-SKIP (styl): `OBEJSCIE` w workflowach i starterach to stara pozostałość, której ta zmiana nie dodała. Przechodzą z nią wszystkie sprawdzenia, nie ma nowego użycia sekretu, a pliki te są poza ograniczeniami `change.md`.
- F3 — POST /webhook potwierdza każde ciało, także niepoprawny JSON (OBSERVATION, src/index.js:15): AUTO-SKIP (przypadek szczególny): potwierdzanie niepoprawnego JSON-a przez `POST /webhook` to stare zachowanie, które `change.md` zostawia bez zmian („odpowiedzi `/webhook` bez zmian, bez zapisu”). Nie ma go w „Chroni przed”, a w normalnym używaniu zegarek wysyła poprawny JSON.

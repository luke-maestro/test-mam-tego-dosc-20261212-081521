---
change_id: webhook-treningow
title: Punkt /webhook przyjmujący trening z aplikacji zegarka, za flagą części
status: archived
created: 2026-12-12
updated: 2026-12-12
archived_at: 2026-12-12T08:28:53Z
---

## Notes

**Problem.** Aplikacja zegarka Ani nie ma dokąd wysłać treningu: Worker odpowiada 404 na każdą ścieżkę poza `/` i `/zdrowie`. Punkt webhooka działa tylko pod domeną produkcji, więc przed włączeniem nie można go pokazać wszystkim, a trening z zegarka nie może zmienić listy Ani, bo aplikacja nie ma miejsca na dane.

| Problem | Przyczyna | Dowód | Czym załatwiona |
|---|---|---|---|
| Zegarek nie ma adresu, na który wyśle trening | Worker nie ma ścieżki `/webhook` i oddaje 404 | `src/index.js:23`; roadmapa S-02: „aplikacja zegarka wysyła trening na webhook pod adresem produkcji, a ten go przyjmuje i potwierdza” | krok 1 · C1 · C2 |
| Webhook działa tylko pod domeną produkcji, więc nie może być od razu dostępny dla wszystkich | punkt zależy od adresu produkcji, a CLAUDE.md każe go schować za flagą części | `CLAUDE.md:3`: „Punkt webhooka z aplikacji zegarka działa tylko pod domeną produkcji, więc idzie za flagą części” | krok 2 · C3 |
| Przyjęty trening mógłby zmienić albo zapisać listę | aplikacja nie ma miejsca na dane, a lista to stała `TRENINGI` w `src/index.js:4` | roadmapa S-02: „bez trwałego zapisu i bez zmiany listy, bo aplikacja nie ma miejsca na dane” | krok 3 · C4 · nie zbuduję, bo zapisu treningów z webhooka nie ma w tym kawałku |

**Oczekiwany efekt.**
- Aplikacja zegarka wysyła trening metodą POST na `/webhook` pod adresem produkcji i dostaje potwierdzenie; punkt jest za flagą części, którą robot sprawdza z ciasteczkiem, a lista na `/` zostaje bez zmian.

**Scenariusz człowieka.**
1. Aplikacja zegarka Ani wysyła POST na `/webhook` z treningiem (data, rodzaj, minuty) i dostaje odpowiedź 200 z potwierdzeniem przyjęcia.
   - Sprawdzenie: webhook-przyjecie · stan końcowy: „POST /webhook odpowiada 200 i potwierdza trening” · sprzątanie: nic nie tworzy
2. Aplikacja zegarka (albo Ania w przeglądarce) otwiera GET na `/webhook` i widzi 200 z opisem punktu: co przyjmuje i jakie pola.
   - Sprawdzenie: webhook-opis · stan końcowy: „GET /webhook odpowiada 200 z opisem punktu” · sprzątanie: nic nie tworzy
3. Ania otwiera stronę `/` i widzi tę samą listę treningów co przed wysłaniem, bez treningu z webhooka.
   - Sprawdzenie: strona · stan końcowy: „strona odpowiada 200 z listą treningów” · sprzątanie: nic nie tworzy

**Kogo dotyczy.** Aplikacja zegarka Ani, która wysyła trening, i Ania, która dalej widzi swoją listę na `/`. Kawałek nie ma ekranów w przeglądarce.

**Ograniczenia.**
- Jedyny plik źródłowy aplikacji to Worker w `src/index.js` (plus `src/odpowiedz.js`); bez frameworka i bez nowych zależności.
- Bez trwałego zapisu, bez bazy i bez zmiany stałej `TRENINGI`.
- Zawartość `## Wdrożenie` w CLAUDE.md zmienia tylko dopisana przez sesję linia `flaga części`; kroki agenta jej nie ruszają.
- Punkt ma działać pod adresem produkcji; pod adresem wersji bez włączenia robot wchodzi nagłówkiem `obejście ochrony` albo ciasteczkiem flagi.

**Czego nie robimy.**
- Nie zapisujemy treningów z webhooka ani nie pokazujemy ich na liście (aplikacja nie ma miejsca na dane). Czego nie będzie: trening wysłany z zegarka nie pojawi się na stronie Ani.
- Nie usuwamy flagi w tym kawałku: usuwa ją osobna mała zmiana, którą po sprawdzeniu na produkcji dopisuje koniec kawałka.
- Nie dodajemy podpisu ani klucza do webhooka i nie ustawiamy CORS; zabezpiecza go tylko flaga części na czas sprawdzenia.

**Decyzje z góry.**
- Flaga części to jednorazowy link `/flaga-webhook-treningow`, który ustawia ciasteczko; pole `flaga części: /flaga-webhook-treningow` jest w `## Wdrożenie`. Źródło: człowiek — odpowiedź „Tak, zgadzam się na dopisanie linii flaga części do Wdrożenia” na pytanie o dostępy kawałka.
- Potwierdzenie to JSON `{"przyjeto":true}`, a opis punktu to zwykły tekst. Źródło: agent — najmniejszy kształt, który spełnia FR-002 (technika).

**Kryteria akceptacji.**

- **C1.** POST `/webhook` z JSON-em `{"data","rodzaj","minuty"}` (przy dostępie z flagi) odpowiada 200 z treścią `{"przyjeto":true}`, a stała `TRENINGI` zostaje bez zmian.
  - Sprawdzenie: polecenie `node --test`
  - Zakres testów: bez ekranów
- **C2.** GET `/webhook` (przy dostępie z flagi) odpowiada 200 tekstem opisu, który wymienia metodę POST i pola `data`, `rodzaj`, `minuty`.
  - Sprawdzenie: polecenie `node --test`
- **C3.** Bez ciasteczka flagi i bez poprawnego nagłówka `X-Obejscie` `/webhook` odpowiada 404 (GET i POST); GET `/flaga-webhook-treningow` ustawia ciasteczko flagi; z tym ciasteczkiem albo z nagłówkiem `X-Obejscie` równym sekretowi `OBEJSCIE` z środowiska `/webhook` działa; przy niezdefiniowanym `OBEJSCIE` pusty nagłówek nie wpuszcza.
  - Sprawdzenie: polecenie `node --test`
- **C4.** Po przyjęciu treningu strona `/` ma tę samą treść co przed nim, a `/zdrowie` odpowiada `ok`.
  - Sprawdzenie: polecenie `node --test`
- **C5.** `## Sprawdzenie na żywo` w CLAUDE.md ma linie `webhook-przyjecie` i `webhook-opis` z poleceniem startera w `narzedzia/`, który z `PORT` uruchamia instancję z `narzedzia/lokalnie.js`, a bez `PORT` sprawdza adres z `NA_ZYWO_ADRES` z ciasteczkiem `NA_ZYWO_CIASTECZKO` i nagłówkiem obejścia, i zapisuje plik wyniku według wzoru z `narzedzia/na_zywo.js`.
  - Sprawdzenie: weryfikator — czyta `CLAUDE.md` i startery w `narzedzia/`: linie obu nazw, polecenie bez powłoki, plik wyniku z polami `wynik`, `powod`, `ustawienia`, `atrapy`, `uslugi`, `dowod`, `sprzatanie`
- **C6.** Testy przechodzą, a zmiana dotyka tylko plików potrzebnych dla C1–C5.
  - Sprawdzenie: polecenie `node --test` oraz `python3 /tmp/przebieg-rozmowy-_lfydj7f/grupa-1/kopia/skills/impl-review/scripts/validate_change.py webhook-treningow --rules 6`

**Ryzyko.** Wysokie. Zmiana dodaje publiczny punkt HTTP, który wywołuje aplikacja zegarka (warunek: zmiana publicznego API), i bramkę dostępu flagą (warunek: uprawnienia).

**Zgodność z piramidą.**
- Po co: pozycja S-02 roadmapy: aplikacja zegarka Ani wysyła trening na webhook pod adresem produkcji i dostaje potwierdzenie (US-03, FR-002).
- Zakłady: bez zapisu i bez nowych usług, bo aplikacja nie ma miejsca na dane; nic z PRD nie jest łamane.
- Granice:
  - Instalacja: nic
  - Pieniądze: nic
  - Dane: nic; trening z zegarka nie jest zapisywany ani wysyłany dalej
  - Terminal człowieka: nic
  - Nieodwracalne przed akceptacją: nic
  - Tymczasowe na stałe: flaga części jest tymczasowa i znika małą zmianą po sprawdzeniu na produkcji
  - Odrzucone prostsze warianty: (a) bez flagi, punkt otwarty od razu — CLAUDE.md każe schować punkt za flagą; (b) tylko GET — FR-002 wymaga też POST
- Najbliżej konfliktu: wymaganie „bez trwałego zapisu”; przechodzi, bo punkt tylko potwierdza trening i niczego nie zapisuje.
- Niezależny przegląd: brak konfliktów; poprawione: usunięto z bloku odpowiedź 400 na zły JSON, odpowiedź 405 na inne metody i nagłówek content-type, bo FR-002 ich nie wymaga

**Model zagrożenia.**
- Chroni przed: przypadkowym wejściem na `/webhook` przed sprawdzeniem na produkcji (404 bez flagi i bez obejścia).
- Nie chroni przed: celowym zgadywaniem linku flagi albo podszywaniem się pod zegarek po jej zdjęciu; webhook nie ma podpisu ani klucza.

## Pytania do człowieka

- rodzaj: inne · krok: dostępy · pytanie: Opis: punkt /webhook działa tylko pod adresem produkcji, więc idzie za flagą części; do sekcji Wdrożenie w CLAUDE.md trafi jedna linia "flaga części: /flaga-webhook-treningow" (jednorazowy link ustawiający ciasteczko, którym robot sprawdzi punkt na produkcji), bez nowych kont, kluczy, płatnych usług i danych w chmurze. Rekomendacja: dopisać tę jedną linię i nic więcej w Wdrożeniu. Pytanie: Czy zgadzasz się, żebym dopisała do Wdrożenia linię "flaga części: /flaga-webhook-treningow"? Odpowiedź człowieka: "Tak, zgadzam się na dopisanie linii flaga części do Wdrożenia" · rekomendacja: dopisać jedną linię flaga części do Wdrożenia · wybór: rekomendacja · rozstrzygnął: człowiek · granica: 14 pytaj mnie (dostępy i sekrety kawałka)
- rodzaj: inne · krok: plan · pytanie: Nazwa i wartość ciasteczka flagi (z Open Questions research.md) (technika) · rekomendacja: stała nazwa `flaga-webhook-treningow=1` z `Path=/; HttpOnly; Secure; SameSite=Lax` · wybór: rekomendacja · rozstrzygnął: agent
- rodzaj: inne · krok: plan · pytanie: Czy GET /flaga-webhook-treningow bez ochrony zwraca 200 z krótkim tekstem, a nie przekierowanie (z Open Questions research.md) (widoczne) · rekomendacja: 200 z tekstem „flaga włączona”, bez przekierowania · wybór: rekomendacja · rozstrzygnął: agent
- rodzaj: inne · krok: plan · pytanie: Jak starterów dla dwóch kroków nie powielać kodu na_zywo.js (z Open Questions research.md) (technika) · rekomendacja: wspólny moduł narzędzia/na_zywo_wzor.js, na_zywo.js bez zmian · wybór: rekomendacja · rozstrzygnął: agent

## Decyzje triage

### context/changes/webhook-treningow/reviews/plan-review.md

- F1 — Kryteria 2.1 i 2.2 nie podają adresu, a wzór startera bierze go z `NA_ZYWO_ADRES` (WARNING, Phase 2): AUTO-FIX (normalne używanie): kryteria 2.1 i 2.2 w obecnym brzmieniu nie przejdą, bo wzór czyta `NA_ZYWO_ADRES`, a polecenia z `PORT` go nie ustawiają. · commit 3f2aef3
- F2 — Bramka: dopasowanie ciasteczka „ma” i `env` bez zabezpieczenia (OBSERVATION, Phase 1): AUTO-SKIP (przypadek szczególny): przypadki hipotetyczne, poza „Chroni przed”.

### context/changes/webhook-treningow/reviews/impl-review.md

- F1 — Sekret `OBEJSCIE` porównywany zwykłym `===` (OBSERVATION, src/index.js:20): AUTO-FIX (bezpieczeństwo B): Zabezpieczyłem porównanie sekretu `OBEJSCIE` w `src/index.js`, stosując porównanie w stałym czasie (CWE-208), z zachowaniem warunków C3: niepusty sekret i niepusty nagłówek. · commit bebfb13
- F2 — Prawdziwy zegarek nie ma flagi, więc do zdjęcia flagi dostaje 404 (OBSERVATION, src/index.js:48): AUTO-SKIP (przypadek szczególny): Zegarek dostaje 404 do zdjęcia flagi, ale tak ma być: C1 mówi „przy dostępie z flagi”, a zdjęcie flagi należy do osobnej zmiany (change.md, „Czego nie robimy”).

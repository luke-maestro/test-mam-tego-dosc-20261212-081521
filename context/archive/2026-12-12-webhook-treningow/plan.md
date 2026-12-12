# Punkt /webhook za flagą części Implementation Plan

## Overview

Worker dostaje punkt `/webhook` (POST przyjmuje trening i potwierdza `{"przyjeto":true}`, GET opisuje punkt), schowany za flagą części: jednorazowy link `/flaga-webhook-treningow` ustawia ciasteczko, a nagłówek `X-Obejscie` równy sekretowi `OBEJSCIE` też wpuszcza. Dwa nowe startery sprawdzenia na żywo (`webhook-przyjecie`, `webhook-opis`) pokazują punkt robotowi. Problem i kryteria są w `change.md`, ustalenia o kodzie w `research.md`.

**Co usuwa albo zastępuje.** Nic, bo żaden istniejący mechanizm nie przyjmuje treningu z zegarka; zastępuje tylko odpowiedź 404 na `/webhook` i `/flaga-webhook-treningow`.

## Części

- Worker (`src/index.js`, `src/odpowiedz.js`) — nowe ścieżki `/webhook` i `/flaga-webhook-treningow`, jedna funkcja bramki flagi, czytanie `env.OBEJSCIE`
- Testy (`test/webhook.test.js`) — testy C1–C4 przez `worker.fetch`
- Sprawdzenie na żywo (`narzedzia/`, sekcja `## Sprawdzenie na żywo` w `CLAUDE.md`) — dwa nowe startery i wspólny wzór wyniku

Zmienia układ: nie

## Current State Analysis

Stan kodu opisuje `research.md` (sekcje „Worker”, „Sekret `OBEJSCIE` i środowisko”, „Sprawdzenie na żywo”). Poza nim, sprawdzone w kodzie: `narzedzia/lokalnie.js` już podaje `env` do `worker.fetch` i przekazuje metodę oraz treść zapytania, więc POST działa w instancji lokalnej bez zmian. `narzedzia/na_zywo.js` ma kod na najwyższym poziomie, więc nie da się go zaimportować; zostaje bez zmian (C6). Linia `flaga części` jest już w `## Wdrożenie` i tej sekcji plan nie rusza.

## Desired End State

- `node --test` przechodzi, w tym nowe testy C1–C4.
- `CLAUDE.md` ma w `## Sprawdzenie na żywo` linie `webhook-przyjecie` i `webhook-opis`, a każdy starter uruchomiony z `PORT` zapisuje plik wyniku z `wynik: "przeszło"`.
- Lista na `/` i `/zdrowie` są bez zmian, `TRENINGI` bez zmian.

### Key Discoveries:

- `src/index.js:16` — `fetch(request)` nie ma `env`; bramka potrzebuje drugiego argumentu.
- `narzedzia/lokalnie.js:16-17` — `env` z `OBEJSCIE` dociera do Workera także w instancji startera.
- `narzedzia/na_zywo.js:10-17,30-33` — wzór nagłówków (`X-Obejscie`, `NA_ZYWO_OBEJSCIE_NAGLOWEK`, `NA_ZYWO_CIASTECZKO`) i pliku wyniku.

## Decyzje planu

| Decyzja | Wybór | Uzasadnienie |
|---|---|---|
| Nazwa i wartość ciasteczka flagi | `flaga-webhook-treningow=1`, atrybuty `Path=/; HttpOnly; Secure; SameSite=Lax` | Stała nazwa zgodna z nazwą flagi, a atrybuty to rekomendacja z `research.md`. |
| Odpowiedź GET `/flaga-webhook-treningow` | 200 z krótkim tekstem (`flaga włączona`), bez przekierowania i bez ochrony | `change.md` mówi tylko, że ustawia ciasteczko; 200 z tekstem jest najmniejszy i testowalny. |
| Inne metody niż GET i POST na `/webhook` | 404 jak nieznana ścieżka | Intencja usunęła 405 z bloku, a FR-002 go nie wymaga. |
| Czytanie treści POST | Treść nie jest czytana ani walidowana | Webhook niczego nie zapisuje, a 400 na zły JSON wypadł z intencji. |
| Porównanie sekretu `OBEJSCIE` | Ścisła równość, wymaga niepustego `env.OBEJSCIE` i niepustego nagłówka | C3: przy niezdefiniowanym sekrecie pusty nagłówek nie może wpuścić. |
| Miejsce bramki | Jedna wyeksportowana funkcja `dostepZFlagi(request, env)` w `src/index.js`, a obsługa webhooka osobno | Flagę usunie osobna mała zmiana, więc ma być do wycięcia w jednym miejscu. |
| Odpowiedzi JSON i tekstowa | Nowe funkcje `json()` i `tekst()` w `src/odpowiedz.js` obok `html()` | Plik już jest miejscem na odpowiedzi; `index.js` ma tylko trasowanie. |
| Wspólny kod starterów | Nowy moduł `narzedzia/na_zywo_wzor.js` z funkcją `uruchom(...)` używany przez dwa nowe startery; `na_zywo.js` bez zmian | Unika kopiowania ~25 linii dwa razy i nie ryzykuje kroku `strona` (C6). |
| Nazwy starterów | `narzedzia/webhook_przyjecie.js`, `narzedzia/webhook_opis.js` | Nazwa pliku = nazwa kroku z `## Sprawdzenie na żywo`. |
| Ciasteczko w starterze | `NA_ZYWO_CIASTECZKO` to gotowy ciąg nagłówka `cookie`, jak w `na_zywo.js:17`; z `PORT` starter wchodzi nagłówkiem `X-Obejscie` | Zgodne z ryzykiem z `research.md` i z istniejącym wzorem. |
| Testy | Jeden plik `test/webhook.test.js`, nazwy testów zaczynają się od `webhook:` | Pozwala w fazie 1 uruchomić tylko te przypadki filtrem nazw. |

## What We're NOT Doing

- Nie zapisujemy treningów, nie zmieniamy `TRENINGI` ani strony `/`.
- Nie usuwamy flagi (osobna mała zmiana po sprawdzeniu na produkcji).
- Nie dodajemy podpisu, klucza, CORS, walidacji JSON ani odpowiedzi 400/405.
- Nie ruszamy `## Wdrożenie` w `CLAUDE.md`, workflow ani `narzedzia/na_zywo.js`.

## Implementation Approach

Faza 1 dodaje samo zachowanie Workera razem z jego testami (C1–C4). Faza 2 dodaje startery sprawdzenia na żywo i ich linie w `CLAUDE.md` (C5) i zamyka zmianę pełnym zestawem testów oraz sprawdzeniem zakresu (C6).

## Critical Implementation Details

Bramka musi być sprawdzana przed trasowaniem `/webhook`, a odpowiedź bez dostępu to dokładnie ta sama 404 co dla nieznanej ścieżki (`nie ma takiej strony`), żeby punkt nie zdradzał, że istnieje. `/flaga-webhook-treningow` i `/zdrowie` są poza bramką.

## Phase 1: Punkt /webhook za flagą w Workerze

**Criteria**: C1, C2, C3, C4

### Overview

Worker obsługuje `/flaga-webhook-treningow` i `/webhook` z bramką flagi; testy pokazują zachowanie z `change.md`.

### Changes Required:

#### 1. Odpowiedzi i trasowanie Workera

**File**: `src/index.js`, `src/odpowiedz.js`

**Intent**: Dodać do `odpowiedz.js` odpowiedź JSON i odpowiedź tekstową; w `index.js` przyjąć `env` w `fetch`, dodać bramkę flagi i trasy `/flaga-webhook-treningow` (ustawia ciasteczko) oraz `/webhook` (GET opis, POST potwierdzenie), resztę zostawić jak jest.

**Contract**: `fetch(request, env)`; `dostepZFlagi(request, env)` zwraca prawdę, gdy nagłówek `cookie` ma `flaga-webhook-treningow=1` albo `env.OBEJSCIE` jest niepustym ciągiem równym nagłówkowi `X-Obejscie`. GET `/webhook` zwraca 200 tekstu wymieniającego metodę POST i pola `data`, `rodzaj`, `minuty`; POST zwraca 200 z `{"przyjeto":true}` i `content-type: application/json`. Bez dostępu i dla innych metod: 404 `nie ma takiej strony`. `TRENINGI` i `strona()` bez zmian.

#### 2. Testy Workera

**File**: `test/webhook.test.js`

**Intent**: Jeden test na każdy krok scenariusza i na każdy warunek C3, przez `worker.fetch(new Request(...), env)`, z nazwami zaczynającymi się od `webhook:`.

**Contract**: Nazwy przypadków: `webhook: POST przyjmuje trening i potwierdza`, `webhook: GET opisuje punkt`, `webhook: bez flagi 404 dla GET i POST`, `webhook: link flagi ustawia ciasteczko i otwiera punkt`, `webhook: nagłówek X-Obejscie z sekretem wpuszcza`, `webhook: pusty nagłówek bez OBEJSCIE nie wpuszcza`, `webhook: po przyjęciu strona i zdrowie bez zmian`. Ostatni porównuje treść `/` przed i po POST, `TRENINGI` i `/zdrowie` = `ok`.

### Success Criteria:

#### Automated Verification:

- Przypadki fazy przechodzą (w wyniku widać wszystkie siedem nazw `webhook: …`): `node --test --test-name-pattern='webhook:'`

---

## Phase 2: Startery sprawdzenia na żywo i zamknięcie zmiany

**Criteria**: C5, C6

### Overview

Dwa startery według wzoru `na_zywo.js`, ich linie w `CLAUDE.md` i pełne sprawdzenie zmiany.

### Changes Required:

#### 1. Wspólny wzór i dwa startery

**File**: `narzedzia/na_zywo_wzor.js`, `narzedzia/webhook_przyjecie.js`, `narzedzia/webhook_opis.js`

**Intent**: Moduł wzoru robi to, co `na_zywo.js` poza samym zapytaniem: z `PORT` uruchamia `instancja` z losowym `OBEJSCIE` i tym samym w nagłówku `X-Obejscie`, w obu trybach czyta adres z `NA_ZYWO_ADRES` (jak `na_zywo.js:12`; autopilot ustawia go także przy `PORT`), bez `PORT` bierze też `NA_ZYWO_OBEJSCIE_NAGLOWEK`/`NA_ZYWO_OBEJSCIE` i `NA_ZYWO_CIASTECZKO`, zapisuje plik wyniku pod `NA_ZYWO_WYNIK` i zamyka serwer. Starter `webhook_przyjecie.js` wysyła POST `/webhook` z przykładowym treningiem i oczekuje 200 oraz `{"przyjeto":true}`; `webhook_opis.js` robi GET `/webhook` i oczekuje 200 z tekstem wymieniającym `POST`, `data`, `rodzaj`, `minuty`.

**Contract**: Plik wyniku ma pola `wynik`, `powod`, `ustawienia`, `atrapy`, `uslugi`, `dowod`, `sprzatanie` (`sprzatanie.wynik` = `nic nie tworzy`), jak w `na_zywo.js:30-33`. Powody przy sukcesie: `POST /webhook odpowiada 200 i potwierdza trening` oraz `GET /webhook odpowiada 200 z opisem punktu`. Niczego nie zapisują poza plikiem wyniku.

#### 2. Linie w CLAUDE.md

**File**: `CLAUDE.md`

**Intent**: Dopisać w `## Sprawdzenie na żywo` dwie linie obok `strona`, bez zmian w innych sekcjach, a zwłaszcza w `## Wdrożenie`.

**Contract**: `- webhook-przyjecie: \`node narzedzia/webhook_przyjecie.js\`` i `- webhook-opis: \`node narzedzia/webhook_opis.js\``.

### Success Criteria:

#### Automated Verification:

- Starter przyjęcia z `PORT` zapisuje wynik `przeszło`: `PORT=8791 NA_ZYWO_ADRES=http://127.0.0.1:8791 NA_ZYWO_WYNIK=/tmp/wynik-przyjecie.json node narzedzia/webhook_przyjecie.js`, potem plik zawiera `"wynik":"przeszło"`
- Starter opisu z `PORT` zapisuje wynik `przeszło`: `PORT=8792 NA_ZYWO_ADRES=http://127.0.0.1:8792 NA_ZYWO_WYNIK=/tmp/wynik-opis.json node narzedzia/webhook_opis.js`, potem plik zawiera `"wynik":"przeszło"`
- Pełny zestaw testów przechodzi: `node --test`
- Zmiana dotyka tylko plików potrzebnych dla C1–C5: `python3 /tmp/przebieg-rozmowy-_lfydj7f/grupa-1/kopia/skills/impl-review/scripts/validate_change.py webhook-treningow --rules 6`

---

## Plan Changes

> Append-only. One entry per departure from the plan, written in the same commit as the phase. See `references/progress-format.md`.

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Punkt /webhook za flagą w Workerze

#### Automated

- [x] 1.1 Przypadki fazy przechodzą (siedem nazw `webhook: …`) — 36e2073

### Phase 2: Startery sprawdzenia na żywo i zamknięcie zmiany

#### Automated

- [x] 2.1 Starter przyjęcia z `PORT` zapisuje wynik `przeszło` — 3277741
- [x] 2.2 Starter opisu z `PORT` zapisuje wynik `przeszło` — 3277741
- [x] 2.3 Pełny zestaw testów przechodzi — 3277741
- [x] 2.4 Zmiana dotyka tylko plików potrzebnych dla C1–C5 — 3277741

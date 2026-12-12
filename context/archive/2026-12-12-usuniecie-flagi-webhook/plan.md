# Usunięcie flagi części z punktu /webhook Implementation Plan

## Overview

Zdejmujemy bramkę flagi z `/webhook` w `src/index.js` (razem z trasą `/flaga-webhook-treningow`, stałą ciasteczka i porównaniem sekretu `OBEJSCIE`) i przepisujemy `test/webhook.test.js` tak, żeby dowodził, że punkt jest otwarty. Odpowiedzi `webhook()` i lista na `/` zostają bez zmian; problem i kryteria są w `change.md`, ustalenia o kodzie w `research.md`.

**Co usuwa albo zastępuje.** Usuwa bramkę `dostepZFlagi` na `/webhook`, trasę `/flaga-webhook-treningow` ze stałą `CIASTECZKO_FLAGI` i funkcję `rowneWStalymCzasie` (używaną tylko przez bramkę) oraz cztery testy bramki w `test/webhook.test.js`; zastępuje je testami punktu otwartego.

**Czemu poprzednie nie zadziałało.** Research wymienia tylko jedną wcześniejszą zmianę (`webhook-treningow`), która flagę dodała z założenia jako tymczasową, więc nie ma poprzedniej próby, która by nie zadziałała.

## Części

- Worker: trasy i bramka — `src/index.js`
- Testy punktu `/webhook` — `test/webhook.test.js`

Zmienia układ: nie

## Current State Analysis

Stan kodu opisuje `research.md` (sekcje „Bramka flagi w `src/index.js`” i „Testy w `test/webhook.test.js`”); plan niczego tam nie zmienia. Sprawdzone w kodzie: `dostepZFlagi`, `CIASTECZKO_FLAGI` i `rowneWStalymCzasie` występują tylko w `src/index.js` (a ciasteczko flagi dodatkowo w teście `test/webhook.test.js:46-49`); żaden inny plik poza `src/` i `test/` ich nie używa. `test/strona.test.js` nie zależy od flagi. Brak `context/foundation/lessons.md` i `product-principles.md`, więc nie ma priorów z lekcji.

## Desired End State

- `POST /webhook` bez ciasteczka i nagłówka → 200 `{"przyjeto":true}`; `GET /webhook` → 200 z opisem; `/` i `/zdrowie` jak przed zmianą; `/flaga-webhook-treningow` → 404.
- `src/index.js` nie zawiera `CIASTECZKO_FLAGI`, `dostepZFlagi` ani `OBEJSCIE`.
- Weryfikacja: `node --test` zielone.

### Key Discoveries:

- `src/index.js:63` — jedyny warunek bramki; po jego zdjęciu `webhook()` (`src/index.js:37-45`) działa bez zmian, a metoda inna niż GET/POST dalej kończy w `nieMaStrony()`.
- `src/index.js:28` — `dostepZFlagi` jest eksportowana, ale nikt jej nie importuje: `test/webhook.test.js` bierze tylko `worker` i `TRENINGI`, więc usunięcie eksportu nie psuje importów.

## Decyzje planu

| Decyzja | Wybór | Uzasadnienie |
|---|---|---|
| Co z `rowneWStalymCzasie` | Usuwam razem z bramką | Używa jej tylko bramka, a C3 zabrania porównania sekretu `OBEJSCIE`; martwy kod nie zostaje. |
| Parametr `env` w `fetch` | Usuwam z sygnatury (`async fetch(request)`) | Po zdjęciu bramki nic go nie czyta; Cloudflare i tak go przekazuje, a testy wywołujące z drugim argumentem nadal działają. |
| Jak dowieść „bez nagłówka” w testach | Wywołania bez `x-obejscie` i bez ciasteczka, część z `env` z ustawionym `OBEJSCIE`, część bez `env` | Test z ustawionym sekretem i bez nagłówka dowodzi, że kod już niczego nie porównuje. |
| Sprawdzenie C3 o treści `src/index.js` | Jeden test czyta plik (`node:fs`, `new URL("../src/index.js", import.meta.url)`) i sprawdza `doesNotMatch` na `CIASTECZKO_FLAGI`, `dostepZFlagi` i `OBEJSCIE` | C3 wprost wymaga braku tych nazw w pliku; to kod uruchamiany przez program, nie test słów w tekście dla modelu. |
| Zakres plików | Tylko `src/index.js` i `test/webhook.test.js` | Ograniczenia z `change.md`; startery, workflow i `CLAUDE.md` zostają (starter wysyłający `X-Obejscie` przejdzie, bo nagłówek jest ignorowany). |
| Liczba faz | Jedna | Kod i testy tej samej, małej zmiany muszą wejść razem; rozdzielenie zostawiłoby fazę z czerwonymi testami. |

## What We're NOT Doing

- Podpis, klucz ani żadna inna ochrona `/webhook`; zapis treningów.
- Zmiany odpowiedzi `/webhook`, listy na `/` i `/zdrowie`.
- Zmiany `narzedzia/*`, `.github/workflows/*`, `wrangler.toml` i `CLAUDE.md` (w tym wzmianki o fladze w opisie projektu i `--var OBEJSCIE` w workflow).
- Testy w przeglądarce (kryteria: bez ekranów).

## Implementation Approach

Czyste usunięcie: najpierw zdjąć bramkę i martwy kod w `src/index.js`, w tej samej fazie przepisać testy. Testy bramki znikają, testy POST/GET/strony przechodzą na wariant bez ciasteczka i nagłówka, dochodzą testy C3.

## Phase 1: Zdjęcie flagi i testy otwartego punktu

**Criteria**: C1, C2, C3, C4

### Overview

Usunięcie bramki flagi z Workera i przepisanie `test/webhook.test.js` na dowód, że `/webhook` jest otwarty, a trasa flagi nie istnieje.

### Changes Required:

#### 1. Worker bez bramki flagi

**File**: `src/index.js`

**Intent**: Zdjąć bramkę flagi z `/webhook` i usunąć wszystko, co służyło tylko jej: stałą ciasteczka, trasę `/flaga-webhook-treningow`, `dostepZFlagi` i `rowneWStalymCzasie`. `webhook()` zostaje bez zmian.

**Contract**: W `fetch` warunek `/webhook` traci `&& dostepZFlagi(...)`; `fetch` przyjmuje tylko `request`. Po zmianie plik nie zawiera nazw `CIASTECZKO_FLAGI`, `dostepZFlagi` ani `OBEJSCIE` (także w komentarzach). `/flaga-webhook-treningow` spada do `nieMaStrony()` (404); `TRENINGI`, `strona`, `/` i `/zdrowie` bez zmian.

#### 2. Testy otwartego punktu

**File**: `test/webhook.test.js`

**Intent**: Usunąć cztery testy bramki (bez flagi 404, link flagi, nagłówek z sekretem, pusty nagłówek). Testy POST (scenariusz 1, C1), GET (scenariusz 2, C2) i „po przyjęciu strona i zdrowie bez zmian” (scenariusz 3, C2) przepisać na wywołania bez ciasteczka i bez `x-obejscie`; dodać dwa testy C3. Po jednym teście na krok scenariusza, bez testów ponad opis.

**Contract**: Pozostałe testy po zmianie (nazwy do sprawdzenia w wyniku):
- „webhook: POST przyjmuje trening i potwierdza” — POST bez nagłówka i ciasteczka: 200, `application/json`, `{ przyjeto: true }`, `TRENINGI` nietknięte; wywołany z `env` z ustawionym `OBEJSCIE` i raz bez `env`.
- „webhook: GET opisuje punkt” — GET bez nagłówka: 200, tekst wymienia `POST`, `data`, `rodzaj`, `minuty`.
- „webhook: po przyjęciu strona i zdrowie bez zmian” — `/` przed i po POST identyczne i równe `strona(TRENINGI)`; `/zdrowie` → `ok`.
- „webhook: link flagi nie istnieje” — `/flaga-webhook-treningow` → 404, `nie ma takiej strony`, bez `set-cookie`.
- „webhook: kod nie ma bramki flagi” — czyta `src/index.js` i sprawdza brak `CIASTECZKO_FLAGI`, `dostepZFlagi` i `OBEJSCIE`.

Import `strona` obok `TRENINGI` z `../src/index.js`; stałe `SEKRET`/`ENV` zostają tylko tam, gdzie test dowodzi, że ustawiony sekret nie jest porównywany.

#### 3. `CLAUDE.md` bez edycji w tej fazie

**File**: `CLAUDE.md`

**Intent**: Plik zmieniony już przez program zdejmujący pole `flaga części` (commit bdef0d0, usunięta jedna linia w `## Wdrożenie`); w tej fazie bez edycji. Wpis jest po to, żeby reguła 6 (`validate_change.py --rules 6`, kryterium 1.2) rozpoznała ten commit jako część zmiany.

**Contract**: Treść `CLAUDE.md` po fazie jest taka sama jak po commicie bdef0d0; faza nie dopisuje do niego ani jednego znaku.

### Success Criteria:

#### Automated Verification:

- Wszystkie testy, w tym pięć testów webhooka wymienionych wyżej, przechodzą (pełny zestaw, jedyne wywołanie w planie): `node --test`
- Zmiana dotyka tylko plików potrzebnych dla C1–C3: `python3 /tmp/przebieg-rozmowy-_lfydj7f/grupa-1/kopia/skills/impl-review/scripts/validate_change.py usuniecie-flagi-webhook --rules 6`

---

## Plan Changes

> Append-only. One entry per departure from the plan, written in the same commit as the phase. See `references/progress-format.md`.

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Zdjęcie flagi i testy otwartego punktu

#### Automated

- [x] 1.1 Wszystkie testy, w tym pięć testów webhooka, przechodzą: `node --test` — a9fc9da
- [x] 1.2 Zmiana dotyka tylko plików potrzebnych dla C1–C3 (`validate_change.py ... --rules 6`) — a9fc9da

<!-- PLAN-REVIEW-REPORT -->
# Plan Review: Punkt /webhook za flagą części Implementation Plan

- **Plan**: context/changes/webhook-treningow/plan.md
- **Mode**: Deep
- **Date**: 2026-12-12
- **Verdict**: REVISE
- **Findings**: 0 critical, 1 warnings, 1 observations

## Grounding

Grounding: 6/6 istniejących ścieżek ✓ (`src/index.js`, `src/odpowiedz.js`, `narzedzia/lokalnie.js`, `narzedzia/na_zywo.js`, `test/`, `CLAUDE.md`; nowe pliki planu jeszcze nie istnieją, jak ma być), 4/4 symbole ✓ (`instancja`, `TRENINGI`, `env` podawane do `worker.fetch`, kod startera w `na_zywo.js:10-33`). Reguły 4, 9, 10 `validate_change.py`: bez uwag. Głębokie sprawdzenie (Step 3) zrobione bezpośrednio czytaniem plików, bez pod-agenta: `lokalnie.js:16-17` przekazuje `env`, metodę i treść; jedyni wywołujący `worker.fetch` to `test/strona.test.js:12` i `narzedzia/lokalnie.js:16`, żaden nie zmienia się przez nowy drugi argument.

Najmniejsza zmiana (Step 1): Worker obsługuje `/webhook` (GET opis, POST `{"przyjeto":true}`) i `/flaga-webhook-treningow`, a bramka (ciasteczko flagi albo `X-Obejscie` równy niepustemu `OBEJSCIE`) zwraca tę samą 404 co nieznana ścieżka; testy C1–C4; dwa startery `webhook-przyjecie` i `webhook-opis` z liniami w `CLAUDE.md` (C5). Lean Execution: plan mieści się w tym zakresie; wspólny moduł `na_zywo_wzor.js` zamiast skopiowania ~25 linii dwa razy jest decyzją z `## Pytania do człowieka` i nie jest ponad minimum.

## Findings

### F1 — Kryteria 2.1 i 2.2 nie podają adresu, a wzór startera bierze go z `NA_ZYWO_ADRES`

- **Severity**: ⚠️ WARNING
- **Location**: Phase 2 — Success Criteria 2.1, 2.2 oraz Contract „Wspólny wzór i dwa startery”
- **Detail**: Wzór `na_zywo.js:12` ma `adres = process.env.NA_ZYWO_ADRES` także przy `PORT` (autopilot zawsze ustawia `NA_ZYWO_ADRES`, `scripts/autopilot.py:11336`). Plan każe `na_zywo_wzor.js` robić „to, co `na_zywo.js`”, ale nie mówi, skąd wzór bierze adres przy `PORT`, a polecenia 2.1/2.2 (`PORT=8791 NA_ZYWO_WYNIK=… node narzedzia/webhook_przyjecie.js`) go nie ustawiają. Przy kopii wzoru `new URL("/webhook", undefined)` rzuci, złapie to `catch` i plik dostanie `"wynik":"nie przeszło"`, więc kryteria 2.1/2.2 nie przejdą, a implementator musi zgadywać, czy wzór ma sam wyliczać adres z `PORT`/`HOST`.
- **Fix A ⭐ Recommended**: W poleceniach 2.1 i 2.2 dopisać `NA_ZYWO_ADRES=http://127.0.0.1:<PORT>` (tak samo, jak daje to autopilot), a w Contract napisać, że wzór czyta `NA_ZYWO_ADRES` w obu trybach, jak `na_zywo.js`.
  - Intent: within
- **Fix B**: Wzór przy `PORT` sam składa adres z `HOST` (domyślnie `127.0.0.1`) i `PORT`, gdy `NA_ZYWO_ADRES` jest pusty.
  - Intent: within
- **Decision**: AUTO-FIX (normalne używanie): kryteria 2.1 i 2.2 w obecnym brzmieniu nie przejdą, bo wzór czyta `NA_ZYWO_ADRES`, a polecenia z `PORT` go nie ustawiają. To błąd planu przy zwykłym wykonaniu fazy 2, a nie przypadek wymyślony. (Fix A)

### F2 — Bramka: dopasowanie ciasteczka „ma” i `env` bez zabezpieczenia

- **Severity**: 👁 OBSERVATION
- **Location**: Phase 1 — Contract „Odpowiedzi i trasowanie Workera”
- **Detail**: „nagłówek `cookie` ma `flaga-webhook-treningow=1`” czytane jako podciąg wpuści też np. `x-flaga-webhook-treningow=1`; do tego `env.OBEJSCIE` rzuci wyjątek, gdy `fetch` wywołano bez `env` (jak w `test/strona.test.js:12`). Oba przypadki są mało prawdopodobne (model zagrożenia i tak nie chroni przed celowym wejściem).
- **Fix**: W Contract napisać, że bramka rozbija `cookie` na pary `nazwa=wartość` i czyta `env?.OBEJSCIE`.
- **Decision**: AUTO-SKIP (przypadek szczególny): podciąg `x-flaga-webhook-treningow=1` w ciasteczku i wywołanie `fetch` bez `env` to przypadki hipotetyczne. Nie ma ich w „Chroni przed” (tylko przypadkowe wejście na `/webhook`), a bramka działa tylko na `/webhook`, więc istniejące testy bez `env` jej nie dotykają.

<!-- PLAN-REVIEW-REPORT -->
# Plan Review: Usunięcie flagi części z punktu /webhook

- **Plan**: context/changes/usuniecie-flagi-webhook/plan.md
- **Mode**: Deep (weryfikacja kodu zrobiona wprost w sesji, bez pod-agenta: plan dotyka dwóch plików, a trzy najryzykowniejsze twierdzenia sprawdziły się grepem i odczytem)
- **Date**: 2026-12-12
- **Verdict**: REVISE
- **Findings**: 1 critical, 0 warnings, 0 observations

## Grounding

Grounding: 4/4 ścieżek ✓ (`src/index.js`, `test/webhook.test.js`, `test/strona.test.js`, `narzedzia/*`), 3/3 symboli ✓ (`dostepZFlagi`, `CIASTECZKO_FLAGI`, `rowneWStalymCzasie` tylko w `src/index.js`; test używa ciasteczka flagi w `test/webhook.test.js:46-49`). Reguły 10, 4 i 9: bez uwag. Weryfikacja ryzykownych twierdzeń: `dostepZFlagi` jest eksportowana, ale nikt jej nie importuje (`test/webhook.test.js:3`, `test/strona.test.js:3`); `narzedzia/lokalnie.js` i startery podają `env` / `X-Obejscie`, a po zmianie nagłówek jest po prostu ignorowany; `test/strona.test.js` nie zależy od flagi.

Najmniejsza zmiana (Lean Execution): w `src/index.js` zdjąć warunek `dostepZFlagi` z `/webhook`, trasę `/flaga-webhook-treningow` i to, co służyło tylko bramce (stała ciasteczka, `dostepZFlagi`, `rowneWStalymCzasie`), a w `test/webhook.test.js` zastąpić testy bramki testami otwartego punktu i jednym testem C3 czytającym `src/index.js`. Plan robi dokładnie to, w jednej fazie; nic ponad to. Werdykt Lean Execution: bez uwag.

## Findings

### F1 — Kryterium 1.2 (reguła 6) nie przejdzie: `CLAUDE.md` z commita bdef0d0 nie jest w planie

- **Severity**: ❌ CRITICAL
- **Location**: Phase 1 — Success Criteria 1.2 i kryterium C4; sekcja „Changes Required”
- **Detail**: Plan zawiera `validate_change.py usuniecie-flagi-webhook --rules 6` jako warunek fazy (Progress 1.2, C4). Reguła 6 sprawdza wszystkie commity ze scope `(usuniecie-flagi-webhook)` w historii, a pliki spoza `context/` musi znaleźć w liniach `**File**:` faz albo w polu `**Files**` wpisu `## Plan Changes`. Commit `bdef0d0 chore(usuniecie-flagi-webhook): zdjęcie pola flaga części z ## Wdrożenie` zmienił `CLAUDE.md` (`git show --stat bdef0d0`: `CLAUDE.md | 1 -`), a plan wymienia tylko `src/index.js` i `test/webhook.test.js`. Dowód: uruchomione dziś polecenie z planu kończy się `exit 1` z linią `R6: CLAUDE.md: not in Changes Required of any phase nor in ## Plan Changes (changed in bdef0d0)`. Faza nie może więc przejść kroku 1.2, choć kod i testy będą poprawne, a C4 nie da się spełnić. Plan i `change.md` (Ograniczenia: „`## Wdrożenie` w CLAUDE.md zostaje tak, jak je zostawił program zdejmujący pole (commit bdef0d0)”) wiedzą o tym commicie, ale nie wpuszczają go do własnej listy plików.
- **Fix A ⭐ Recommended**: W „Changes Required” fazy 1 dodać trzeci punkt z linią `**File**: `CLAUDE.md``, z `Intent`: plik zmieniony już przez program w commicie bdef0d0 (zdjęte pole `flaga części`), w tej fazie bez edycji; `Contract`: treść `CLAUDE.md` bez zmian względem `bdef0d0`. Dzięki temu reguła 6 rozpoznaje ten plik, a ograniczenie z `change.md` zostaje spełnione.
  - Intent: within
- **Decision**: AUTO-FIX (normalne używanie): kryterium C4 wymaga, żeby `validate_change.py ... --rules 6` przeszło, a ono kończy się błędem R6 przez `CLAUDE.md` zmieniony w commicie bdef0d0 i nieobecny w liście plików planu. Dodanie wpisu o tym pliku bez jego edycji mieści się w intencji i ograniczeniach `change.md`, nie zmienia kryteriów i nie trafia na żadną bramkę.

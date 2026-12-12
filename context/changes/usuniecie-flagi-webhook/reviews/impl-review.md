<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Usunięcie flagi części z punktu /webhook

- **Plan**: context/changes/usuniecie-flagi-webhook/plan.md
- **Scope**: Phase 1 of 1
- **Date**: 2026-12-12
- **Verdict**: APPROVED
- **Findings**: 0 critical, 0 warnings, 3 observations

## Sprawdzenie

- Faza 1, 1.1 `node --test` → przyjęte z O1 (runs/2026-12-12-083541-goal-implement.md), commit a9fc9da.
- Faza 1, 1.2 `validate_change.py usuniecie-flagi-webhook --rules 6` → przyjęte z O2 (ten sam plik), commit a9fc9da.
- Kryteria C1–C4: spełnione. C1/C2 — `src/index.js:36-39` kieruje `/webhook` do `webhook()` bez bramki; testy POST/GET/strona/zdrowie w `test/webhook.test.js` przechodzą bez ciasteczka i nagłówka. C3 — `/flaga-webhook-treningow` spada do `nieMaStrony()` (404, bez `set-cookie`), a test czyta `src/index.js` i potwierdza brak `CIASTECZKO_FLAGI`, `dostepZFlagi`, `OBEJSCIE`. C4 — `node --test` i reguła 6 przechodzą.
- Punkt 1 (sekrety w CI): gałąź nie dodaje ani nie zmienia plików w `.github/workflows/` ani w `context/changes/usuniecie-flagi-webhook/chronione/.github/workflows/` — brak nowego użycia sekretów, punkt przechodzi.
- Punkt 2 (migracje bazy): gałąź nie dodaje migracji (projekt nie ma bazy) — punkt przechodzi.

## Findings

### F1 — Opisy w dokumentach nadal mówią o fladze części

- **Severity**: 👁 OBSERVATION
- **Location**: CLAUDE.md:3, context/foundation/infrastructure.md:6, context/foundation/test-plan.md:15
- **Detail**: Opis projektu w `CLAUDE.md` mówi, że webhook „idzie za flagą części (pole „flaga części”)”, a pole zdjął commit bdef0d0. `infrastructure.md` opisuje „flagę w kodzie (jednorazowy link ustawiający ciasteczko)”, a `test-plan.md` „treść za flagą widoczną bez ciasteczka”; mechanizm już nie istnieje. Plan i `change.md` zakazują zmian `CLAUDE.md` w tej zmianie, więc nie jest to błąd tej zmiany.
- **Fix**: Zaktualizować te opisy w osobnej zmianie (lub przez człowieka), bez ruszania `## Wdrożenie`.
- **Decision**: AUTO-SKIP (styl): to nieaktualny opis we wzmiankach o fladze w `CLAUDE.md`, `infrastructure.md` i `test-plan.md`. Nie jest to błąd w kodzie ani złamane kryterium C1–C4, a `change.md` ogranicza zmianę do `src/index.js` i `test/webhook.test.js`.

### F2 — Martwa zmienna OBEJSCIE w workflowach i starterach

- **Severity**: 👁 OBSERVATION
- **Location**: .github/workflows/start.yml:22, .github/workflows/wgranie.yml:25, narzedzia/na_zywo.js:15, narzedzia/lokalnie.js:30
- **Detail**: Workflowy nadal przekazują `--var "OBEJSCIE:$OBEJSCIE"`, a startery wysyłają `X-Obejscie` i ciasteczko; Worker ich już nie czyta. Sprawdzenia przechodzą, bo nagłówek jest ignorowany. Plan („What We're NOT Doing”) i ograniczenia `change.md` wyłączają te pliki ze zmiany; ta zmiana nie dotyka workflowów, więc nie powstaje nowe użycie sekretu.
- **Fix**: Usunąć przekazywanie `OBEJSCIE` i nagłówek w osobnej zmianie, razem z regułą o sekretach w CI.
- **Decision**: AUTO-SKIP (styl): `OBEJSCIE` w workflowach i starterach to stara pozostałość, której ta zmiana nie dodała. Przechodzą z nią wszystkie sprawdzenia, nie ma nowego użycia sekretu, a pliki te są poza ograniczeniami `change.md`.

### F3 — POST /webhook potwierdza każde ciało, także niepoprawny JSON

- **Severity**: 👁 OBSERVATION
- **Location**: src/index.js:15
- **Detail**: `webhook()` zwraca `{"przyjeto":true}` dla każdego POST, bez czytania ciała. Zachowanie nie jest nowe i jest poza intencją (C1 i „Czego nie robimy”: odpowiedzi `/webhook` bez zmian, bez zapisu).
- **Example**: POST `/webhook` z ciałem `nie json` → 200 `{"przyjeto":true}`, choć niczego nie przyjęto; `change.md` nie ma reguły dla takiego przypadku.
- **Fix**: Brak w tej zmianie; walidację ciała dodać dopiero razem z zapisem treningów.
- **Decision**: AUTO-SKIP (przypadek szczególny): potwierdzanie niepoprawnego JSON-a przez `POST /webhook` to stare zachowanie, które `change.md` zostawia bez zmian („odpowiedzi `/webhook` bez zmian, bez zapisu”). Nie ma go w „Chroni przed”, a w normalnym używaniu zegarek wysyła poprawny JSON.

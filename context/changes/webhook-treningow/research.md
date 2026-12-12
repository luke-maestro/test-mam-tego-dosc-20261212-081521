# Research: webhook-treningow

## Detailed Findings

### Worker (`src/index.js`)

- `fetch(request)` obsługuje tylko `/zdrowie` (200 `ok`) i `/` (HTML z `TRENINGI`); wszystko inne to 404 (`src/index.js:16-25`). Brakuje `/webhook` (C1, C2) i `/flaga-webhook-treningow` (C3).
- `fetch` nie przyjmuje drugiego argumentu `env`, więc `OBEJSCIE` nie jest czytane. Brakuje obsługi `env.OBEJSCIE` i czytania nagłówka `X-Obejscie` (C3).
- `TRENINGI` to stała eksportowana (`src/index.js:4`). `strona(treningi)` jest czysta (`src/index.js:9`). Webhook, który niczego nie zapisuje, spełnia C4 sam z siebie. Wystarczy go nie łączyć z `TRENINGI`.
- `src/odpowiedz.js` ma tylko `html()`. Odpowiedzi JSON i tekstowa dla webhooka trzeba zbudować (w `index.js` albo jako nową funkcję w `odpowiedz.js`).

### Sekret `OBEJSCIE` i środowisko

- Sekret trafia do Workera jako zmienna `--var OBEJSCIE:...` przy wgraniu wersji (`.github/workflows/wgranie.yml:26`) i przy wdrożeniu (`.github/workflows/start.yml:23`). Kod Workera nie musi niczego zmieniać w workflow. Wystarczy `env.OBEJSCIE`.
- `narzedzia/lokalnie.js:16-17` już przekazuje `env` do `worker.fetch`. Lokalna instancja ma więc `OBEJSCIE` z `process.env.OBEJSCIE` albo z argumentu `instancja`.
- Przy niezdefiniowanym `OBEJSCIE` (`lokalnie.js:30` daje `undefined`) pusty nagłówek `X-Obejscie` nie może przejść. Porównanie musi wymagać niepustego sekretu (C3).

### Testy (`test/strona.test.js`)

- Są tylko 2 testy: `strona()` i `/zdrowie`. Wywołują `worker.fetch(new Request(...))` bez `env`.
- Brakuje testów C1–C4: POST z flagą, GET z opisem, 404 bez flagi (GET i POST), `/flaga-webhook-treningow` ustawia ciasteczko, nagłówek `X-Obejscie` z `env`, pusty nagłówek przy braku `OBEJSCIE`, niezmienna strona i `TRENINGI`, `/zdrowie` = `ok`.

### Sprawdzenie na żywo

- `narzedzia/na_zywo.js` to jedyny starter, dla kroku `strona`. Robi GET `/`. Z `PORT` uruchamia `instancja` z losowym `OBEJSCIE` w środowisku i w nagłówku `X-Obejscie` (`na_zywo.js:10-15`). Bez `PORT` używa `NA_ZYWO_ADRES`, `NA_ZYWO_OBEJSCIE_NAGLOWEK`/`NA_ZYWO_OBEJSCIE` i `NA_ZYWO_CIASTECZKO` (`na_zywo.js:14-17`). Wynik zapisuje do `NA_ZYWO_WYNIK` z polami `wynik`, `powod`, `ustawienia`, `atrapy`, `uslugi`, `dowod`, `sprzatanie` (`na_zywo.js:30-33`).
- Brakuje starterów dla `webhook-przyjecie` (POST `/webhook`, oczekuje 200 i `{"przyjeto":true}`) i `webhook-opis` (GET `/webhook`, oczekuje 200 z opisem) oraz linii tych kroków w `## Sprawdzenie na żywo` w `CLAUDE.md`. Teraz jest tam tylko `strona` (C5).
- Starter dziedziczy z `na_zywo.js` wzór wyniku. Najmniej kodu da wspólny moduł albo kopia wzoru. Plik `na_zywo.js` ma kod na najwyższym poziomie, więc nie da się go zaimportować bez uruchomienia.

### CLAUDE.md i Wdrożenie

- Linia `flaga części: /flaga-webhook-treningow` jest już w `## Wdrożenie`. Nic do dopisania, a sekcji nie wolno zmieniać (Ograniczenia).
- Uwaga dla opisu `## Sprawdzenie na żywo`: robot ma dostać ciasteczko flagi przez `NA_ZYWO_CIASTECZKO`, a obejście ochrony (nagłówek `X-Obejscie`) obsługuje `na_zywo.js`.

## Code References

- `src/index.js:4` — stała `TRENINGI`, która ma zostać bez zmian
- `src/index.js:16-25` — `fetch`: tylko `/zdrowie` i `/`, reszta 404; brak `env`
- `src/odpowiedz.js:2` — jedyna funkcja odpowiedzi (`html`)
- `narzedzia/lokalnie.js:16-17` — `worker.fetch(request, env)` z `env.OBEJSCIE`
- `narzedzia/na_zywo.js:10-33` — wzór startera: instancja z `PORT`, nagłówki, plik wyniku
- `test/strona.test.js:11-15` — wzór testu `worker.fetch` bez `env`
- `.github/workflows/wgranie.yml:26` — `OBEJSCIE` jako `--var` Workera
- `CLAUDE.md` `## Sprawdzenie na żywo` — tylko linia `strona`
- `context/foundation/prd.md:28` — FR-002

## Architecture Insights

- Jeden Worker, bez frameworka i zależności, testy `node --test` przez `worker.fetch(new Request(url, {headers}), env)`.
- Flaga jest bramką przed obsługą `/webhook`: zwraca 404 (to samo co nieznana ścieżka), gdy nie ma ciasteczka flagi ani poprawnego `X-Obejscie`. Warunek `OBEJSCIE` musi odrzucać pusty sekret.
- Ciasteczko ustawia GET `/flaga-webhook-treningow`. Nazwa i wartość nie są podane w `change.md`; plan musi je ustalić i podać jako to samo dla Workera i dla `NA_ZYWO_CIASTECZKO`.
- Flaga jest tymczasowa i osobna mała zmiana ją usunie, więc bramkę trzeba trzymać w jednym miejscu (jedna funkcja), a obsługa webhooka ma być od niej niezależna.
- Zmiana ma dotykać tylko `src/index.js` (i ewentualnie `src/odpowiedz.js`), `test/`, `narzedzia/` i sekcji `## Sprawdzenie na żywo` w `CLAUDE.md` (C6).

## Wcześniejsze zmiany tego problemu

- brak

## Ryzyka do decyzji przed planem

- Starter nie może pominąć flagi: bez `PORT` (wersja pod adresem przeglądarki) robot zdobywa dostęp przez `NA_ZYWO_CIASTECZKO` albo nagłówek obejścia, ale to, jak ciasteczko jest wartością (nazwa=wartość), zależy od autopilota. Plan powinien przyjąć, że `NA_ZYWO_CIASTECZKO` to gotowy ciąg dla nagłówka `cookie`, tak jak w `na_zywo.js:17`.

## Open Questions

- Nazwa i wartość ciasteczka flagi: `change.md` ich nie podaje. Rekomendacja: stała nazwa (np. `flaga-webhook-treningow=1`), `Path=/`, `HttpOnly`, `Secure`.
- Czy GET `/flaga-webhook-treningow` bez żadnej ochrony ma zwracać 200 z krótkim tekstem (a nie przekierowanie)? `change.md` mówi tylko, że ustawia ciasteczko.
- Jak starterów dla dwóch kroków ma nie powielać kod `na_zywo.js`: wspólny moduł albo dwie kopie wzoru. Plan rozstrzyga, pamiętając o C6.

# Research: usunięcie flagi części z `/webhook`

## Detailed Findings

### Bramka flagi w `src/index.js` (C1, C2, C3)

- `src/index.js:63` — jedyne miejsce bramki: `/webhook` obsługuje `webhook(request)` tylko gdy `dostepZFlagi(request, env)`; inaczej leci do `nieMaStrony()` (404, `src/index.js:67`).
- `src/index.js:37-45` — `webhook()` już robi to, czego chcą C1 i C2: POST → `json({ przyjeto: true })`, GET → tekst z „POST”, `data`, `rodzaj`, `minuty`, inna metoda → `null` (czyli 404 po zdjęciu bramki, jak dziś). Nie wymaga zmian (zgodnie z „Nie zmieniamy odpowiedzi”).
- `src/index.js:15` — stała `CIASTECZKO_FLAGI`; użyta w `dostepZFlagi` (`:30`) i w trasie flagi (`:60`). Do usunięcia (C3).
- `src/index.js:17-25` — `rowneWStalymCzasie`; używana tylko przez `dostepZFlagi` (`:34`). Po zdjęciu bramki martwy kod; C3 wymaga braku „porównania sekretu `OBEJSCIE`”, więc funkcja wychodzi razem z bramką.
- `src/index.js:27-35` — `dostepZFlagi` (eksportowana). Do usunięcia. Żaden plik poza `test/webhook.test.js` jej nie importuje (grep: brak innych użyć).
- `src/index.js:58-62` — trasa `/flaga-webhook-treningow` ustawiająca ciasteczko. Do usunięcia; po usunięciu spada do `nieMaStrony()` (404), zgodnie z „Decyzjami z góry”.
- `src/index.js:52-57` — `/zdrowie` i `/` nie zależą od flagi; lista na `/` bez zmian. Parametr `env` w `fetch(request, env)` po zmianie jest nieużywany.

### Testy w `test/webhook.test.js`

- Wszystkie 7 testów zakłada bramkę: `ENV = { OBEJSCIE }` (`:7`), POST i GET wysyłają `x-obejscie` (`:20`, `:28`, `:69`).
- Do usunięcia, bo testują zachowanie, które znika: „bez flagi 404 dla GET i POST” (`:36-43`), „link flagi ustawia ciasteczko…” (`:45-53`), „nagłówek X-Obejscie z sekretem wpuszcza” (`:55-58`), „pusty nagłówek bez OBEJSCIE nie wpuszcza” (`:60-65`).
- Do przepisania na wariant bez ciasteczka i nagłówka: POST (`:18-25`, C1), GET (`:27-34`, C2), „po przyjęciu strona i zdrowie bez zmian” (`:67-75`, C2).
- Brakuje testu C3: `/flaga-webhook-treningow` → 404; brakuje też sprawdzenia, że `src/index.js` nie zawiera `CIASTECZKO_FLAGI`/`dostepZFlagi`/`OBEJSCIE` (np. odczyt pliku i `assert.doesNotMatch`) oraz testu GET `/` ze stałą treścią (`strona(TRENINGI)`, już w `test/strona.test.js`, tu tylko porównanie przed/po).
- Żeby test był prawdziwie „bez nagłówka”, wywołania powinny iść bez `env` albo z `{}`; test z `OBEJSCIE` ustawionym w `env` i bez nagłówka lepiej dowodzi, że kod już nie porównuje sekretu.

### Startery i CI — poza zakresem, ale warto znać

- `narzedzia/webhook_przyjecie.js`, `narzedzia/webhook_opis.js` używają `narzedzia/na_zywo_wzor.js`, które z `PORT` startuje instancję z `OBEJSCIE` i wysyła `X-Obejscie` (`na_zywo_wzor.js:13,17`). Po zdjęciu bramki nagłówek jest ignorowany, więc starter przejdzie; „bez ciasteczka” spełnia, bo sprawdzane jest tylko, czy odpowiedź to 200. Ograniczenia zabraniają ich zmiany.
- `.github/workflows/start.yml:22-23`, `wgranie.yml:25-26` przekazują `--var OBEJSCIE`; zmienna po zmianie jest nieużywana przez kod, ale ograniczenia nie pozwalają dotykać workflow. `narzedzia/lokalnie.js:30` też przekazuje `OBEJSCIE` do `env`, co jest nieszkodliwe.
- `CLAUDE.md` `## Wdrożenie` — pole `flaga części` już zdjęte (bdef0d0); linia 3 CLAUDE.md wciąż wspomina flagę w opisie projektu, ale poza zakresem (ograniczenie: tylko `src/index.js` i `test/webhook.test.js`).

## Code References

- `src/index.js:15` — `CIASTECZKO_FLAGI`
- `src/index.js:17-25` — `rowneWStalymCzasie` (tylko dla bramki)
- `src/index.js:27-35` — `dostepZFlagi`
- `src/index.js:37-45` — `webhook()` (odpowiedzi zostają)
- `src/index.js:58-62` — trasa `/flaga-webhook-treningow`
- `src/index.js:63-66` — warunek bramki na `/webhook`
- `test/webhook.test.js:7,20,28,69` — zależność testów od `OBEJSCIE`/`x-obejscie`
- `test/webhook.test.js:36-65` — testy bramki do usunięcia
- `narzedzia/na_zywo_wzor.js:13,17` — starter wysyła `X-Obejscie` z `PORT`

## Architecture Insights

- Zmiana jest czystym usunięciem: `webhook()` zostaje bez zmian, a w `fetch` warunek `&& dostepZFlagi(...)` znika z `/webhook`; razem z nim wychodzą stała ciasteczka, trasa flagi, `dostepZFlagi` i `rowneWStalymCzasie` (inaczej C3 „bez porównania sekretu” by się nie spełnił, a martwy kod zostałby).
- Weryfikacja: `node --test` (CLAUDE.md `## Verify`). C3 część o treści pliku wymaga testu czytającego `src/index.js`.
- Zakres plików: tylko `src/index.js` i `test/webhook.test.js` (C4); nie dotykać startera, workflow ani CLAUDE.md.
- Ryzyko wysokie z change.md: otwarty publiczny POST bez zapisu; testy mają to jawnie przypiąć (200 bez sekretu).

## Wcześniejsze zmiany tego problemu

- `webhook-treningow` (S-02, `context/archive/2026-12-12-webhook-treningow/`) — dodała `/webhook` za flagą części, trasę `/flaga-webhook-treningow` i startery.

## Open Questions

- none (nie sprawdzano zewnętrznych usług; zmiana jest czysto lokalna w kodzie).

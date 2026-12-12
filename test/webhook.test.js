import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker, { TRENINGI, strona } from "../src/index.js";

const ADRES = "https://przyklad.invalid";
const ENV = { OBEJSCIE: "sekret-testowy" };
const TRENING = { data: "2026-12-11", rodzaj: "bieg", minuty: 40 };

const zapytanie = (sciezka, opcje = {}) => new Request(ADRES + sciezka, opcje);
const post = () =>
  zapytanie("/webhook", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(TRENING),
  });

test("webhook: POST przyjmuje trening i potwierdza", async () => {
  const przed = JSON.stringify(TRENINGI);
  for (const env of [ENV, undefined]) {
    const odpowiedz = await worker.fetch(post(), env);
    assert.equal(odpowiedz.status, 200);
    assert.match(odpowiedz.headers.get("content-type"), /application\/json/);
    assert.deepEqual(await odpowiedz.json(), { przyjeto: true });
  }
  assert.equal(JSON.stringify(TRENINGI), przed);
});

test("webhook: GET opisuje punkt", async () => {
  const odpowiedz = await worker.fetch(zapytanie("/webhook"), ENV);
  assert.equal(odpowiedz.status, 200);
  const tresc = await odpowiedz.text();
  for (const slowo of ["POST", "data", "rodzaj", "minuty"]) {
    assert.ok(tresc.includes(slowo), `opis ma wymieniać ${slowo}`);
  }
});

test("webhook: po przyjęciu strona i zdrowie bez zmian", async () => {
  const przed = await (await worker.fetch(zapytanie("/"), ENV)).text();
  assert.equal(przed, strona(TRENINGI));
  const przyjecie = await worker.fetch(post(), ENV);
  assert.equal(przyjecie.status, 200);
  const po = await (await worker.fetch(zapytanie("/"), ENV)).text();
  assert.equal(po, przed);
  const zdrowie = await worker.fetch(zapytanie("/zdrowie"), ENV);
  assert.equal(await zdrowie.text(), "ok");
});

test("webhook: link flagi nie istnieje", async () => {
  const odpowiedz = await worker.fetch(zapytanie("/flaga-webhook-treningow"), ENV);
  assert.equal(odpowiedz.status, 404);
  assert.equal(await odpowiedz.text(), "nie ma takiej strony");
  assert.equal(odpowiedz.headers.get("set-cookie"), null);
});

test("webhook: kod nie ma bramki flagi", () => {
  const kod = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  for (const nazwa of ["CIASTECZKO_FLAGI", "dostepZFlagi", "OBEJSCIE"]) {
    assert.doesNotMatch(kod, new RegExp(nazwa));
  }
});

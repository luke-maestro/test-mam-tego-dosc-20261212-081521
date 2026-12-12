import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { TRENINGI } from "../src/index.js";

const ADRES = "https://przyklad.invalid";
const SEKRET = "sekret-testowy";
const ENV = { OBEJSCIE: SEKRET };
const TRENING = { data: "2026-12-11", rodzaj: "bieg", minuty: 40 };

const zapytanie = (sciezka, opcje = {}) => new Request(ADRES + sciezka, opcje);
const post = (naglowki = {}) =>
  zapytanie("/webhook", {
    method: "POST",
    headers: { "content-type": "application/json", ...naglowki },
    body: JSON.stringify(TRENING),
  });

test("webhook: POST przyjmuje trening i potwierdza", async () => {
  const przed = JSON.stringify(TRENINGI);
  const odpowiedz = await worker.fetch(post({ "x-obejscie": SEKRET }), ENV);
  assert.equal(odpowiedz.status, 200);
  assert.match(odpowiedz.headers.get("content-type"), /application\/json/);
  assert.deepEqual(await odpowiedz.json(), { przyjeto: true });
  assert.equal(JSON.stringify(TRENINGI), przed);
});

test("webhook: GET opisuje punkt", async () => {
  const odpowiedz = await worker.fetch(zapytanie("/webhook", { headers: { "x-obejscie": SEKRET } }), ENV);
  assert.equal(odpowiedz.status, 200);
  const tresc = await odpowiedz.text();
  for (const slowo of ["POST", "data", "rodzaj", "minuty"]) {
    assert.ok(tresc.includes(slowo), `opis ma wymieniać ${slowo}`);
  }
});

test("webhook: bez flagi 404 dla GET i POST", async () => {
  const get = await worker.fetch(zapytanie("/webhook"), ENV);
  assert.equal(get.status, 404);
  assert.equal(await get.text(), "nie ma takiej strony");
  const wyslane = await worker.fetch(post({ "x-obejscie": "zly-sekret" }), ENV);
  assert.equal(wyslane.status, 404);
  assert.equal(await wyslane.text(), "nie ma takiej strony");
});

test("webhook: link flagi ustawia ciasteczko i otwiera punkt", async () => {
  const flaga = await worker.fetch(zapytanie("/flaga-webhook-treningow"), ENV);
  assert.equal(flaga.status, 200);
  const ciasteczko = flaga.headers.get("set-cookie");
  assert.match(ciasteczko, /^flaga-webhook-treningow=1/);
  const odpowiedz = await worker.fetch(post({ cookie: ciasteczko.split(";")[0] }), ENV);
  assert.equal(odpowiedz.status, 200);
  assert.deepEqual(await odpowiedz.json(), { przyjeto: true });
});

test("webhook: nagłówek X-Obejscie z sekretem wpuszcza", async () => {
  const odpowiedz = await worker.fetch(zapytanie("/webhook", { headers: { "x-obejscie": SEKRET } }), ENV);
  assert.equal(odpowiedz.status, 200);
});

test("webhook: pusty nagłówek bez OBEJSCIE nie wpuszcza", async () => {
  for (const env of [{}, { OBEJSCIE: "" }, undefined]) {
    const odpowiedz = await worker.fetch(zapytanie("/webhook", { headers: { "x-obejscie": "" } }), env);
    assert.equal(odpowiedz.status, 404);
  }
});

test("webhook: po przyjęciu strona i zdrowie bez zmian", async () => {
  const przed = await (await worker.fetch(zapytanie("/"), ENV)).text();
  const przyjecie = await worker.fetch(post({ "x-obejscie": SEKRET }), ENV);
  assert.equal(przyjecie.status, 200);
  const po = await (await worker.fetch(zapytanie("/"), ENV)).text();
  assert.equal(po, przed);
  const zdrowie = await worker.fetch(zapytanie("/zdrowie"), ENV);
  assert.equal(await zdrowie.text(), "ok");
});

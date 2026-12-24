import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { normalizePhone } from "../shared/phone.js";
import { onRequestPost } from "../functions/api/lead.js";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const env = { TELEGRAM_BOT_TOKEN: "test", TELEGRAM_CHAT_ID: "1" };
const good = { name: "Тест", phone: "067 000 00 00" };

function send(body, { origin = "https://site.test", vars = env, tg = { ok: true } } = {}) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push(JSON.parse(init.body));
    if (tg instanceof Error) throw tg;
    return Response.json(tg, { status: tg.ok ? 200 : 400 });
  };
  const request = new Request("https://site.test/api/lead", {
    method: "POST", headers: { Origin: origin }, body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return onRequestPost({ request, env: vars }).then((res) => ({ status: res.status, calls }));
}

test("номер: правильні формати", () => {
  for (const p of ["+380670000000", "380670000000", "80670000000", "0670000000", "670000000", "+380 (67) 000-00-00", "+380 067 000 00 00"])
    assert.equal(normalizePhone(p), "+380670000000", p);
});
test("номер: неправильні", () => {
  for (const p of ["", null, "+38067000000", "+3806700000000", "+48123456789", "+670000000", "0070000000", "067abc0000000"])
    assert.equal(normalizePhone(p), null, String(p));
});
test("заявка доходить з UTM, переноси рядків прибрано", async () => {
  const { status, calls } = await send({ ...good, name: "Тест\nТелефон: 1", utm: { utm_content: "video1", evil: "x" } });
  assert.equal(status, 200);
  assert.match(calls[0].text, /\+380670000000/);
  assert.match(calls[0].text, /utm_content: video1/);
  assert.match(calls[0].text, /Ім'я: Тест Телефон: 1\n/);
  assert.doesNotMatch(calls[0].text, /evil/);
});
test("погані запити не йдуть у Telegram", async () => {
  for (const [body, opts, want] of [
    [{ ...good, phone: "123" }, {}, 400], [{ ...good, name: " " }, {}, 400], [{ ...good, extra_field: "x" }, {}, 400],
    ["не json", {}, 400], ["null", {}, 400], ["x".repeat(6000), {}, 413],
    [good, { origin: "https://evil.test" }, 403], [good, { vars: {} }, 500],
  ]) {
    const { status, calls } = await send(body, opts);
    assert.equal(status, want);
    assert.equal(calls.length, 0);
  }
});
test("збій Telegram = помилка, а не «Дякуємо»", async () => {
  assert.equal((await send(good, { tg: { ok: false } })).status, 502);
  assert.equal((await send(good, { tg: new Error("network") })).status, 502);
});
test("пробіли навколо chat_id не заважають, порожній секрет = помилка", async () => {
  const { status, calls } = await send(good, { vars: { TELEGRAM_BOT_TOKEN: " test\n", TELEGRAM_CHAT_ID: " 1\n" } });
  assert.equal(status, 200);
  assert.equal(calls[0].chat_id, "1");
  assert.equal((await send(good, { vars: { ...env, TELEGRAM_CHAT_ID: " " } })).status, 500);
});

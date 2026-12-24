// Обробник заявок: POST /api/lead -> повідомлення в Telegram.
// Секрети TELEGRAM_BOT_TOKEN і TELEGRAM_CHAT_ID задаються в налаштуваннях Cloudflare.
import config from "../../config.js";
import { normalizePhone } from "../../shared/phone.js";

const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
const clean = (v, max) =>
  typeof v === "string" ? v.replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim().slice(0, max) : "";
const reply = (status, body) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) return reply(403, { ok: false, error: "origin" });

  let data;
  try {
    const text = await request.text();
    if (text.length > 5000) return reply(413, { ok: false, error: "size" });
    data = JSON.parse(text);
  } catch {
    return reply(400, { ok: false, error: "json" });
  }
  if (!data || typeof data !== "object") return reply(400, { ok: false, error: "json" });
  if (data.extra_field) return reply(400, { ok: false, error: "bot" }); // приховане поле заповнив бот

  const name = clean(data.name, 60);
  const phone = normalizePhone(data.phone);
  if (name.length < 2) return reply(400, { ok: false, error: "name" });
  if (!phone) return reply(400, { ok: false, error: "phone" });

  // trim: при копіюванні в Cloudflare легко захопити пробіл або перенос рядка.
  const token = String(env.TELEGRAM_BOT_TOKEN ?? "").trim();
  const chatId = String(env.TELEGRAM_CHAT_ID ?? "").trim();
  if (!token || !chatId) {
    const missing = [!token && "TELEGRAM_BOT_TOKEN", !chatId && "TELEGRAM_CHAT_ID"].filter(Boolean);
    console.error("Не задано в Cloudflare:", missing.join(", "));
    return reply(500, { ok: false, error: "setup" });
  }

  const { product } = config;
  const utm = UTM.map((k) => [k, clean(data.utm?.[k], 150)]).filter(([, v]) => v);
  const lines = [
    "🔥 Нова заявка",
    `Ім'я: ${name}`,
    `Телефон: ${phone}`,
    `Товар: ${product.name} (${product.sku})`,
    `Ціна: ${product.price} грн`,
    `Час: ${new Date().toLocaleString("uk-UA", { timeZone: "Europe/Kyiv" })}`,
    ...(utm.length ? ["", ...utm.map(([k, v]) => `${k}: ${v}`)] : []),
  ];

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join("\n"),
        link_preview_options: { is_disabled: true },
      }),
      signal: AbortSignal.timeout(8000),
    });
    const result = await res.json();
    if (!result.ok) throw new Error(`Telegram ${res.status}: ${clean(result.description, 200)}`);
  } catch (e) {
    console.error("Заявку не доставлено:", e.name, safeReason(e)); // без даних клієнта і токена
    return reply(502, { ok: false, error: "delivery" });
  }
  return reply(200, { ok: true });
}

const safeReason = (e) => (/^Telegram \d+: /.test(e.message) ? e.message : "");

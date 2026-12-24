// Збирає готовий сайт у dist/ з config.js. Без залежностей: node build.js
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import c from "./config.js";

const at = (p) => new URL(p, import.meta.url);
const warnings = [];
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const t = (s) => esc(s).replaceAll("[УТОЧНИТИ]", "<mark>[УТОЧНИТИ]</mark>"); // текст на сторінці
const price = `${c.product.price.toLocaleString("uk-UA")} грн`;

if (!(c.product.price > 0)) throw new Error("config.js: product.price має бути числом більше 0");
if (c.metaPixelId && !/^\d+$/.test(c.metaPixelId)) throw new Error("config.js: metaPixelId має містити лише цифри");
if (c.siteUrl && !/^https:\/\/[^/]+$/.test(c.siteUrl)) throw new Error('config.js: siteUrl має бути як "https://site.pages.dev"');

(function scan(v, path) {
  if (typeof v === "string" && v.includes("[УТОЧНИТИ]")) warnings.push(`[УТОЧНИТИ] у ${path}: ${v}`);
  else if (v && typeof v === "object") for (const k in v) scan(v[k], path ? `${path}.${k}` : k);
})(c, "");
if (!c.metaPixelId) warnings.push("Піксель вимкнено: порожній metaPixelId");
if (!c.seller.phone && !c.seller.email) warnings.push("Нема контактів продавця: seller.phone / seller.email");
if (!c.photos.length) warnings.push("Нема фото: на сайті заглушка");
for (const p of c.photos) {
  if (!existsSync(at(`photos/${p.file}`))) throw new Error(`Нема файлу photos/${p.file}`);
  const kb = Math.round(statSync(at(`photos/${p.file}`)).size / 1024);
  if (kb > 200) warnings.push(`photos/${p.file} важить ${kb} КБ, краще до 200`);
}

const css = readFileSync(at("src/style.css"), "utf8");
const src = (p) => `/photos/${encodeURIComponent(p.file)}`;
const [main, ...rest] = c.photos;

// autoConfig=false: піксель сам не збирає кліки та дані з форми, лише PageView і Lead.
const pixel = c.metaPixelId && `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('set','autoConfig',false,'${c.metaPixelId}');fbq('init','${c.metaPixelId}');fbq('track','PageView');</script>
<noscript><img height="1" width="1" style="display:none" alt="" src="https://www.facebook.com/tr?id=${c.metaPixelId}&ev=PageView&noscript=1"></noscript>`;

const contacts = [
  c.seller.phone && `<a href="tel:${esc(c.seller.phone)}">${esc(c.seller.phone)}</a>`,
  c.seller.email && `<a href="mailto:${esc(c.seller.email)}">${esc(c.seller.email)}</a>`,
].filter(Boolean).join(", ") || t("[УТОЧНИТИ]");

const page = ({ title, head = "", body }) => `<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="theme-color" content="#171c14">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23171c14'/%3E%3Ccircle cx='16' cy='16' r='8' fill='%23ff9b3d'/%3E%3C/svg%3E">
${head}
<style>${css}</style>
</head>
<body>
${body}
</body>
</html>
`;

const list = (items, tag = "li") => items.map((i) => `<${tag}><h3>${t(i.title)}</h3><p class="soft">${t(i.text)}</p></${tag}>`).join("\n");
const errorText = "Не вдалося надіслати заявку. Спробуй ще раз" + (c.seller.phone ? ` або зателефонуй: ${c.seller.phone}` : " за хвилину") + ".";

const index = page({
  title: c.seo.title,
  head: `<meta name="description" content="${esc(c.seo.description)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(c.seo.title)}">
<meta property="og:description" content="${esc(c.seo.description)}">
${c.siteUrl ? `<meta property="og:url" content="${esc(c.siteUrl)}/">` : ""}
${c.siteUrl && main ? `<meta property="og:image" content="${esc(c.siteUrl + src(main))}">` : ""}
<link rel="modulepreload" href="/phone.js">
<script type="module" src="/app.js"></script>
${pixel}`,
  body: `<main>
<div class="hero"><div class="wrap">
<div class="top"><h1>${t(c.hero.title)}</h1><p>${t(c.hero.text)}</p></div>
<div class="pic">${main ? `<img class="photo" src="${src(main)}" alt="${esc(main.alt)}" fetchpriority="high">` : `<div class="photo empty">Тут буде фото товару</div>`}</div>
<div class="buy"><p class="price">${price}</p><a class="btn" href="#order">${t(c.cta)}</a><p class="note">${t(c.hero.note)}</p></div>
</div></div>
${rest.length ? `<div class="gallery" role="region" tabindex="0" aria-label="Фото товару">${rest.map((p) => `<img class="photo" src="${src(p)}" alt="${esc(p.alt)}" loading="lazy">`).join("")}</div>` : ""}
<section class="wrap"><h2>${t(c.benefits.title)}</h2><ul class="benefits">${list(c.benefits.items)}</ul></section>
<section class="wrap"><h2>${t(c.how.title)}</h2><ol class="steps">${c.how.steps.map((s) => `<li><h3>${t(s.title)}</h3><p class="soft">${t(s.text)}</p></li>`).join("\n")}</ol></section>
<section class="wrap"><h2>${t(c.specs.title)}</h2><dl class="specs">${c.specs.rows.map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${t(v)}</dd></div>`).join("\n")}</dl></section>
<section class="wrap"><h2>${t(c.delivery.title)}</h2><div class="delivery">${list(c.delivery.items, "div")}</div></section>
<section class="wrap"><h2>${t(c.faq.title)}</h2><div class="faq">${c.faq.items.map((f) => `<details><summary>${t(f.q)}</summary><p class="soft">${t(f.a)}</p></details>`).join("\n")}</div></section>
<section class="order" id="order"><div class="wrap">
<div id="order-form">
<h2>${t(c.form.title)}</h2><p>${t(c.form.text)}</p><p class="price">${price}</p>
<form id="lead-form" method="post" novalidate data-product="${esc(c.product.name)}" data-price="${c.product.price}" data-error="${esc(errorText)}">
<label for="name">Ім'я</label>
<input id="name" name="name" autocomplete="name" maxlength="60" required aria-describedby="name-error">
<p class="err" id="name-error"></p>
<label for="phone">Телефон</label>
<input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="25" placeholder="+380" required aria-describedby="phone-error">
<p class="err" id="phone-error"></p>
<div class="trap" aria-hidden="true"><input name="extra_field" tabindex="-1" autocomplete="off"></div>
<button class="btn">${t(c.form.button)}</button>
<p class="err" id="form-status" role="alert"></p>
<p class="legal">Надсилаючи заявку, ти погоджуєшся з <a href="/privacy">політикою конфіденційності</a>.</p>
</form>
<noscript>Щоб надіслати заявку, увімкни JavaScript у браузері.</noscript>
</div>
<div id="thanks" tabindex="-1" hidden><h2>${t(c.form.thanksTitle)}</h2><p>${t(c.form.thanksText)}</p></div>
</div></section>
</main>
<footer><div class="wrap"><p>Продавець: ${t(c.seller.name)}</p><p>Контакти: ${contacts}</p><p><a href="/privacy">Політика конфіденційності</a></p></div></footer>
<div class="bar off" id="buy-bar"><span class="price">${price}</span><a class="btn" href="#order">${t(c.cta)}</a></div>`,
});

const privacy = page({
  title: "Політика конфіденційності",
  body: `<main class="wrap doc">
<a href="/">← На головну</a>
<h1>Політика конфіденційності</h1>
<p class="soft">Оновлено: ${t(c.privacy.updated)}</p>
<h2>Хто обробляє дані</h2>
<p>Продавець: ${t(c.seller.name)}. Контакти: ${contacts}.</p>
<h2>Які дані ми отримуємо</h2>
<ul><li>ім'я і телефон, які ви вказали у формі;</li><li>адресу доставки та інші дані для відправлення, які ви назвали телефоном;</li><li>рекламні мітки з посилання (utm), щоб розуміти, яка реклама спрацювала.</li></ul>
<h2>Навіщо</h2>
<p>Щоб зателефонувати вам, оформити й доставити замовлення, прийняти оплату та розглянути повернення.</p>
<h2>Кому передаємо</h2>
<ul><li>постачальнику, який відправляє товар, і службі доставки: дані для відправлення;</li><li>Telegram: через нього ми отримуємо заявки;</li><li>Cloudflare: на його серверах працює сайт.</li></ul>
<p>Сервери цих сервісів можуть бути за межами України. Дані ми не продаємо.</p>
${c.metaPixelId ? `<h2>Meta Pixel і файли cookie</h2>
<p>На головній сторінці працює Meta Pixel. Він повідомляє Meta про перегляд сторінки й факт надсилання заявки та може використовувати файли cookie, IP-адресу і дані про браузер. Ім'я і телефон із форми ми в Meta не передаємо. Файли cookie можна вимкнути в налаштуваннях браузера.</p>` : ""}
<h2>Скільки зберігаємо</h2>
<p>Термін зберігання заявок: ${t(c.privacy.retention)}.</p>
<h2>Ваші права</h2>
<p>За Законом України «Про захист персональних даних» ви можете дізнатися, які ваші дані ми маємо, виправити їх, вимагати видалення або відкликати згоду. Для цього зв'яжіться з нами. Ви також можете звернутися до Уповноваженого Верховної Ради України з прав людини.</p>
</main>`,
});

rmSync(at("dist"), { recursive: true, force: true });
mkdirSync(at("dist/photos"), { recursive: true });
writeFileSync(at("dist/index.html"), index);
writeFileSync(at("dist/privacy.html"), privacy);
writeFileSync(at("dist/_headers"), "/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: strict-origin-when-cross-origin\n");
cpSync(at("src/app.js"), at("dist/app.js"));
cpSync(at("shared/phone.js"), at("dist/phone.js"));
for (const p of c.photos) cpSync(at(`photos/${p.file}`), at(`dist/photos/${p.file}`));

console.log(`Готово: dist/ (index.html ${(index.length / 1024).toFixed(1)} тис. символів)`);
if (warnings.length) console.log(`\nПеред рекламою виправ (${warnings.length}):\n- ${warnings.join("\n- ")}`);

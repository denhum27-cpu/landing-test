# Лендінг для тесту попиту

Реклама Meta → лендінг → заявка в Telegram.

## Змінити товар
Усі тексти, ціна, фото, контакти й Pixel ID лежать у `config.js`. Фото клади в `photos/` (WebP або JPG, до 200 КБ).

    npm run build   # збирає dist/ і показує, що ще треба уточнити
    npm test

## Запуск на Cloudflare
1. Telegram: створи бота в @BotFather, збережи токен, натисни Start у своєму боті. `chat.id` видно за адресою
   `https://api.telegram.org/bot<ТОКЕН>/getUpdates`.
2. Cloudflare → Workers & Pages → Create application → From Git repository → GitHub → `landing-test`.
   - Назва проєкту: `landing-test` (як `name` у `wrangler.jsonc`)
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
3. Після першого деплою: проєкт → Settings → Variables and Secrets. Додай з типом **Secret**
   `TELEGRAM_BOT_TOKEN` і `TELEGRAM_CHAT_ID`, збережи й задеплой.
4. Надішли тестову заявку із сайту `*.workers.dev`.
5. Впиши адресу сайту в `siteUrl`, а ID пікселя в `metaPixelId`.

## Meta Pixel
`PageView` спрацьовує при відкритті, `Lead` лише після доставки заявки в Telegram.
Перевір у Events Manager → Test events. Automatic advanced matching залиш вимкненим:
у політиці сказано, що ім'я і телефон у Meta не передаються.

## Правила
Репозиторій публічний: токени лише в секретах Cloudflare, дані клієнтів сюди не додавати.
Якщо токен потрапив у код, одразу відклич його в @BotFather (`/revoke`).

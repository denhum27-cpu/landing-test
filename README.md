# Лендінг для тесту попиту

Реклама Meta → лендінг → заявка в Telegram.

## Змінити товар
Усі тексти, ціна, фото, контакти й Pixel ID лежать у `config.js`. Фото клади в `photos/` (WebP або JPG, до 200 КБ).

    npm run build   # збирає dist/ і показує, що ще треба уточнити
    npm test

## Запуск на Cloudflare Pages
1. Telegram: створи бота в @BotFather, збережи токен. Напиши боту будь-що, потім відкрий у браузері
   `https://api.telegram.org/bot<ТОКЕН>/getUpdates` і знайди `chat.id`.
2. Cloudflare → Workers & Pages → створи проєкт **Pages** (не Worker) і під'єднай цей репозиторій.
   - Build command: `npm run build`
   - Build output directory: `dist`
3. У налаштуваннях проєкту, розділ Variables and Secrets, додай як **Secret**:
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
4. Запусти деплой ще раз (секрети діють лише для нових деплоїв) і надішли тестову заявку.
5. Впиши адресу сайту в `siteUrl`, а ID пікселя в `metaPixelId`.

## Meta Pixel
`PageView` спрацьовує при відкритті, `Lead` лише після доставки заявки в Telegram.
Перевір у Events Manager → Test events. Automatic advanced matching залиш вимкненим:
у політиці сказано, що ім'я і телефон у Meta не передаються.

## Правила
Репозиторій публічний: токени лише в секретах Cloudflare, дані клієнтів сюди не додавати.
Якщо токен потрапив у код, одразу відклич його в @BotFather (`/revoke`).

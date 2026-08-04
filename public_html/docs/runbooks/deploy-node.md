# Развёртывание с аудитом (Node.js)

Инструкция для публикации Meta Calculator **с работающим аудитом сайта**. Node.js отдаёт и фронтенд (`dist/`), и API (`/api/*`) с одного домена.

## Что понадобится

- Сервер с Node.js 20+ (VPS, облако, Railway, Render и т.п.)
- Домен, направленный на сервер
- Этот репозиторий

> **Beget shared hosting** (только `public_html`) — аудит **не работает**. Нужен VPS/облако с Node или отдельный API-хостинг (см. [deploy-beget.md](./deploy-beget.md) § «Только калькулятор»).

## 1. Подготовка на сервере

```bash
git clone <repo-url> meta-calkulator
cd meta-calkulator
npm install
```

## 2. Запуск production

```bash
npm run build   # опционально: npm start соберёт сам, если dist/ пуст
npm start
```

Команда:

1. Собирает фронтенд (`npm run build` → `dist/`), если сборки ещё нет
2. Запускает сервер на `0.0.0.0:3001` с раздачей `dist/` и API

Проверка:

```bash
curl http://127.0.0.1:3001/api/health
# {"status":"ok"}
```

Откройте `http://<ip>:3001` — калькулятор и аудит должны работать.

Проверка SEO-чеклиста: укажите URL сайта → **SEO-чеклист** → страница `/checklist?url=…` → **Скачать PDF**.  
Meta по кластерам: URL сайта + ссылка на Google Таблицу → страница `/cluster-meta-report`.

## 3. Переменные окружения

| Переменная | По умолчанию | Назначение |
|------------|--------------|------------|
| `PORT` | `3001` | Порт HTTP |
| `HOST` | `0.0.0.0` (в `npm start`) | Интерфейс |
| `STATIC_DIR` | `dist` (в `npm start`) | Папка со сборкой фронтенда |
| `STATIC_DIR=0` | — | Только API, без статики |
| `CRAWL_MAX_PAGES` | `100` | Лимит страниц при крауле |
| `REPORT_CONTACT_EMAIL` | — | Email на титуле PDF чеклиста |
| `REPORT_CONTACT_PHONE` | — | Телефон на титуле PDF чеклиста |
| `REPORT_CONTACT_SITE` | — | Сайт на титуле PDF чеклиста |

Пример `.env` — [`.env.example`](../../.env.example).

## 4. Reverse proxy (nginx)

Пример для HTTPS на домене `calc.example.ru`:

```nginx
server {
    listen 443 ssl http2;
    server_name calc.example.ru;

    # ssl_certificate ... (Let's Encrypt)

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 10m;
    }
}
```

После `nginx -t && systemctl reload nginx` сайт доступен по HTTPS; API на том же origin — CORS не нужен.

## 5. Автозапуск (systemd)

`/etc/systemd/system/meta-calc.service`:

```ini
[Unit]
Description=Meta Calculator
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/meta-calkulator
Environment=PORT=3001
Environment=HOST=127.0.0.1
ExecStart=/usr/bin/npm start
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now meta-calc
```

## 6. Обновление

```bash
git pull
npm install
npm run build
sudo systemctl restart meta-calc   # или npm start
```

Перед публикацией на сервере: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`.

## 7. Раздельный деплой (статика + API)

Если фронтенд на Beget, а API на Node-хостинге:

```bash
VITE_API_BASE=https://api.example.com npm run build:hosting
```

Загрузите `ready-site/` на Beget. API должен отдавать CORS (включено для `/api/*`).

## См. также

- [deploy-beget.md](./deploy-beget.md) — только статика (калькулятор без аудита)
- [`docs/architecture/server.md`](../architecture/server.md) — API

# Qor shahar poygasi

Do'stlar bilan onlayn 3D chana poygasi: Three.js + Node.js + Socket.IO.

## Ishga tushirish

```bash
npm install
npm start
```

Keyin http://localhost:3000 ni oching. Ikki kishini sinash uchun ikkita brauzer oynasi kifoya.

## Qanday o'ynaladi

1. "Do'st bilan o'ynash" → "Xona ochish". 4 belgili ID chiqadi.
2. Do'stingiz saytga kirib ID'ni yozadi yoki siz yuborgan linkni ochadi.
3. Do'stlar "Tayyor"ni, xona egasi "Boshlash"ni bosadi.

Bir xonada 4 kishigacha. Bo'sh joylarga botlar qo'shiladi.

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `server.js` | Xonalar, ID, holatni uzatish, natijalar |
| `public/road.js` | Yo'l generatori: hududlar, burilish, tunnel, ko'prik (1, 2, 3 km) |
| `public/game.js` | O'yin; "onlayn poyga" bo'limi server bilan gaplashadi |
| `public/index.html`, `public/style.css` | Sahifa va ko'rinish |
| `test/server.test.js` | Server testlari (`npm test`) |

## Render

Web Service, Build: `npm install`, Start: `npm start`, Health check: `/healthz`.
Bepul tarifda server 15 daqiqa bo'sh tursa uxlaydi, qayta yonishi bir daqiqacha oladi.
Servisni bitta nusxada (1 instance) ishlating, chunki xonalar xotirada turadi.

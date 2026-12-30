# Lahza

CS2 demosi yoki o'yin videosidan momentlarni topib, shablonli montaj qiladigan bepul sayt. Server yo'q: demo ham, video ham foydalanuvchining telefonida qoladi.

- `js/analyze.js` - raundlar, statistika, ace, clutch va boshqa momentlar
- `js/scene.js` - o'yin sxemasi. Xarita o'yinchilar yurgan yo'llardan chiziladi
- `js/montage.js` - 12 shablon, killarni musiqa zarbiga moslash
- `js/music.js` - 4 ta o'z ritmimiz, foydalanuvchi qo'shig'ining ritmini aniqlash
- `js/video.js` - video o'qish, qizil ramkadagi killarni topish, MP4 yig'ish
- `vendor/demo_wasm*` - demo o'qigich, manbasi `manba/demo-wasm` da
- `namuna.bin` - ism va steamid larsiz namuna o'yin

Sinovlar: `node tests/demo.mjs <demo.dem>`, `node tests/ui.mjs <demo> <video> <musiqa> <papka>`

Kutubxonalar: [demoparser](https://github.com/LaihoE/demoparser) (MIT), [Mediabunny](https://mediabunny.dev) (MPL-2.0). Shriftlar: Oswald, Onest, Playfair Display, VT323, Rubik Mono One (OFL). Lahza Valve, Steam yoki FACEIT bilan bog'liq emas.

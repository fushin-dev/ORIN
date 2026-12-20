# Contributing

Thank you for looking. Small, focused changes are the easiest to accept.

1. Open an issue first for anything bigger than a fix, so we can agree on it before you spend time.
2. `npm install`, then `npm test` and `npm run test:desk` before and after your change.
3. Every word on the screen goes into `src/renderer/text.js`, in English and Turkish. If you cannot write Turkish, leave the English in both places and say so: someone will translate it.
4. Keep the page in its sandbox: new requests from the page go through `src/preload.cjs` and are checked in `src/main.cjs`.
5. The code is MIT. ORIN's name, figure, pictures and voice are not (see [ASSETS.md](ASSETS.md)); please do not send new art or voices for ORIN himself. Symbols, languages and fixes are welcome.

## Türkçe

Kısa ve tek konulu değişiklikler en kolay kabul edilenlerdir. Büyük bir şey için önce bir konu (issue) aç. Değişiklikten önce ve sonra `npm test` ve `npm run test:desk` çalıştır. Ekrandaki her yazı `src/renderer/text.js` içinde iki dilde olmalı. Kod MIT lisanslıdır; ORIN'in adı, figürü, görselleri ve sesi değildir.

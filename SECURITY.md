# Security

If you find a way for a page, a card or an update to do more than it should, please do not open a public issue. Use **Report a vulnerability** on the repository's Security tab instead. You will get an answer within a week.

What ORIN promises: the page runs in a sandbox without Node.js; it can ask only for what `src/preload.cjs` lists, and each request is checked; a card opens only a file that exists or an `http`/`https` address; an update is installed only if its SHA-512 matches the release.

---

Bir sayfanın, kartın ya da güncellemenin yapması gerekenden fazlasını yapabildiği bir yol bulursan herkese açık konu açma; deponun Security sekmesindeki **Report a vulnerability** ile bildir.

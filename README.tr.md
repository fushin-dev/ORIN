# ORIN

Windows için, aynı zamanda küçük bir evren olan bir masaüstü başlatıcı. Programların, klasörlerin ve web sayfaların obsidyen ve altın kartlara dönüşür. Başı yanan bir tutulma olan taş monolit ORIN de onlara göz kulak olur.

[English](README.md)

![ORIN masası](docs/media/desk-tr.jpg)

<p align="center">
  <img src="docs/media/cards.gif" width="49%" alt="Kart çatlayarak açılır">
  <img src="docs/media/planet.gif" width="49%" alt="ORIN bir gezegeni ezer">
  <img src="docs/media/black-hole.gif" width="49%" alt="Kara delik">
  <img src="docs/media/tear.gif" width="49%" alt="Gökyüzü yarılır">
</p>

## Neler yapar

- **Kartlar.** **+** ile program, dosya, klasör ya da web adresi ekle. Çift tıklayınca açılır: kart çatlar, parçaları ORIN'in başına akar. Yukarı çekip istediğin yere koy; sağ tıklayıp değiştir ya da kaldır. **Ayarlar → Kartlar** bölümünden bir kartı silmeden masadan gizleyebilir ya da kaldırabilirsin.
- **Yaşayan gökyüzü.** Bir gezegene tıkla, ORIN onu ışık ipliklerine ayırsın; sonra başka renkte yeniden doğar. Uzak bir ışığa tıkla, parmağını şıklatıp söndürsün.
- **Dört başka evren** köşelerdeki yırtık kâğıtlarda basılı. Çift tıklayınca yükselir.
- **Kara delik.** Bir kez tıkla, ikinciden önce iyi düşün. Sonrasında ORIN'e tıkla.
- **İki dil.** Hem yazılar hem ORIN'in sesi Türkçe ve İngilizce. Ayarlar'dan değişir.
- **İstersen sessiz.** Tek tuş her şeyi susturur, Hafif mod hareketi azaltır, gizli pencere hiç çizim yapmaz.

ORIN yalnız senin bilgisayarında çalışır. Hesap istemez, veri toplamaz. İnternete tek sorduğu şey yeni sürüm olup olmadığıdır; onu da kapatabilirsin.

## Kaynaktan çalıştırma

Node.js 22 ya da yenisi gerekir.

```
npm install
npm start
```

| Komut | Ne yapar |
|---|---|
| `npm run demo` | Hiçbir şey açmayan uydurma kartlarla, kendi masandan ayrı başlar |
| `npm test` | Kartları, ayarları, tuşları, yazıları ve güncellemeyi dener |
| `npm run test:desk` | Gerçek programı ekran dışındaki bir pencerede dener |
| `npm run build` | Kurulum dosyasını `dist/` içine yapar |

## Lisans

Kod [MIT lisanslıdır](LICENSE). ORIN'in adı, karakteri, görselleri ve sesi bu lisansa dahil değildir; Türkçe ses ticari olarak kullanılamaz: [ASSETS.md](ASSETS.md).

# ORIN

Windows için, aynı zamanda küçük bir evren olan bir masaüstü başlatıcı. Programların, klasörlerin ve web sayfaların obsidyen ve altın kartlara dönüşür. Başı yanan bir tutulma olan taş monolit ORIN de onlara göz kulak olur.

> Önce küçük, neşeli bir masa robotuydu. Sonra evrim geçirdi. Şimdi eski konsolların tanrısı.
>
> **Dikkat edin, o her şeyin farkında.**
> Aynı klasörü üst üste üç kez açtığını gördü. Bir şey demedi. Ama unutmadı.
> Seni yargılamaz. Yüksek sesle.
>
> <sub>(Rahat ol: hiçbir şey toplamaz, her şey senin bilgisayarında kalır. Sadece *bilir*.)</sub>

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
- **Raf.** **Alt+Shift+Space** (ya da çamaşır ipi simgesi) son ekran görüntülerini, indirilenleri ve kopyaladığın metinleri ekranın üstündeki bir ipe asar. Dosyaları sürükleyip bırak, Shift ya da Ctrl ile birden çok seç, **Enter** ile önizle, **C** ile görseli kırp (Enter kırpılmışı yeni dosya olarak kaydeder, bir daha Enter kopyalar), **Ctrl+C** ile kopyala. Kopyalanan metinler yalnız bellekte durur, uygulama kapanınca gider; parola yöneticisinin gizli işaretlediği metinler oraya hiç gelmez.
- **Video indir.** **Alt+Shift+D**, ok simgesi ya da masaya bir YouTube veya Instagram bağlantısı yapıştırmak köşede küçük bir pencere açar. Video, ses (MP3) ya da YouTube küçük resmi seç; dosyalar `İndirilenler\ORIN` klasörüne iner. İnen video küçük bir düzenleyicide açılır: böl (S), kenarlarını kırp, parça sil, döndür (R), kare al (F), geri al (Ctrl+Z), sonra tek yeni video ya da her parçayı ayrı kaydet. Asıl dosya hiç değişmez. Yalnız indirme hakkın olan içeriği indir ve sitenin kullanım koşullarına uy.
- **Metin kısayolları.** Klavye simgesi ya da **Ayarlar → Metin kısayolları**: bir metne tuş ver; o tuş metni, yazdığın alana her programda yapıştırır. Metinler bu bilgisayarda, profil klasöründe düz metin olarak saklanır.
- **Kendi tuşların.** Raf, indirme penceresi, masa ve sessizlik tuşları **Ayarlar → Tuşlar** bölümünden değişir.
- **İstersen sessiz.** Tek tuş her şeyi susturur, Hafif mod hareketi azaltır, gizli pencere hiç çizim yapmaz.

ORIN yalnız senin bilgisayarında çalışır. Hesap istemez, veri toplamaz. Kendiliğinden internete yalnız yeni sürüm olup olmadığını sorar; onu da kapatabilirsin. Video ve küçük resim yalnız sen isteyince indirilir.

<p align="center">
  <img src="docs/media/shelf.jpg" width="49%" alt="Raf">
  <img src="docs/media/download.jpg" width="49%" alt="İndirme penceresi">
  <img src="docs/media/editor.jpg" width="49%" alt="Video düzenleyici">
  <img src="docs/media/shortcuts.jpg" width="49%" alt="Metin kısayolları">
</p>

**Bütün tuşlar ve incelikler, resimleriyle:** [Raf](docs/shelf.tr.md) · [Video indirme ve düzenleme](docs/download.tr.md) · [Uzun tanıtım](docs/TANITIM.md)

## Kartlarını bir yapay zekâ ajanına ekletmek

Claude Code'a (ya da komut çalıştırabilen herhangi bir ajana) *"notlar klasörümü ORIN'e ekle"* de, ekler. Depoda bunun için bir beceri ([`.claude/skills/orin-add-card`](.claude/skills/orin-add-card/SKILL.md)) ve arkasında küçük bir komut var:

```
node scripts/add-card.cjs --name "Notlar" --target "D:\Notlar" --icon book
```

Kart ORIN'in kart gelen kutusuna bırakılır ve birkaç saniye içinde, yeniden başlatmadan masada belirir. ORIN onu **+** düğmesiyle aynı kurallarla denetler; yani bir ajan, bir kartın zaten açamayacağı hiçbir şeyi içeri sokamaz. Beceriyi bu klasörün dışında da kullanmak için `orin-add-card` klasörünü `%USERPROFILE%\.claude\skills` içine kopyala.

## Kaynaktan çalıştırma

Node.js 22 ya da yenisi gerekir.

```
npm install
npm start
```

İndirme penceresi **birlikte gelmeyen** iki ücretsiz program kullanır: video ve ses için [yt-dlp](https://github.com/yt-dlp/yt-dlp), daha iyi kalite ve düzenleyici için [FFmpeg](https://ffmpeg.org) (`ffprobe` ile). `yt-dlp.exe`, `ffmpeg.exe` ve `ffprobe.exe` dosyalarını (istersen YouTube için yt-dlp'nin kullanabildiği `deno.exe`'yi de) `PATH`'e ya da profilindeki `tools` klasörüne koy (`%APPDATA%\ORIN\tools`; indirme penceresinden de açılır). Küçük resim için ikisi de gerekmez. yt-dlp yoksa pencere bunu söyler ve nereden alınacağını gösterir.

Metin kısayolları ve raftaki kopyalanan metinler küçük bir Windows yardımcısı ister: `native/OrinHelper.cs`. `npm start` onu Windows ile gelen C# derleyicisiyle (.NET Framework 4) derler; `npm run build:helper` yalnız bunu yapar. Yardımcı olmadan da geri kalan her şey çalışır.

| Komut | Ne yapar |
|---|---|
| `npm run demo` | Hiçbir şey açmayan uydurma kartlarla, kendi masandan ayrı başlar |
| `npm test` | Kartları, ayarları, tuşları, yazıları, güncellemeyi, rafı, indirmeyi, düzenleyiciyi ve kısayolları dener (düzenleyici denemesi FFmpeg ister, yoksa atlanır) |
| `npm run test:desk` | Gerçek programı ekran dışındaki bir pencerede dener, sonra rafı, indirme penceresini ve kısayol penceresini bir anlığına açar |
| `npm run build` | Kurulum dosyasını `dist/` içine yapar |

## Lisans

Kod [MIT lisanslıdır](LICENSE). ORIN'in adı, karakteri, görselleri ve sesi bu lisansa dahil değildir; Türkçe ses ticari olarak kullanılamaz: [ASSETS.md](ASSETS.md).

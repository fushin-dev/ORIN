# Video indirme ve düzenleme

[English](download.md) · [ORIN'e dön](../README.tr.md)

Bir bağlantıyı kopyala, masaya dön, **Ctrl+V**'ye bas. Hepsi bu. İndirme penceresi bağlantı içinde hazır açılır. Ne kopyaladığını ORIN senden önce fark etti.

![İndirme penceresi](media/download.jpg)

## İndirmek

- **Üç yoldan açılır:** masaya bağlantı yapıştır, Windows'un herhangi bir yerinde **Alt+Shift+D**'ye bas ya da masadaki düğmeyi kullan.
- **YouTube ve Instagram:** YouTube videoları ve Shorts; Instagram gönderileri ve Reels. Yalnız herkese açık olanlar: giriş isteyen hiçbir şey indirilmez.
- **Video**: 1080p'ye kadar, sesiyle birlikte tek bir MP4.
- **Ses (MP3)**: yalnız ses; telefonuna ya da bir sonraki kurgun için hazır.
- **Kapak resmi**: bir YouTube videosunun kapağı, YouTube'daki en büyük boyutuyla (önce en büyüğünü dener, yoksa bir alta iner).
- **Güvenilir ilerleme:** dosya kaydedilmeden asla %100 demeyen gerçek bir ilerleme çubuğu ve her an **İptal**.
- **Bitince bildirim**, pencere kapalı olsa bile: *İndirme bitti*, dosyanın adıyla.
- **Nereye iner:** her zaman İndirilenler\ORIN. **Klasörü aç** ve **Klasörde göster** seni oraya götürür. Dosya aynı anda [rafa](shelf.tr.md) da asılır.
- **Anlaşılır hatalar:** gizli video, kaldırılmış video, internet yok, çok fazla istek: her biri için uzun bir yazı yerine tek kısa cümle.
- **Esc** pencereyi kapatır.

### Neye ihtiyaç duyar

İndirme, ORIN'le birlikte gelmeyen iki ücretsiz araç kullanır: **yt-dlp** (github.com/yt-dlp/yt-dlp) ve ffprobe'uyla birlikte **FFmpeg** (ffmpeg.org). .exe dosyalarını PATH'e ya da profilindeki tools klasörüne koy; pencerede bir **Araçlar klasörü** düğmesi var ve neyin eksik olduğunu söyler. Kapak resimleri bunlar olmadan da iner.

Yalnız indirme hakkın olanı indir ve sitenin kurallarına uy.

## Düzenleyici

İndirme bitince **Düzenle**'ye bas ya da son 12 videondan birini seçmek için **Düzenlenecek videoyu seç**'e tıkla.

![Düzenleyici](media/editor.jpg)

- **Ortadan bir parça kes:** çizgiyi götür, **S** ile böl, parçayı seç, **Delete**'e bas. Gitti.
- **Başı ya da sonu kısalt:** parçanın kenarını sürükle. Sonucun ne kadar süreceğini pencere söyler.
- **Birçok parçaya böl** ve **Parçaları ayrı kaydet**: bir video girer, birkaç temiz klip çıkar.
- **R** ile **döndür**: her basışta 90° sağa; telefonun yan çektiği videolar için.
- **F** ile **kare al**: gördüğün kare PNG olarak kaydedilir. Bir ekran görüntüsü, ama üstünde oynat düğmesi olmadan.
- **Ctrl+Z** ile **geri al**, 100 adıma kadar.
- **Boşluk** oynatır ve durdurur, **← / →** saniyenin 1/30'u kadar ilerler, **Home / End** başa ve sona atlar, **+ / −** düğmeleri zaman çizgisini yakınlaştırır.
- **Asıl video olduğu gibi kalır.** Her kayıt yanına yeni bir dosya olarak gider.

## Tuşu değiştir

Ayarlar → Tuşlar. İndirme penceresinin tuşunu, yeni tuşa basarak seçersin.

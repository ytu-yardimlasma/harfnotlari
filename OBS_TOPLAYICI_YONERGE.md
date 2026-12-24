# OBS harf notu verisini gönderme

Bu yönerge bilgisayarda Chrome veya Edge kullanan öğrenciler içindir. Her akademik dönemi ayrı tarayıp ayrı dosya olarak gönderebilirsin.

## 1. OBS’de dönemi aç

1. OBS’ye kendi hesabınla gir.
2. Notlarının ve ders kartlarının göründüğü sayfayı aç.
3. Üstteki dönem seçicisinden göndereceğin dönemi seç. Örneğin `2024-2025 Güz`.
4. O döneme ait ders kartlarının ekranda yüklendiğinden emin ol.

## 2. Toplayıcı kodunu çalıştır

1. [Toplayıcı kodunu aç](https://raw.githubusercontent.com/ytu-yardimlasma/harfnotlari/main/obs-toplayici-v4.js).
2. Kod sayfasında `Ctrl+A` ve `Ctrl+C` tuşlarına bas.
3. OBS sekmesine dön ve `F12` tuşuna bas.
4. Açılan geliştirici araçlarında **Console** veya **Konsol** sekmesini seç.
5. Konsola tıkla. Tarayıcı yapıştırmayı engelleyip kendi uyarısını gösterirse, yalnızca yukarıdaki proje kodunu yapıştırdığından eminsen uyarıdaki yönergeye göre yapıştırmaya izin ver. Sonra `Ctrl+V` yapıp `Enter` tuşuna bas.
6. OBS sayfasının sağ altındaki **OBS veri toplayıcı** panelinde **Tüm görünen dersleri oku** düğmesine bas. Tarama bitene kadar OBS sekmesini kapatma veya başka döneme geçme.

## 3. Dosyayı hazırla ve gönder

1. Panelde bulunan ve okunamayan dersleri gösteren özeti kontrol et. Yeni kayıt varsa **Yerelde kaydet** düğmesine bas. Düğme kapalıysa kayıtlar bu tarayıcıda zaten vardır; dönem dosyasını yine indirebilirsin. Kaydetme yalnızca kendi tarayıcına yazar.
2. Paneldeki dönem listesinden az önce taradığın dönemi seç.
3. **Dönemi JSON indir** düğmesine bas. Bilgisayarına `.json` uzantılı bir dosya inecek.
4. [Veri gönderme formunu aç](https://docs.google.com/forms/d/e/1FAIpQLSc9A1CyLUpmNjrnHXjq3Bnd3pkZcACOiNEX_jnUEHk_E-_nQw/viewform), JSON dosyasını yükle ve formu gönder.
5. Başka dönem göndereceksen OBS’ye dön, o dönemi seç ve 2–4. adımları tekrar et. Her dönem için ayrı dosya ve ayrı form gönderimi yap.

## Bilmen gerekenler

- Toplayıcı OBS sayfasında görünen derslerin istatistik düğmelerini sırayla açıp harf dağılımlarını okur. İstatistik ekranı açılmayan veya harf dağılımı bulunmayan dersleri özet bölümünde bildirir.
- Kod veriyi kendiliğinden siteye veya başka bir sunucuya göndermez. Önce tarayıcıda önizlersin, yerelde kaydedersin, sonra dönem dosyasını form üzerinden gönderirsin.
- Bir dönemdeki tüm kayıtların `Dönemi JSON indir` dosyasında olduğuna bak. Önceki dönemler aynı tarayıcıda kayıtlı olsa da dosyada yalnızca seçtiğin dönem yer alır.
- Form gönderildikten sonra veri yönetici kontrol kuyruğuna gider. Siteye ancak yönetici onayından sonra eklenir.


# OBS harf notu verisini gönderme

Bu yönerge bilgisayarda Chrome veya Edge kullanan öğrenciler içindir. Her akademik dönemi ayrı tarayıp ayrı dosya olarak gönderebilirsin.

## 1. OBS’de dönemi aç

1. OBS’ye kendi hesabınla gir.
2. Notlarının ve ders kartlarının göründüğü sayfayı aç.
3. Üstteki dönem seçicisinden göndereceğin dönemi seç. Örneğin `2024-2025 Güz`.
4. O döneme ait ders kartlarının ekranda yüklendiğinden emin ol.

## 2. Toplayıcı kodunu çalıştır

1. [Toplayıcı kodunu aç](https://raw.githubusercontent.com/ytu-yardimlasma/harfnotlari/main/obs-toplayici-v6.js).
2. Kod sayfasında `Ctrl+A` ve `Ctrl+C` tuşlarına bas.
3. OBS sekmesine dön ve `F12` tuşuna bas.
4. Açılan geliştirici araçlarında **Console** veya **Konsol** sekmesini seç.
5. Konsola tıkla. Tarayıcı yapıştırmayı engelleyip kendi uyarısını gösterirse, yalnızca yukarıdaki proje kodunu yapıştırdığından eminsen uyarıdaki yönergeye göre yapıştırmaya izin ver. Sonra `Ctrl+V` yapıp `Enter` tuşuna bas.
6. OBS sayfasının sağ altındaki **OBS veri toplayıcı** panelinde **Bu dönemdeki dersleri oku** düğmesine bas. Tarama bitene kadar OBS sekmesini kapatma veya başka döneme geçme.

## 3. Dosyayı hazırla ve gönder

1. Panelde dönem toplamını, genel toplamı ve okunamayan dersleri gösteren özeti kontrol et. Yeni kayıt varsa **Bu dönemi kaydet** düğmesine bas. Düğme kapalıysa bu dönemin kayıtları bu tarayıcıda zaten vardır; dönem dosyasını yine indirebilirsin.
2. Paneldeki dönem listesinden az önce taradığın dönemi seç. Her dönem listede ayrı ve kayıt sayısıyla gösterilir.
3. **Dönem JSON indir** düğmesine bas. Bilgisayarına yalnızca seçtiğin dönemin `.json` dosyası inecek.
4. [Veri gönderme formunu aç](https://docs.google.com/forms/d/e/1FAIpQLSc9A1CyLUpmNjrnHXjq3Bnd3pkZcACOiNEX_jnUEHk_E-_nQw/viewform), JSON dosyasını yükle ve formu gönder.
5. Başka dönem göndereceksen OBS’ye dön, o dönemi seç ve 2–4. adımları tekrar et. Her dönem için ayrı dosya ve ayrı form gönderimi yap.

## Bilmen gerekenler

- Toplayıcı OBS sayfasında görünen derslerin istatistik düğmelerini sırayla açıp harf dağılımlarını okur. Yıl ve yarıyıl OBS’de ayrı seçim alanlarında olsa bile bunları birleştirir. Dönem okunamazsa kayıtların birbirine karışmaması için taramayı başlatmaz. İstatistik ekranı açılmayan veya harf dağılımı bulunmayan dersleri özet bölümünde bildirir.
- Kod veriyi kendiliğinden siteye veya başka bir sunucuya göndermez. Önce tarayıcıda önizlersin, yerelde kaydedersin, sonra dönem dosyasını form üzerinden gönderirsin.
- Kayıtlar tarayıcıda dönemlerine göre ayrı saklanır. Panelde hem seçili dönem toplamı hem tüm dönemlerin toplamı görünür. Önceki v4 sürümünde aynı tarayıcıda saklanan kayıtlar da korunur.
- Eski kayıtlarda yarıyıl bulunmuyorsa dönem listesinde `yarıyıl bilgisi eksik` etiketi görünür. Bu kayıtların Güz mü Bahar mı olduğu eldeki veriden anlaşılamadığı için yeni sürüm tahmin etmez.
- Form gönderildikten sonra veri yönetici kontrol kuyruğuna gider. Siteye ancak yönetici onayından sonra eklenir.


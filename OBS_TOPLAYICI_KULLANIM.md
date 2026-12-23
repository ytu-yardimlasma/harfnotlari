# OBS Harf Notu Toplayıcı

## Öğrenci için

1. OBS'ye normal şekilde gir ve bir dersin **istatistik / harf aralıkları** ekranını aç.
2. Tarayıcı geliştirici konsolunu aç (`F12` → **Console / Konsol**).
3. Paylaşılan `obs-toplayici-v3.js` dosyasının içeriğini konsola yapıştırıp çalıştır. Tarayıcı yapıştırmaya izin vermiyorsa ekrandaki uyarıyı okuyup yalnızca kodun kaynağına güvendiğinde devam et.
4. Sağ alttaki küçük **OBS toplayıcı** çubuğunda **Aç** düğmesine, ardından **Dersi oku** düğmesine bas. Önizlemedeki kod, ders adı, dönem ve program/kategori bilgilerini kontrol et; eksik veya yanlış olanları düzeltip **Kaydet** de. İşin bitince **Daralt** düğmesiyle paneli küçültebilirsin.
5. Diğer dersler için OBS'de istatistik ekranını açıp 4. adımı tekrarla.
6. Bütün dersleri ekleyince **JSON kopyala** düğmesine bas ve çıkan metni proje sahibine gönder. JSON dosyası indirmek de mümkün.

Kod OBS parolanı istemez. Final ve bütünleme dağılımlarını ayrı alanlarda saklar; HBN aralığı ayrıca gösteriliyorsa öğrenci sayısını satırın son sütunundan alır. Veriler OBS'ye veya web sitesine gönderilmez; yalnızca o tarayıcıda tutulur ve sen dışa aktardığında kopyalanır/indirilir. Göndermeden önce JSON içeriğini kontrol et. Tarayıcı verilerini temizlersen toplanmış yerel kayıtlar silinebilir; bu yüzden gönderinceye kadar sekmeyi/tarayıcı verisini temizleme.

## Proje sahibi için

Öğrenciden gelen JSON'u doğrudan yayımlama. Önce ders kodu, program, dönem ve harf sayımlarını kontrol et; ham metin `hamMetin` alanında tutulur. Bir kayıtta alanlar eksikse OBS ekranından doğrulat.

Bu araç statik GitHub Pages sitesine kendi başına yazamaz. Siteye aktarım, proje sahibi tarafından doğrulanmış verinin projeye eklenip yayımlanmasıyla yapılır.


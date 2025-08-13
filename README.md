# Search Console Karşılaştırma Asistanı

Bu Google Chrome eklentisi, Google Search Console'da karşılaştırma yaparken otomatik olarak yüzde değişimleri hesaplar ve gösterir.

## Özellikler

- ✅ Google Search Console'da otomatik yüzde hesaplama
- ✅ Gösterim ve tıklama verilerinde karşılaştırma
- ✅ Pozitif/negatif değişimler için renk kodlaması
- ✅ Gerçek zamanlı DOM izleme
- ✅ Responsive tasarım

## Kurulum

1. Bu klasörü bilgisayarınıza indirin
2. Google Chrome'da `chrome://extensions/` adresine gidin
3. Sağ üstteki "Geliştirici modu"nu açın
4. "Paketlenmemiş öğe yükle" butonuna tıklayın
5. Bu klasörü seçin

## Kullanım

1. Google Search Console'a gidin
2. Herhangi bir karşılaştırma verisi görüntüleyin
3. Eklenti otomatik olarak yüzde değişimleri hesaplayıp gösterecektir

## Nasıl Çalışır

Eklenti, Google Search Console sayfasında:
- Karşılaştırma verilerini otomatik olarak tespit eder
- Önceki ve mevcut değerleri bulur
- Yüzde değişimi hesaplar
- Sonucu görsel olarak gösterir

## Teknik Detaylar

- **Manifest Version**: 3
- **Content Script**: Sayfa yüklendiğinde otomatik çalışır
- **DOM Observer**: Sayfa değişikliklerini gerçek zamanlı izler
- **CSS**: Google'ın tasarım diline uygun stiller

## Desteklenen Sayfalar

- `*://search.google.com/search-console/*`
- Tüm Search Console alt sayfaları

## Lisans

Bu proje açık kaynak kodludur. 
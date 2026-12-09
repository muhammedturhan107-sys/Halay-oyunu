# Canlı Halay — Render sürümü

Bu depo, ZIP içindeki özgün oyun ekranını korur ve Render için kök dizinden çalışan güncel bir sunucu ekler.

## Render
- Runtime: Node.js
- Build command: `npm install`
- Start command: `npm start`
- Node.js 20 veya üzeri

## TikTok LIVE
Başla ekranında yayıncı kullanıcı adını gir. Bağlantı sunucu tarafında kurulur; tarayıcı olayları sunucuya Server-Sent Events üzerinden alır. Gerçek yayın bağlantısı TikTok'un resmi olmayan Webcast protokolünü kullanan `tiktok-live-connector` paketine bağlıdır. TikTok tarafındaki protokol değişiklikleri bağlantıyı etkileyebilir.

## Deneme
Kullanıcı adı alanına `test` yazıldığında örnek hediye, takip ve beğeni olayları üretilir.

## iPhone / iPad
Safari yatay ekran kilidini desteklemediğinde portre modunda arayüzü CSS ile yatay düzene döndürür. Cihazı fiziksel olarak döndürmek mümkün değilse ekran içeriği yine yatay görünür.

window.DATA = {
  colors: [
    { id: 'kod',   ad: 'Kod',     renk: 'Mavi',    hex: '#2f8fe0', ipucu: 'Yazılım, tasarım, teknik iş' },
    { id: 'mail',  ad: 'Mail',    renk: 'Turuncu', hex: '#ff8a1f', ipucu: 'Mail, mesaj, yazışma, evrak' },
    { id: 'spor',  ad: 'Spor',    renk: 'Yeşil',   hex: '#2fc46f', ipucu: 'Hareket, yürüyüş, antrenman' },
    { id: 'okuma', ad: 'Okuma',   renk: 'Mor',     hex: '#a86be0', ipucu: 'Kitap, ders, araştırma' },
    { id: 'yarat', ad: 'Yaratıcı', renk: 'Pembe',  hex: '#ff5c8a', ipucu: 'Yazı, çizim, müzik, fikir' }
  ],
  ranks: [
    { min: 0,   ad: 'Boş Arsa' },
    { min: 1,   ad: 'Temel Atıcı' },
    { min: 8,   ad: 'Kalfa' },
    { min: 25,  ad: 'Usta İnşaatçı' },
    { min: 60,  ad: 'Mimar' },
    { min: 120, ad: 'Gökdelen Ustası' },
    { min: 250, ad: 'Şehir Kurucu' }
  ],
  messages: {
    kod:   ['Bir tuğla daha mavi. Kod kuleye dönüştü.', 'Derleme başarılı: kule bir kat yükseldi.', 'Mavi tuğla sağlam, kule yükseliyor.'],
    mail:  ['Turuncu tuğla yerleşti. Gelen kutusu hafifledi.', 'Yazışmalar bitti, kule büyüdü.', 'Bir mail yığını daha tuğlaya döndü.'],
    spor:  ['Yeşil tuğla! Bedenin de kule gibi sağlam.', 'Ter döktün, tuğla kazandın.', 'Hareket etmek de inşaattır.'],
    okuma: ['Mor tuğla: bilgi kuleye eklendi.', 'Okuduğun her sayfa bir tuğla.', 'Zihin kulesi bir kat daha yüksek.'],
    yarat: ['Pembe tuğla: yaratıcılık yükseliyor.', 'Fikir somutlaştı, kule renklendi.', 'Küçük bir sanat eseri daha.']
  },
  tips: [
    'Küçük görevler de tuğladır. Yarım saatlik bir iş de kuleni büyütür.',
    'Gün sonunda kulene bak: hangi renk baskın? Yarın dengeyi sen kur.',
    'Kısa tuğla ince, uzun tuğla kalın olur. Süren kulede görünür.',
    'Takvim sekmesinde geçmiş günlerin minik kulelerini görebilirsin.',
    'Kulen yalnızca bu cihazda saklanır. Hesap yok, takip yok.'
  ],
  demo: [
    { t: 'Rapor taslağı', c: 'kod', s: 1500 },
    { t: 'Mailleri yanıtla', c: 'mail', s: 900 },
    { t: 'Sabah koşusu', c: 'spor', s: 1800 },
    { t: 'Kitap: 30 sayfa', c: 'okuma', s: 1200 },
    { t: 'Hata ayıklama', c: 'kod', s: 2700 },
    { t: 'Logo eskizi', c: 'yarat', s: 1000 },
    { t: 'Müşteri maili', c: 'mail', s: 600 },
    { t: 'Akşam yürüyüşü', c: 'spor', s: 1500 },
    { t: 'Yeni özellik', c: 'kod', s: 3000 }
  ],
  months: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
  weekdays: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'],
  siteUrl: 'https://tassamet47.github.io/gorev-kulesi/'
};

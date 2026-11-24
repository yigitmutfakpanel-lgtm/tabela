/** Her finansal terim için sade Türkçe açıklama (ⓘ düğmesi). */
export const HELP = {
  erkenKapama:
    'Borcu bugün tek seferde kapatmak için bankaya ödemeniz gereken tutar. Kalan taksitlerin toplamından azdır, çünkü gelecekteki faiz düşülür.',
  erkenKapamaYer:
    "Erken kapama tutarını bankanın mobil uygulamasında 'Erken kapama' veya 'Borç kapama tutarı' olarak görebilirsiniz.",
  kalanToplam: 'Hiç erken ödemeden, takvime göre ödemeye devam ederseniz toplam ödeyeceğiniz para.',
  nominalKazanc: 'Kalan toplam ile bugünkü kapama tutarı arasındaki fark. Paranın zamanla değer kaybettiğini hesaba katmaz.',
  gercekKazanc:
    'Parayı borca yatırmak yerine bankada faizde tutsaydınız ne olurdu, onu da hesaba katan kazanç. Artı ise erken kapatmak kârlı, eksi ise para kaybettirir.',
  gercekKazancToplam: 'Yalnız erken kapatması kârlı olan borçların gerçek kazançlarının toplamı.',
  efektifFaiz:
    'Bu borcun size aylık maliyeti. Taksitli borçlarda, taksitler ile erken kapama tutarından geriye doğru hesaplanır.',
  alternatifGetiri:
    'Paranızı borca yatırmak yerine bankada mevduatta tutsaydınız ayda net kazanacağınız oran. Borcun faizi bundan yüksekse kapatmak kârlıdır.',
  kmh: 'Kredili mevduat hesabı (ek hesap / esnek hesap): vadesiz hesabınızın eksiye düşebildiği kısım. Faizi yüksektir ve her ay işler.',
  kmhFaiz:
    'Ekstrenizde bu ay ek hesaba işletilen faiz (vergiler dahil). Bilmiyorsanız boş bırakın, ayarlardaki orandan hesaplanır.',
  kmhOran: 'Bankaların ek hesaba uygulayabileceği en yüksek aylık faiz (yasal tavan).',
  vergi: 'KKDF ve BSMV: faizin üstüne eklenen vergiler. Konut kredisinde uygulanmaz.',
  kartFaiz: 'Kredi kartında ödenmeyen bakiyeye işleyen aylık faiz.',
  asgari: 'Kredi kartında her ay ödemeniz gereken en düşük tutar. Yalnız bunu öderseniz kalan bakiyeye faiz işler.',
  enflasyon: 'Fiyatların bir yılda ne kadar arttığı. Gelecekteki taksitlerin bugünkü parayla değerini hesaplamakta kullanılır.',
  enflasyonDeger: 'Kalan ödemelerin, enflasyon düşüldüğünde bugünkü parayla değeri. Gelecekteki taksitler bugünkünden daha az "ağırdır".',
  ufuk: 'Ek hesabın kaç ay daha açık kalacağı varsayımı. Kazanç hesabı bu süreye göre yapılır.',
  erkenOdemeUcreti:
    'Konut kredisini erken kapatırken banka ücret alabilir: sabit faizde kalan vade 36 aydan uzunsa %2, değilse %1. Değişken faizde ücret yoktur.',
  sabitDegisken: 'Sabit faizde taksit hiç değişmez. Değişken faizde taksit faizlere göre değişebilir.',
  yapilandirma: 'Kart ya da kredi borcunun bankayla yeniden taksitlendirilmesi.',
  kalanTaksitToplami: 'Taksitler eşit değilse ya da sayısını bilmiyorsanız, bankanın gösterdiği kalan toplam borcu yazın.',
  borcsuzTarih: 'Bugünkü takvimle son taksitin ödeneceği tarih.',
  bugunKapat: 'Bütün borçları bugün kapatmak için gereken toplam para (erken kapama tutarları + ücretler + bakiyeler).',
  basabas: 'Borcun faizi mevduat getirisine çok yakın: kapatmak da, takvimde ödemek de aşağı yukarı aynı.',
  aylikYuk: 'Her ay ödenecek toplam tutar. Bir borç bittiğinde basamak aşağı iner.',
  odemeGunu: 'Taksitin hesaptan çekildiği ya da ödenmesi gereken ayın günü.',
} as const;

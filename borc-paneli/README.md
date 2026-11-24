# Borç Paneli

Borçları tek yerde izlemek için telefona kurulabilen web uygulaması. Krediler, ek hesap (KMH), kredi kartı, ev kredisi, yapılandırma, şahsi borçlar ve tek ödemeler girilir; uygulama aylık yükü, erken kapama kazancını, ödeme planını ve borçsuz kalınacak tarihi hesaplar.

- Giriş yok, sunucu yok, izleme yok. Bütün veriler yalnız telefonun tarayıcısında saklanır.
- İnternet olmadan da açılır (ana ekrana eklendikten sonra).
- Bilgi amaçlıdır, finansal danışmanlık değildir.

---

## 1. Ücretsiz yayınlama (bir kez yapılır)

Uygulama bu deponun `borc-paneli` klasöründedir. Aşağıdaki iki yoldan **birini** seçin.

### A) Vercel ile (önerilen)

1. https://vercel.com adresine gidin, **Sign Up** → **Continue with GitHub** ile ücretsiz hesap açın.
2. **Add New… → Project** düğmesine basın.
3. Listede `tabela` deposunu bulun, yanındaki **Import** düğmesine basın.
   (Depo görünmüyorsa "Adjust GitHub App Permissions" ile Vercel'e bu depoya erişim izni verin.)
4. **Root Directory** satırında **Edit**'e basın, `borc-paneli` klasörünü seçin, **Continue**.
5. **Framework Preset** kendiliğinden **Vite** olur. Başka bir şeye dokunmayın.
6. **Deploy**'a basın. 1–2 dakika sonra `https://….vercel.app` biçiminde bir adres verilir. Bu adres uygulamanızdır.

Depoya her yeni değişiklik gönderildiğinde Vercel siteyi kendiliğinden yeniler.

> Not: Vercel varsayılan olarak `main` dalını yayınlar. Uygulama şu an `claude/borc-paneli-debt-app-bn28z4` dalındaysa ya önce `main`'e birleştirin, ya da Vercel'de **Settings → Git → Production Branch** alanına bu dalın adını yazın.

### B) Netlify ile

1. https://app.netlify.com adresine gidin, GitHub ile ücretsiz hesap açın.
2. **Add new site → Import an existing project → GitHub**'ı seçin, `tabela` deposunu seçin.
3. Ayarlar:
   - **Branch to deploy:** uygulamanın olduğu dal (ör. `main`)
   - **Base directory:** `borc-paneli`
   - **Build command:** `npm run build`
   - **Publish directory:** `borc-paneli/dist`
4. **Deploy**'a basın. Birkaç dakika sonra `https://….netlify.app` adresi verilir.

İsterseniz **Site configuration → Change site name** ile adresi `babamin-borclari.netlify.app` gibi kolay bir adla değiştirebilirsiniz.

---

## 2. Telefona kurma (uygulama mağazası gerekmez)

### iPhone

1. Uygulamanın adresini **Safari** ile açın (Chrome ile değil).
2. Ekranın altındaki **Paylaş** düğmesine dokunun (kare ve yukarı ok).
3. Listeyi aşağı kaydırıp **Ana Ekrana Ekle**'ye dokunun.
4. Sağ üstte **Ekle**'ye dokunun.
5. Ana ekranda "Borç Paneli" simgesi çıkar. Bundan sonra hep bu simgeden açın.

### Android

1. Uygulamanın adresini **Chrome** ile açın.
2. Sağ üstteki **üç noktaya** dokunun.
3. **Ana ekrana ekle** ya da **Uygulamayı yükle**'yi seçin, sonra **Yükle**'ye dokunun.
   (Uygulamanın **Ayarlar** sekmesinde "Ana ekrana ekle" düğmesi de çıkabilir.)
4. Ana ekranda "Borç Paneli" simgesi çıkar.

### Önemli

- Veriler **yalnız o telefonda** durur. Başka telefonda açılan uygulama boş başlar.
- Telefon değişmeden ya da tarayıcı verisi silinmeden önce **Ayarlar → Yedek al (JSON)** ile yedek alın. Yeni telefonda **Yedeği geri yükle** ile geri getirin.
- iPhone'da uygulama uzun süre (birkaç hafta) hiç açılmazsa Safari verileri silebilir; arada bir yedek almak iyi olur.

---

## 3. Kullanım

1. **Borçlar → Borç ekle**: türü seçin, yalnız o türe ait alanlar çıkar. Erken kapama tutarını bankanın mobil uygulamasında "Erken kapama" ya da "Borç kapama tutarı" olarak bulabilirsiniz.
2. **Panel**: sonraki ödeme, bugün hepsini kapatma tutarı, kalan toplam, gerçek kazanç, borçsuz tarih, grafikler ve uyarılar.
3. **Ödeme planı**: ay ay ödenecek tutar; ödemenin azaldığı aylar yeşil işaretlidir.
4. **Elimde para var**: elinizdeki tutarı yazın; uygulama en pahalı borçtan başlayarak hangi borçların kapanacağını, aylık ne kadar rahatlayacağınızı gösterir.
5. **Ayarlar**: varsayılan oranlar, yedek alma/geri yükleme, CSV indirme, örnek veriler, tüm verileri silme.

Her finansal terimin yanındaki **ⓘ** işaretine dokunarak sade açıklamasını görebilirsiniz.

---

## Geliştirici notları

- React + TypeScript + Vite + Tailwind + Recharts.
- Bütün formüller `src/lib/finance.ts` içinde, saf fonksiyonlar. Testler: `src/lib/finance.test.ts`.

```bash
cd borc-paneli
npm install
npm test        # birim testleri (Vitest)
npm run dev     # geliştirme sunucusu
npm run build   # dist/ klasörüne yayın sürümü (sw.js dahil)
```

- `sw.template.js`: servis çalışanı şablonu. Derlemede `vite.config.ts` içindeki eklenti, bütün dosyaların listesini yazarak `dist/sw.js`'i üretir.
- Simgeler `public/icons/` altındadır (`icon.svg` kaynaktır).
- Veriler `localStorage` içinde `borc-paneli-v1` anahtarında tutulur.

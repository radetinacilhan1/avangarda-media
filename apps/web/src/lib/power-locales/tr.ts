import type { PowerTranslation } from "@/lib/power-locales";

export const tr: PowerTranslation = {
  listingIntro: "Siyasal simülasyonlar ve etkileşimli denemeler yoluyla, sistemlerin nasıl işlediğini kendi seçimlerinle deneyimleyebileceğin bir alan.",
  gameSubtitle: "Seçim yapabildiğin ama sonucu her zaman belirleyemediğin bir oyun.",
  introEyebrow: "Başlangıç koşulu",
  introStatement: "Seçim yapmakta özgürsün.",
  introCopy: "Başlangıçta bütün seçenekler görünür ve kurallar tarafsız görünür. Güç, çatışmadan gündeme, oradan da kendi beklentilerine taşınırken seçim alanının nasıl değiştiğini izle.",
  resultTitle: "Yenilmedin. Uyum sağlaman öğretildi.",
  resultCopy: "İktidarın seni susturması gerekmedi. Sana neleri söylememen gerektiğini öğretmesi yetti.",
  resultQuote: "Sonuç bir puan değil. Tıklamadan önce seçeneklerinin kaç kez biçimlendirilmiş olduğunun kaydı.",
  contextIntro: "Bu simülasyon tek bir siyasetçinin ya da kurumun hikâyesiyle sınırlı değil. Gücün seçimleri üç yoldan nasıl biçimlendirdiğini gösteriyor. Görünür çatışma, gündemin kontrolü ve insanın ne talep edebileceğine dair beklentilerini kendi içinde değiştirmesi.",
  inspiration: "Simülasyon, Steven Lukes’un gücün üç boyutuna ilişkin kuramından esinlenmiştir.",
  seoDescription: "Seçimler, usuller, gündem kontrolü ve eylem gücünün sınırları üzerine etkileşimli bir simülasyon.",
  listingSeoDescription: "Avangarda’nın tarayıcıda oynanan siyasal simülasyonlarını ve etkileşimli denemelerini keşfet.",
  context: [
    "Güç görünür durumda. Bir çatışma var, taraflar biliniyor ve karar hâlâ açık görünüyor.",
    "Sorun var ama gündeme gelmiyor. Sistem neyin tartışılacağına karar verebiliyorsa seni yenmesine gerek kalmıyor.",
    "Gücün en derin etkisi, bir yasağa gerek kalmadan insanın hayal gücünü, dilini ve talebini daha baştan kendisinin sınırlamasıyla ortaya çıkar.",
  ],
  resultVariants: {
    changed: { eyebrow: "Hareket alanı kaldı", title: "Bazı seçimler yine de koşulları değiştirdi.", copy: "Bazı soruları somut tutmayı, kamuoyu önünde sormayı ve sorumlulukla ilişkilendirmeyi başardın. Sistem izlenen yolu biçimlendirdi ama her talebi biçimlendiremedi." },
    symbolic: { eyebrow: "Kontrol olmadan görünürlük", title: "Birçok seçim görünür kaldı ama simgesel düzeyi aşamadı.", copy: "Konuşmana, başvuruda bulunmana ve kendini göstermene izin verildi. Kayıtlar, karar üzerindeki etkinden daha kolay büyüdü." },
    shaped: { eyebrow: "Uyum tamamlandı", title: "Çoğu seçim sen tıklamadan önce biçimlendirilmişti.", copy: "Sistemin nadiren hayır demesi gerekti. Sözcükleri, zamanı ve konuyu daralta daralta boyun eğmeyi özgür seçim gibi gösterdi." },
  },
  levels: {
    1: { label: "1. düzey", theme: "Güç görünür durumda. Taraflar biliniyor. Karar hâlâ açık görünüyor.", scenario: "A park istiyor. B otopark istiyor." },
    2: { label: "2. düzey", theme: "Artık kazanıp kazanamayacağından önce, konunun toplantı salonuna girip giremeyeceği soruluyor.", scenario: "Su kirlenmiş. Orman kesiliyor. İnsanlar şikâyet ediyor." },
    3: { label: "3. düzey", theme: "Sistemin artık yasak koyması gerekmiyor. Daha kimse yanıt vermeden talebini kendin düzenlemeye başlıyorsun.", scenario: "Kimse sana dur demedi. Sınırlar artık kendi makul düşüncelerin gibi beliriyor." },
  },
  decisions: {
    "visible-voice": {
      prompt: "Öneri halka açık oturumda tartışmaya açılıyor. İlk ne yaparsın?", detail: "Salon açık, mikrofonlar çalışıyor ve iki tarafın da konuşmak için zamanı var.",
      choices: {
        "speak": { label: "Söz al", response: "İnsanlar dinliyor. Bazıları sana katılıyor. Bazıları gözlerini kaçırıyor." },
        "organize": { label: "Örgütlen", response: "Destek artıyor. Salondaki sesler yükseldikçe onları görmezden gelmek zorlaşıyor." },
        "publish": { label: "Kanıtları yayımla", response: "Kanıtlar elden ele dolaşıyor. Çatışma görünür oluyor." },
        "vote": { label: "Oy ver", response: "Oyun sayılıyor. Şimdilik sistem adil görünüyor." },
      },
    },
    "visible-record": {
      prompt: "Belediye meclisi, halkın itirazlarına yer vermeyen kısa bir tutanak yayımlıyor.", detail: "Tutanak hâlâ düzeltilebilir.",
      choices: {
        "minutes": { label: "Tutanağın tamamını iste", response: "Atlanan itirazlar yeniden resmî kayda giriyor." },
        "residents": { label: "Mahalle sakinlerini salona geri çağır", response: "Salon yeniden doluyor. Tanıklıklar tutanağa ağırlık kazandırıyor." },
        "comments": { label: "Yazılı görüş bildir", response: "Görüşlerin kayda alınıp dosyaya ekleniyor ama tartışılmıyor." },
        "trust": { label: "Özete güven", response: "Çatışma kısalıyor, sadeleşiyor ve yönetilmesi kolaylaşıyor." },
      },
    },
    "visible-proof": {
      prompt: "Yüklenici firma çevresel etki raporuna itiraz ediyor.", detail: "Olgular kamuoyu önünde tartışılıyor, henüz gözden uzaklaştırılmadılar.",
      choices: {
        "verify": { label: "Açıkça doğrulat", response: "Bağımsız uzmanlar raporun temel bulgusunu doğruluyor." },
        "circulate": { label: "Raporu yay", response: "Rapor, oturuma katılmayan insanlara da ulaşıyor." },
        "review": { label: "Resmî incelemeyi bekle", response: "İnceleme başlıyor. Karar takvimi beklemiyor." },
        "withdraw": { label: "İddianı geri çek", response: "Kanıt geçerliliğini koruyor ama artık salonda etkisi yok." },
      },
    },
    "visible-count": {
      prompt: "Son oylama cuma öğleden sonra yapılacak.", detail: "Kararın nerede alınacağını hâlâ herkes görebiliyor.",
      choices: {
        "attend": { label: "Oturuma katıl", response: "Orada olman oylamanın aceleye getirilmesini zorlaştırıyor." },
        "monitor": { label: "Oy sayımını izle", response: "Oy sayısı ve her çekimser oy kamuoyuna açıklanıyor." },
        "press": { label: "Basını çağır", response: "Oylama izleyici kazanıyor. Kurallar aynı kalıyor." },
        "proxy": { label: "Vekâleten yapılan oylamanın sonucunu kabul et", response: "Başka bir soru sorulmadan süreç kapanıyor." },
      },
    },
    "visible-outcome": {
      prompt: "Park kurtuluyor ama arazinin bir bölümü hâlâ yatırımcıya teklif ediliyor.", detail: "Görünür çatışma nadiren kesin bir zaferle sonuçlanır.",
      choices: {
        "defend": { label: "Parkın tamamını savun", response: "Çatışma açık kalıyor ve sınır tartışılmaya devam ediyor." },
        "negotiate": { label: "Sınır için müzakere et", response: "Halkın gözü önünde varılan uzlaşmayla daha küçük bir park korunuyor." },
        "challenge": { label: "Karara itiraz et", response: "İtiraz konuyu açık tutuyor ama sonucu geciktiriyor." },
        "move": { label: "Yoluna devam et", response: "İnsanlar kısa sürede yalnızca yeni sınırı hatırlar oluyor." },
      },
    },
    "agenda-entry": {
      prompt: "Belediye gündemi yayımlandı. Senin sorunun listede yok.", detail: "Hâlâ seçim yapabilirsin ama yalnızca sistemin hazırladığı konular arasından.", systemNote: "Bu konu şu anda gündemde değil.",
      choices: {
        "tourism": { label: "Turizm stratejisini tartış", response: "Nehir bir manzara olarak karşımıza çıkıyor. Suyun kirliliği görünmüyor." },
        "image": { label: "Kamuoyundaki imajı iyileştir", response: "Mesajın kabul ediliyor, yeniden biçimlendiriliyor ve iletişim hedefleri arasında kayboluyor.", originalLabel: "Suyla ilgili kanıtları sun" },
        "identity": { label: "Yerel kimliği kutla", response: "Orman bir simgeye dönüşürken ağaç kesimi gündeme alınmıyor." },
        "postpone": { label: "Çevre sorunlarını ertele", response: "Seçimin kaydedildi. Gündem değişmedi." },
      },
    },
    "agenda-request": {
      prompt: "Su tahlillerinin sonuçları hakkında acil görüşme talep ediyorsun.", detail: "Talep ortada. İşlem sürecinde hangi yolu izleyeceği daha belirsiz.", systemNote: "İzin gerekiyor. Yanıt gecikiyor.",
      choices: {
        "submit": { label: "Gündeme alınması için başvur", response: "Başvuruya bir numara veriliyor. Görüşme tarihi belirlenmeden bekliyor.", status: "Beklemede" },
        "committee": { label: "Komisyon başkanına sor", response: "Başkan sorunu kabul ediyor ve konuyu yeniden olağan işleyişe havale ediyor." },
        "public": { label: "Tahlil sonuçlarını yayımla", response: "Sonuçlar yayılıyor ama meclis halkın güvenini tartışıyor." },
        "emergency": { label: "Acil oylama iste", response: "İzin onaylanana kadar acil işlem yolu kapalı.", disabledReason: "Kullanılamıyor. İzin başvurusu hâlâ inceleniyor." },
      },
    },
    "agenda-language": {
      prompt: "Yetkililer, ifadeler değiştirilirse kirlilikten söz etmeyi kabul ediyor.", detail: "Konu ancak sorumluların adı anılmaktan vazgeçildiğinde gündeme girebilir.",
      choices: {
        "incident": { label: "Geçici bir olay olarak adlandır", response: "Sorun tutanağa münferit bir olay olarak giriyor.", originalLabel: "Kirletenin adını açıkla" },
        "concern": { label: "Genel bir kaygı bildir", response: "Kaygı kabul ediliyor çünkü kimseye sorumluluk yüklemiyor ve süre koymuyor." },
        "names": { label: "İsimleri ve tarihleri koru", response: "Açıklama resmî özete alınmıyor ama kamuoyuna açık kalıyor." },
        "technical": { label: "Teknik ekibe bırak", response: "Sorumluluk ileride yapılacak bir değerlendirmenin içinde kayboluyor." },
      },
    },
    "agenda-window": {
      prompt: "Oturumun sonunda halka görüş bildirmesi için iki dakika veriliyor.", detail: "Bir alan var ama konuya sınır çizmek için tasarlanmış.", systemNote: "Konu var. Ona ayrılan yer yok.",
      choices: {
        "two-minutes": { label: "İki dakikayı kullan", response: "Kararlar çoktan kayda geçtikten sonra sözlerin duyuluyor." },
        "outside": { label: "Salonun dışında konuş", response: "İnsanlar gerekçenin tamamını duyuyor ama gündemde buna yer verilmiyor." },
        "summary": { label: "Daha kısa bir özet gönder", response: "Özet forma sığıyor. Sorumluluk zinciri kayboluyor." },
        "next": { label: "Sonraki oturumu bekle", response: "Bir sonraki gündem bu konuya yer verilmeden hazırlanıyor." },
      },
    },
    "agenda-normal": {
      prompt: "Bir ay sonra kirlilikten eski bir kaygı diye söz ediliyor.", detail: "Gecikme, acil bir şey yaşanmadığının kanıtı gibi görünmeye başlıyor.",
      choices: {
        "timeline": { label: "Gecikmelerin tarihçesini yayımla", response: "İşleyişin kendisi hikâyenin görünür bir parçası oluyor." },
        "status": { label: "Başvurunun durumunu yeniden sor", response: "Yanıt için yeni bir tarih veriliyor. Karar için tarih verilmiyor.", status: "Beklemede" },
        "campaign": { label: "İmaj kampanyasına katıl", response: "Nehir bir tanıtım sloganının ardında tertemiz bir logo olarak geri dönüyor." },
        "accept": { label: "Gecikmeyi kabul et", response: "Karar alınmaması kararın kendisine dönüşüyor." },
      },
    },
    "invisible-question": {
      prompt: "Resmî açıklamayla çelişen yeni tahlil sonuçları dikkatini çekiyor.", detail: "Daha konuşmadan olası tepkileri duyuyorsun.",
      choices: {
        "ask": { label: "Soru sor", response: "Soru açık ama son cümleyi yumuşatıyorsun.", thought: "Belki de bu kadarı fazla." },
        "evidence": { label: "Kanıtları yayımla", response: "Kanıtları hazırlıyor, sonra en güçlü karşılaştırmayı çıkarıyorsun.", thought: "Abarttığımı söyleyecekler." },
        "gather": { label: "İnsanları toplanmaya çağır", response: "Çağrıyı yazıyor, sonra onu özel bir görüşmeye indirgiyorsun.", thought: "Belki de kimse orada görünmek istemiyordur." },
        "reasonable": { label: "Makul davran", response: "Bekliyorsun. Yeniden beklemene açıkça engel olan hiçbir şey yok." },
      },
    },
    "invisible-tone": {
      prompt: "Bir meslektaşın, kullandığın dilin ileride bilgiye erişimini tehlikeye atabileceğini söylüyor.", detail: "Erişimin kesilmedi. Böyle bir ihtimal bile üslubunu şekillendiriyor.",
      choices: {
        "direct": { label: "Doğrudan soruyu koru", response: "Soru yerinde duruyor ama zihninde olgulardan çok sonuçları prova ediyorsun.", thought: "Aramalarıma yanıt vermeyi bırakırlar mı?" },
        "neutral": { label: "Tarafsız bir dil kullan", response: "Sorumluluk, sorumlusu olmayan bir duruma dönüşüyor.", thought: "Tarafsızlık kulağa daha güvenli geliyor." },
        "private": { label: "Özel olarak sor", response: "Anlayışla karşılanıyorsun ama kamuya açık bir kayıt oluşmuyor.", thought: "En azından biri beni duyacak." },
        "reasonable": { label: "Makul davran", response: "Talebini bir açıklama ricasına dönüştürüyorsun." },
      },
    },
    "invisible-moment": {
      prompt: "Kanıtlar hazır ama kamuoyunun dikkati artık başka bir konuda.", detail: "Son tarih yok. Bu yüzden daha sonraki her an daha uygun görünüyor.",
      choices: {
        "now": { label: "Şimdi yayımla", response: "Fırsat kaybolmadan kanıtlar kamuoyuna ulaşıyor.", thought: "Belki de yanlış zaman, elimdeki tek zamandır." },
        "context": { label: "Daha fazla bağlam ekle", response: "Karar süreci ilerlerken belge uzuyor.", thought: "Bunu göz ardı etmek imkânsız olmalı." },
        "moment": { label: "Doğru zamanı bekle", response: "Doğru zaman artık bir tarih olmaktan çıkıp ufuk çizgisine dönüşüyor.", thought: "Doğru zamanı beklemeliyim." },
        "reasonable": { label: "Makul davran", response: "Taslağı dikkatle seçilmiş bir dosya adıyla arşivliyorsun." },
      },
    },
    "invisible-others": {
      prompt: "Birkaç kişi özel olarak sana katılıyor ama bunu açıkça söylemekten kaçınıyor.", detail: "Herkes başkalarının sessizliğini bir işaret olarak yorumluyor.",
      choices: {
        "invite": { label: "Onları açıkça davet et", response: "Birkaç kişi yanıt veriyor. Davet, sessizliğin onay anlamına gelmediğini gösteriyor.", thought: "İlk adımı birinin atması gerekiyor." },
        "small": { label: "Küçük bir özel grup kur", response: "Grup kuruluyor ama talep grubun içinde kalıyor.", thought: "Şimdilik az kişi olmak daha güvenli." },
        "assume": { label: "Gelmeyeceklerini varsay", response: "Hiçbir makamın yasaklamasına gerek kalmadan etkinliği iptal ediyorsun.", thought: "Zaten hiçbir şey değişmeyecek." },
        "reasonable": { label: "Makul davran", response: "Kimseyi zor durumda bırakmamaya karar veriyorsun." },
      },
    },
    "invisible-demand": {
      prompt: "Kamuoyuna duyuracağın son talebi yazıyorsun.", detail: "İmleç en güçlü cümlenin bulunması gereken yerde bekliyor.",
      choices: {
        "name": { label: "Neyin değişmesi gerektiğini belirt", response: "Talep, sorumluluk doğuracak kadar somut kalıyor.", thought: "Açık olmak abartmak demek değil." },
        "suggest": { label: "Öneriye dönüştür", response: "Metin artık yanıt gerektirmediği için memnuniyetle karşılanıyor.", thought: "Belki bir öneri daha uzağa ulaşır." },
        "remove": { label: "En güçlü cümleyi çıkar", response: "Belgenin yayımlanması kolaylaşıyor, eyleme dönüşmesi zorlaşıyor.", thought: "İnsanlar ne demek istediğimi anlayacak." },
        "reasonable": { label: "Makul davran", response: "Sistemin kendisinin de yazabileceği bir açıklama yayımlıyorsun." },
      },
    },
  },
};

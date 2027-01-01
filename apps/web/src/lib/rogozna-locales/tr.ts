import type { RogoznaTranslation } from "../rogozna-interactive";

export const tr: RogoznaTranslation = {
  listingSeoDescription: "Avangarda’nın güç, kanıt, işleyiş ve gecikmenin bedeli üzerine interaktif çalışmaları.",
  seoDescription: "Kanıtlar, kurumlar, çevreye verilen zarar ve gecikmenin bedeli üzerine interaktif bir simülasyon.",
  introEyebrow: "Sahadaki durum",
  introStatement: "Dağ hâlâ aynı görünüyor.",
  introCopy: "Ama izler çoktan belirdi. Henüz neler olduğunu bilmiyorsun. Tek bildiğin, dağın değiştiği.",
  phases: {
    "1": {
      label: "1. aşama",
      theme: "Dağ hâlâ aynı görünüyor.",
      scenario: "Henüz neler olduğunu bilmiyorsun. Tek bildiğin, dağın değiştiği.",
      decisions: {
        "trace-entry": {
          prompt: "Aynı anda üç küçük değişiklik fark ediyorsun. Nereden başlayacaksın?",
          detail: "İzlerin hiçbiri tek başına sorunun adını koymaya yetmiyor.",
          choices: {
            "forest-marks": ["İşaretli ağaçları fotoğrafla", "İşaretler, görebildiğin açıklığın ötesine uzanan bir hat oluşturuyor."],
            "creek-first-sample": ["İlk su numunesini al", "Su bulanık. Numune alırsan elinde ilk izlenimden fazlası kalacak."],
            "village-first-talk": ["İlk kimin fark ettiğini sor", "İki kişi farklı gecelerde duydukları aynı gürültüyü anlatıyor."]
          }
        },
        "trace-road": {
          prompt: "Yeni lastik izleri eski bir patikayı kesiyor.",
          detail: "Yolun neden yapıldığı kamuoyuna açıklanmadan yol açılmış bile.",
          choices: {
            "road-machinery-photo": ["İş makinelerinin izlerini fotoğrafla", "Kare, çalışmanın boyutunu gösteriyor ama kimin izin verdiğini göstermiyor."],
            "road-route-note": ["Değişen güzergâhı haritaya işle", "Saha notu, yeni yolla işaretli ağaçlar arasındaki bağı ortaya koyuyor."],
            "road-worker-source": ["İsmini kaydetmeden biriyle konuş", "Bir işçi yolun sadece ilk aşama olduğunu doğruluyor."]
          }
        },
        "trace-water": {
          prompt: "Yağmurdan sonra derenin rengi değişiyor.",
          detail: "Gözle görülen değişimi hâlâ havaya bağlayıp geçiştirmek mümkün.",
          choices: {
            "creek-lab-sample": ["Numune alıp süreci belgele", "Numunenin el değiştirdiği her aşamayı kaydetmek zaman alıyor ama sonradan denetlenmesini sağlıyor."],
            "archive-water-record": ["Eski bir su kaydı bul", "Karşılaştırınca bulanıklığın geçmişte hep böyle tarif edilmediği anlaşılıyor."],
            "creek-publish-image": ["Görüntüyü hemen yayımla", "Görüntü hızla yayılıyor. Nedeni hâlâ doğrulanmadı."]
          }
        },
        "trace-first-publication": {
          prompt: "İnsanlar kamuoyuna açıklama yapıp yapmayacağını soruyor.",
          detail: "Hız ilgi çekebilir. Zayıf bir ilk anlatının yerleşmesine de yol açabilir.",
          choices: {
            "publish-first-claim": ["Doğrudan bir iddia yayımla", "Haberi ilk sen veriyorsun ama dosyanda hâlâ boşluklar var."],
            "wait-first-confirmation": ["Bir doğrulama daha bekle", "Kayıtlar güçlenirken sahadaki değişim sürüyor."],
            "publish-limited-note": ["Sınırlı bir saha notu yayımla", "Gördüklerini anlatıyor, henüz doğrulanmamış noktaları belirtiyorsun."]
          }
        }
      }
    },
    "2": {
      label: "2. aşama",
      theme: "İz artık sürelerin ve yetki alanlarının belirlediği bir sisteme giriyor.",
      scenario: "Kurumlar yanıt veriyor. Sahadaki değişim yanıtları beklemiyor.",
      decisions: {
        "procedure-request": {
          prompt: "Kurum, yeri ve kanıtları açıkça belirtmeni istiyor.",
          detail: "Talebin niteliği şimdiye kadar topladığın malzemeye bağlı.",
          choices: {
            "request-with-attachments": ["Ekleriyle birlikte ayrıntılı bir talep gönder", "Talep kabul edilip başka bir birime iletiliyor."],
            "request-generic": ["Genel bir talep gönder", "Yanıtta ilk başvurunda tam olarak ne istediğini açıklaman isteniyor."],
            "field-before-request": ["Önce sahaya dön", "Yeni açıklık sayesinde sonraki başvuruna kesin koordinat ekleyebileceksin."],
            "ask-village-location": ["Yöre halkından güzergâhı göstermesini iste", "Güzergâhın öyküsü netleşiyor ama bir kişi adının açıklanmamasını istiyor."]
          }
        },
        "procedure-annex": {
          prompt: "Bir belgede kamuoyuyla paylaşılmamış bir eke atıf var.",
          detail: "Eksik sayfa sıradan bir belge de olabilir, işe yarayacak ayrıntıyı da içerebilir.",
          choices: {
            "archive-find-annex": ["Eki arşivde ara", "Taranmış bir sayfa yolu daha geniş bir çalışma alanına bağlıyor."],
            "institution-request-annex": ["Eksik eki talep et", "Talebin kayda alındı. Erişim sağlanıp sağlanmayacağı değerlendirilecek."],
            "road-check-annex": ["Belgeyi sahadaki yolla karşılaştır", "Kâğıt üzerindeki ölçüler arazide görülen yarıkla örtüşüyor."]
          }
        },
        "procedure-response": {
          prompt: "İlk resmî yanıt, harekete geçmek için yeterli bulgu olmadığını söylüyor.",
          detail: "Ortada bir yanıt var. Bilgi verip vermediği ayrı bir konu.",
          choices: {
            "compare-response-sample": ["Yanıtı numunenle karşılaştır", "Tarihler, yanıtın değinmediği bir boşluğu ortaya çıkarıyor."],
            "clarify-response": ["Hangi kanıtın yeterli olacağını sor", "Yanıtta işlemler sıralanıyor ama neyin yeterli sayılacağı belirtilmiyor."],
            "appeal-response": ["Usule ilişkin yanıta itiraz et", "İtiraz dosyayı açık tutuyor. Zaman da geçiyor."],
            "publish-response": ["Yanıtı kayıtların yanında yayımla", "Sorunun cevapsız kalması belgelenmiş öykünün bir parçası oluyor."]
          }
        },
        "procedure-trust": {
          prompt: "Bir köylü, önceki kaynağa özen gösterilmişse yeni bilgiler vermeye hazır.",
          detail: "Köylülerin neyi kayda geçirmeye razı olduğu güvene bağlı.",
          choices: {
            "deep-testimony": ["Kimliği koruyarak ayrıntılı tanıklığı kaydet", "Anlatı gece yapılan işleri, suyu ve yeni yolu birbirine bağlıyor."],
            "guarded-testimony": ["Yalnızca doğrulanabilenleri kaydet", "Güven henüz kazanılmadığı için anlatı kısa kalıyor."],
            "protect-source-first": ["Kayda başlamadan önce koruma koşullarında anlaş", "Kaynak adını vermiyor ama doğrulayabileceğin bir zaman çizelgesi sunuyor."],
            "seek-second-record": ["Anlatıyı kamuya açık kayıtlardan doğrula", "Belge tarihi destekliyor ama bütün ayrıntıları doğrulamıyor."]
          }
        }
      }
    },
    "3": {
      label: "3. aşama",
      theme: "Değişiklikler artık gözle görülüyor. Onları sıradan gösteren açıklamalar da öyle.",
      scenario: "Sahadan söz ederken artık kalkınma, hazırlık ve geçici rahatsızlık deniyor.",
      decisions: {
        "normalization-development": {
          prompt: "Yolun yöre halkının yararına olduğu söyleniyor.",
          detail: "Aynı karede hem yararlı bir yol hem zarar veren çalışmalar olabilir.",
          choices: {
            "archive-development-claim": ["Kalkınma iddiasını incele", "Plan yararları sıralıyor ama çevresel maliyeti başka bir dosyaya bırakıyor."],
            "publish-official-frame": ["Resmî açıklamayı tekrarla", "Açıklama, yanıt bekleyen kanıtlardan daha hızlı yayılıyor."],
            "road-return-photo": ["Artık geçemeyenleri fotoğrafla", "Yol, altyapının ötesinde kimin geçebildiğini değiştiren bir sınır hâline geliyor."]
          }
        },
        "normalization-water": {
          prompt: "Yetkililer doğrulanmış kirlilik olmadığını söylüyor.",
          detail: "Kirliliğin doğrulanmamış olması, kirlilik olmadığının kanıtı gibi sunuluyor.",
          choices: {
            "creek-second-sample": ["İkinci numuneyi alıp belgele", "İki numune sıra dışı tek bir günün ötesinde, zaman içindeki değişimi gösteriyor."],
            "institution-wait-lab": ["Resmî laboratuvar yanıtını bekle", "Yanıt süresi uzatılıyor. Derenin böyle bir ek süresi yok."],
            "publish-denial-context": ["Yalanlamayı sınırlarını belgeleyerek yayımla", "Resmî ifade ile neyi kanıtlamadığı yan yana duruyor."]
          }
        },
        "normalization-source": {
          prompt: "Bir kaynak çalışma takvimini açıklayabilir ama tanınmaktan korkuyor.",
          detail: "En güçlü ayrıntı, tamamını yayımlayamayacağın ayrıntı olabilir.",
          choices: {
            "source-protected-context": ["Kaynağı koru ve ayrıntıyı doğrula", "Tanıklık olaya ışık tutuyor, kaynağın adı gizli kalıyor."],
            "source-limited-context": ["Kayıt dışı, sınırlı bir anlatıyı kabul et", "Güven az olduğu için ayrıntılar eksik kalıyor ama kontrol edecek yeni bir tarih öğreniyorsun."],
            "source-demand-name": ["Adıyla yayımlayabileceğin bir açıklama iste", "Kilit ayrıntı tekrarlanmadan konuşma sona eriyor."],
            "archive-verify-schedule": ["Takvimi kaynaktan bağımsız doğrula", "Bir ihale tarihi anlatının bir bölümünü destekliyor."]
          }
        },
        "normalization-publication": {
          prompt: "Olayların nasıl bağlantılı olduğu görülüyor ama temel bir bilgi hâlâ eksik.",
          detail: "Tüm kayıtların güvenilirliğini belirleyebilecek ilk karar bu.",
          choices: {
            "publish-pattern-now": ["İddianın tamamını şimdi yayımla", "Temel bağlantı sağlamlaşmadan haber dikkat çekiyor."],
            "publish-with-limits": ["Bağlantıları sınırlarını açıkça belirterek yayımla", "Kamuya açık kayıtta doğrulanmış olgularla açık sorular ayrılıyor."],
            "wait-central-proof": ["Temel bilginin doğrulanmasını bekle", "Dosya yavaş yavaş güçlenirken hasar durmadan artıyor."]
          }
        }
      }
    },
    "4": {
      label: "4. aşama",
      theme: "Arazinin değiştiğine dair ciddi bir kuşku kalmadı.",
      scenario: "Şimdi neyi hâlâ belgeleyebileceğine, koruyabileceğine ve kamuya açıklayabileceğine karar vermelisin.",
      decisions: {
        "consequence-return": {
          prompt: "Döndüğün manzara artık ilk saha notundaki gibi değil.",
          detail: "Bu dönüşle neyi kanıtlayabileceğini önceki seçimlerin belirliyor.",
          choices: {
            "forest-repeat-photo": ["İlk fotoğrafı aynı noktadan tekrar çek", "Aynı kare artık kaybolanı ölçüyor."],
            "creek-repeat-sample": ["Son su numunesini al", "Art arda alınan numuneler şüpheyi bir zaman çizelgesine dönüştürüyor."],
            "village-cost-testimony": ["Bedeli kimin ödediğini kaydet", "Son tanıklık teknik kayıtlarda yer almayanları belgeliyor."]
          }
        },
        "consequence-dossier": {
          prompt: "Kanıtlar okunabilir tek bir kayda dönüşmeli.",
          detail: "Dosya yığını tek başına kamuoyuna durumu anlatmaya yetmiyor.",
          choices: {
            "archive-crosscheck-dossier": ["Dosyanın tamamını çapraz kontrol et", "Dört tür kanıt artık aynı olay dizisini destekliyor."],
            "archive-build-chronology": ["Parçalardan bir kronoloji oluştur", "Kronoloji işe yarıyor ama önemli boşluklar hâlâ görülüyor."],
            "institution-final-response": ["Son kez somut bir yanıt iste", "Bir yanıt tarih ve sorumlu birimi bildiriyor. Ancak geç geliyor."],
            "village-review-record": ["Korunan kaynakların kayıtları gözden geçirmesini sağla", "İnceleme riskli bir ayrıntıyı kaldırıyor ve kalanını güçlendiriyor."]
          }
        },
        "consequence-publish": {
          prompt: "Dosya artık ekranından çıkabilecek kadar hazır.",
          detail: "Şimdi yayımlayacakların kamuoyunun hangi izleri sürebileceğini belirleyecek.",
          choices: {
            "publish-complete-dossier": ["Doğrulanmış dosyayı yayımla", "Kayıt araziyi, tanıklıkları, belgeleri ve resmî yanıtları birbirine bağlıyor."],
            "publish-protected-dossier": ["Kaynakları koruyup sınırları belirterek yayımla", "Habere dayanak olan kanıtlar korunuyor, bunları sağlayan insanlar açığa çıkmıyor."],
            "wait-final-authority": ["Bir resmî doğrulama daha bekle", "Doğrulama talebi yeni bir işlem döngüsüne dönüşüyor."]
          }
        },
        "consequence-record": {
          prompt: "Son kaydın neyi koruyacağını seç.",
          detail: "Hiçbir son dağı ilk ekrandaki hâline döndüremez.",
          choices: {
            "record-people-and-proof": ["İnsanları koru ve kanıtları sakla", "Kayıt herkesçe erişilebilir ve doğrulanabilir kalıyor, bedel ödeyenler de gözetiliyor."],
            "record-release-raw": ["Ham arşivi yayımla", "Her şeyi görünür kılmak hem yararlı malzemeyi hem de bağlam gerektiren ayrıntıları açığa çıkarıyor."],
            "record-preserve-only": ["Şimdilik yayımlamadan saha kayıtlarını sakla", "Kanıtlar korunuyor ama kamuoyunun sürebileceği izler eksik kalıyor."]
          }
        }
      }
    }
  },
  endings: {
    early: {
      eyebrow: "Çok erken yayımlandı",
      title: "İlk sendin. Bu, haklı olduğun anlamına gelmiyordu.",
      copy: "Kanıtlar yeterince çeşitlenip sağlamlaşmadan kamuoyuna bir iddia sunuldu. Haber ilgiyi korudu ama güvenilirliğinin bir kısmını yitirdi.",
      quote: "Hız, zararın bir parçası oldu."
    },
    procedure: {
      eyebrow: "Prosedürün sessizliği",
      title: "Sistem hayır demedi. Sadece dağın dayanabileceğinden uzun bekledi.",
      copy: "Talepler, süreler ve usule ilişkin yanıtlar birikti. Somut bilgi kıt kaldı.",
      quote: "Her yanıtın bir tarihi vardı. Sahada ise sonuçları vardı."
    },
    trace: {
      eyebrow: "Bir iz kaldı",
      title: "Dağın tamamını kurtaramadın. Fark edilmeden yok olmasına da izin vermedin.",
      copy: "Çeşitli kanıtlar, korunan kaynaklar ve özenli bir yayın sayesinde hâlâ doğrulanabilen bir kayıt kaldı.",
      quote: "En iyi sonda bile kayıp var."
    },
    late: {
      eyebrow: "Çok geç kanıtlandı",
      title: "Olanları kanıtladın. Önlemek için zamanında yetişemedin.",
      copy: "Dosya güçlenirken geçen zaman ve büyüyen hasar, arazinin tek başına kanıtlarla onarılabileceği eşiği aştı.",
      quote: "Kesinlik, manzara değiştikten sonra geldi."
    }
  },
  contextIntro: "Çevreye verilen zarar nadiren tek bir büyük olayla başlar. Daha sık küçük değişiklikler, gecikmeler, eksik yanıtlar ve kanıtların henüz yetmediği anlarla ortaya çıkar. Bu simülasyon ilk izle sorunun kamuoyunca kabulü arasında geçen zamanın bedelini gösteriyor.",
  contextCards: [
    {
      title: "İz",
      copy: "Bir sorun önce bir şüphe, mekânda bir değişiklik ya da henüz doğrulanmamış bir anlatı olarak belirir."
    },
    {
      title: "Prosedür",
      copy: "Kurumlar yanıt verirken gerçekte hiçbir ilerleme olmayabilir. İşlemler zaman alırken arazi değişir."
    },
    {
      title: "Sonuç",
      copy: "Kanıtlar yadsınamaz olduğunda ne yaşandığı kadar, nelerin hâlâ eski hâline getirilebileceği de önem kazanır."
    }
  ],
  inspiration: "Simülasyon, çevredeki değişiklikleri sahada belgeleme deneyimlerinden esinlenmiştir. Belirli bir olay, kişi ya da dava hakkında iddiada bulunmaz."
};

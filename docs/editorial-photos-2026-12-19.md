# Fotografije i galerije · 19. decembar 2026.

## Redosled objave

1. Pre izmene šeme sačuvati šifrovanu logičku kopiju članaka, galerija, komponenti fotografija, njihovih veza i zapisa o korišćenim medijima. Proveriti dešifrovanje i brojeve redova. Rezervna kopija i ključevi ostaju van Git-a. Binarne datoteke ostaju u Cloudinary biblioteci.
2. Prvo objaviti CMS. Strapi pri pokretanju dodaje četiri opciona polja. `article.editorialDate` je kalendarski datum, `gallery.shareImageRotation` je ceo broj, a u `shared.article-image-credit` su `rotation` (ceo broj) i `photoDate` (tekst YYYY-MM ili YYYY-MM-DD). Postojeći `year` ostaje ceo broj. Nema naknadnog popunjavanja postojećih zapisa.
3. Kada Render prijavi uspeh, proveriti javni odgovor sa novim poljima, prethodno objavljenu galeriju i verziju admina. Uporediti broj nacrta i objava, sadržaj, raspored komponenti, medije i relacije pre i posle objave. Iz poređenja izostaviti nove kolone, brojač čitanja i vreme izmene članka koje se menja pri čitanju.
4. Tek tada objaviti web aplikaciju jer njeni upiti traže nova polja. Proveriti Vercel projekat sa domenom avangarda.media, članak sa povezanim galerijama, galeriju i naslovnu stranu na telefonu i desktopu.

## Vraćanje prethodnog ponašanja

- Prekinuti dalje objave ako provera sadržaja pokaže neočekivanu promenu. Sačuvati trenutno stanje pre bilo kakvog oporavka.
- Za problem prikaza vratiti samo odgovarajuću izmenu web aplikacije novim Git commitom. Za hitno vraćanje celog prikaza može se koristiti poslednja ispravna Vercel verzija pre web izmena. Polazna verzija repozitorijuma je `6a1d74a`.
- CMS izmenu za obrade novih uploadova moguće je vratiti nezavisno od uredničkih komandi. Za povratak admina vratiti njegov commit uz očuvanje šeme. Po potrebi prvo vratiti web. Pri svakom vraćanju zadržati sva četiri polja i generisane tipove. Stari Strapi build bez definicija kolona mogao bi obrisati novounete vrednosti pri sinhronizaciji šeme.
- Za oporavak podataka dešifrovati potrebne delove arhive na izvornom Windows nalogu u izolovanom okruženju. Proveriti veze preko ID-jeva medija, redosled, prevode i kasnije uredničke izmene. Rekonstruisati i proveriti samo pogođene zapise na probnoj bazi. Za primenu na produkciji potreban je poseban dogovor o konkretnim zapisima. Ne resetovati bazu i ne raditi masovni uvoz niti zamenu Cloudinary fajlova.

## Uredničke provere

Koristiti lokalne testne zapise. Otvoriti istu sliku u dva reda, rotirati jedan, sačuvati i ponovo otvoriti. Proveriti prazan i popunjen potpis, drugog autora, precizan datum i zasebnu godinu. Paket autorstva preskače prazne izvore. Zamena same godine čuva preciznije datume. Posle Save i Publish uporediti oba zapisa i redosled svih fotografija. Urednički datum ne zakazuje objavljivanje.

CMS ima testove `verify-photo-orientation.cjs`, `verify:galleries` i `verify:gallery-stability`. Web ima testove `verify-editorial-photos.cjs`, `verify-editorial-dates.cjs`, `verify-related-galleries.cjs` i `verify-topic-autoplay.cjs` u direktorijumu `scripts`. Za proveru okvira fotografija u pregledaču pokrenuti test fotografija sa opcijom `--browser` uz lokalni Playwright.

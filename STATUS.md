# Avangarda | Evidencija rada u projektu

Ovaj list popunjava Codex u lokalnoj radnoj kopiji po završetku svake faze. Pri nastavku proveri trenutno stanje fajlova, postojeće izmene i rezultate. Ako je faza već urađena korektno, evidentiraj je i nastavi. Ne počinji projekat iznova.

| Faza | Stanje u repozitorijumu | Izmene i dokaz provere |
| --- | --- | --- |
| 0. Postojeće funkcije, verzije, grana i snimci pre rada | Provereno | Next 14.2.35, Strapi 4.26.1, Postgres. Snimci pre rada na 1440 i 390 px za naslovnu, članak i Kompas u .qa/komplet/before, rezultati u .qa/k-baseline.log. Prošlo 8 pogleda priloga, odvojeno od testova aplikacije. |
| 1. Kompatibilna polja, prevodi, editor i pristup podacima | Provereno na lokalnom Postgresu | Strapi admin build uspešan. Migracija 4.26.1 uključila nacrte i zadržala 1/1 stari signal kao objavljen s istom vrednošću. Rasporedi potvrđeni, svako novo polje je prikazano jednom. Dokazi .qa/k-migrate2.log i .qa/k-admin-build.log. |
| 2. HERO A, SADA A i video u oba bloka | Provereno | Dva puna kruga SADA pod mišem, 21.746 uzoraka i bez skoka ili praznog reda. Osam jezika × pet širina. Na 1440/390 oba plejera sa simuliranim YouTube odgovorima. Izolovani CMS testovi zamene i uklanjanja. Dokazi .qa/media-cycles2.log i .qa/k-media.log. |
| 3. Prva linija B i ostali odabrani delovi naslovne | Provereno lokalno | Prva linija, 37 lokacija, 24 satna AQI podatka, otvorene beleške, Signal, četiri pravca i podnožje. Bilten proveren simulacijom, prijemalac nije podešen. Dokaz .qa/k-flows-final.log. |
| 4. Pravni kompas B i regresioni testovi | Provereno lokalno | Datoteke law.json pre i posle su identične, uključuju broj, redosled linkova, fokus i kursor. Prošli IME, tip, oblast, okvir, povezano pravo, dug upit, povratak, nova stranica, greška i ponovni pokušaj. Ispravljen preliv strelice pri 200%. |
| 5. Reportaža A, ceo članak, autor, CTA i preporuka | Provereno | Regresija reader-reportage na stvarnoj komponenti na SR i EN sa 61 blokom i starim formatom, uključujući slike, citate, tabelu, video, audio, CTA, preporuke i oznake. Prošli CMS reader-fields i reader-views. |
| 6. Citat, inicijal, označavanje i prikazi AI | Provereno lokalno | Provereni citat, AI, inicijal i oznake u pregledu članka, u galeriji AI oznaka samo na drugoj od tri fotografije. Admin snimci 1440/390 u .qa/komplet/admin. Prvi unos uredničkog signala na praznoj bazi zahtevao dodatnu proveru relacije. |
| 7. Komentari A, odgovori, privatnost i moderacija | Provereno lokalno | Strapi + Postgres integracija u .qa/k-discussion.log. Provereni odgovori u niti, privatnost, prijave i moderacija. U izolovanom pregledaču potvrđeno čuvanje unosa posle greške i odgovor na odgovor. |
| 8. Brojevi, pregled u adminu i šest formata na sajtu | Provereno | Šest formata × devet kombinacija jezika, tema i širina. Tri trenutna podatka i kontrola sedam izbora u Strapi-ju sa automatskim prikazom. Dokazi .qa/k-metrics-ui3.log i .qa/komplet/metrics. |
| 9. Testovi, mobilni, jezici, snimci i predaja | Lokalni pregled | 288/288 prikaza, 36/36 frontend skripti, 6 CMS testnih i 12 dodatnih skripti, TypeScript i ESLint bez grešaka. Next 63/63 i admin build prošli. Dokazi .qa/k-matrix-final.log, .qa/k-direct.log, .qa/k-admin-build3.log i .qa/k-ui.log. Snimci i vodič u ../Avangarda-Komplet-Pregled. |

## Mesto za nastavak

- Radna grana codex/komplet-lokalno iz 2f29a40 u .codex-temp/naslovna-review. Bez slanja koda ili upisa na produkciju.
- Kompas na početku prikazuje 73 dokumenta, za Z, ZA, ZAK, ZAKO, ZAKON redom 72, 72, 68, 68, 68. Za „zakon o radu“ 2, za ЗАКОН 0, za zaštita 26 i za zastita 0. Prva strana ima 12 dokumenata. Sačuvati rezultate i fokus.
- Veličine pre i posle u .qa/k-baseline.log i .qa/k-bytes.log. Naslovna 174788 → 161379 B, članak 112136 → 100500 B, Kompas 112319 → 118317 B. Broj CMS zahteva za naslovnu u .qa/k-perf.log ostao je 18.
- Nacrti članaka i galerija po ID-u vraćaju 404. Urednička napomena ostaje privatna. Potvrđena ispravka prve relacije uredničkog signala. Dokaz .qa/k-reader-cms.log i .qa/k-admin-final.log.
- Lokalni pregled na portu 3092 koristi snimak javnih podataka na 1374. Telefoni i YouTube simulirani. Nisu provereni stvarni spoljni servisi i CDN. Proveriti grčki opis u coverMeta.caption_ar članka o nadzoru. Bez prave prijave na bilten do podešavanja NEWSLETTER_SUBSCRIBE_URL.
- Pregled je odobren 28. decembra 2026. Igla sada ima osovinu u centru kruga. Opisi šest kartica imaju izmeren kontrast 8,01 prema 1 u svim temama. Prošlo je pet širina u tri teme i pretraga bez Entera. Slede objava odobrenog koda i javna provera.

## Mapa priča, intervjui i kolumne · 29. decembar 2026.

- Završene su varijante Na terenu, Bioskop i Potpis na postojećim adresama. Sve tri koriste objavljene podatke. Nema uvoza sadržaja iz demonstracije.
- Strapi bira video za karticu iz izričitog polja ili lokalizovanog teksta. Urednici mogu menjati polje Lik na mapi u profilu autora. Čitalački izbor ostaje u pregledaču.
- Prošle su izgradnja CMS-a, provere tipova i stila koda, 38 veb provera i devet CMS provera. U Edge-u je provereno 73 rasporeda mape, 19 stanja pomeranja i zumiranja, 56 prikaza intervjua i 192 prikaza kolumni. Snimci i zapisnici su u lokalnom folderu .qa.
- Objavljeno 29. decembra 2026. Izdanje 9188017 je aktivno na Vercelu i Renderu. Na produkciji su prošle 24 adrese na po dve širine. Strapi za mapu vraća previewVideo i mapFigure, bez uredničkih napomena. Produkcijski YouTube plejer potvrdio je puštanje i pauzu. Snimci i izveštaj su u .qa/mik i u paketu Avangarda-20261229.

## Mapa priča preko celog prozora · 29. decembar 2026.

- Samo stranica mape popunjava prozor bez podnožja i skrolovanja dokumenta. Zaglavlje na računaru ima jedan red. Vreme, citat, jezik, tema i podrška otvaraju se preko oznake jezika. Zaglavlje na telefonu ostaje isto.
- Na mapi su proširena pretraga, poravnate komande i dorađeno kadriranje. Autori i filteri otvaraju zasebne dijaloge. Pregled priče sadrži fotografiju, datum, rubriku, potpis, povratak na priče mesta i vezu ka celom sadržaju. Mapa koristi iste izvore iz Strapi-ja.
- Lokalno je prošlo 38 provera veb aplikacije, provera tipova i ESLint. Test u Edge-u obuhvatio je osam jezika, 100 stanja mape, 19 provera pomeranja i zumiranja i 10 provera zaglavlja i podnožja. Snimci i izveštaji su lokalno u .qa, sa oznakom m2.

- Vercel je 29. decembra objavio izdanje 1d1edb8. Na avangarda.media je prošlo 100 provera stanja mape i 10 provera zaglavlja, podnožja i skrolovanja. Izbor autora, otvaranje priče, promena orijentacije i povratak na mapu prošli su na svih osam jezika. Jedanaest snimaka sa produkcije i izveštaj su u paketu Avangarda-Mapa-prica-1d1edb8.zip. Nema promene CMS-a.

## 30. decembar 2026. | Rubrike, signali i portfolio

- Analize, Front i Galerija koriste zajednički naslov usklađen sa Kolumnama i Intervjuima. Analize imaju urednički izbor, pretragu, filter tema i sve aktivne Brojeve. Signal u članku koristi isti pregled po temama, sa izvorima i rasklopivim napomenama.
- Front prikazuje priče s njihovim albumima i snimcima. Galerija ima samostalne trake po albumu i pregled kadrova sa zajedničkim izborom za fotografiju, opis, sličice i uvećanje. O nama povezuje redakciju, profile, portfolio i impresum.
- Strapi nudi pregled dopune prevoda jednog polja i redosleda perioda bez automatskog čuvanja. Koristi postojeće podatke i prava pristupa. Na javnim profilima iskustvo ide od tekućeg ka starijem, a vremenska linija od ranijeg ka kasnijem.
- Prošli su oba builda, TypeScript, ESLint, 39 veb skripti i 21 CMS skripta, uključujući 18 testova portfolija. Dodatno je prošlo 56 integracionih provera u izolovanom Strapi-ju. Na lokalnom produkcijskom buildu u Edge-u prošlo je 840 provera prikaza na osam jezika i u tri teme. Snimci i izveštaj su u .qa/r-final.

## 31. decembar 2026. | Ljudska prava, Provera činjenica i veze u galeriji

- Ljudska prava koriste novinski prelom sa fotografijama iz objavljenih priloga, šest situacija i pretraživim katalogom. Povratak iz pojedinačnog prava obnavlja upit, fokus i položaj reda.
- Provera činjenica povezuje metod, pet ocena, odobrene provere i postojeću privatnu prijavu. Forma čuva unos pri neuspehu i traži potvrdu prijema pre čišćenja. API i Strapi ostali su isti.
- U detalju albuma napomena i povezani tekstovi sada koriste širinu albuma i naslovnu fotografiju objavljenog članka sa njenom rotacijom.
- Prošli su build, TypeScript, ESLint, 39 veb provera i 288 kombinacija prikaza u Edge-u. Prijave su ispitane lokalno uz kontrolisane odgovore. Poređenja, putanje i rezultati su u .qa/ba-paket.

## 2. januar 2027. | Interaktivno i Otvoren list

- Pet omota vodi na iste adrese. Simulacije zauzimaju ceo prozor i čuvaju poteze na uređaju. Iz dnevnika se može ponoviti konkretna odluka i uporediti završene partije iste igre i istog početnog slučaja. Ime igrača se ne snima.
- Pojedinačni dokumenti i prava dobili su sadržaj sa skokovima i izdvojene izvore. Porodični zakon koristi postojeći mehanizam proverenih PDF-ova sa kontrolnom sumom. Katalozi, filteri i Strapi nisu menjani.
- Prošli su produkcijski build, TypeScript, ESLint i 41 veb provera. Test pravila pokriva 184 prolaska, 2.616 poteza i 552 grananja. U Edge-u su potvrđena sva 23 ishoda na širinama 390 i 1440 px. Svih 19 koraka pretrage i filtera daje iste rezultate kao pre izmena. Edge pri ponovnom učitavanju liste Kompasa čuva skrol, ali može izgubiti fokus reda. Lokalni izveštaj i demonstracija su u .qa/oo-package.

U ovu belešku nemoj unositi lozinke, sadržaj tajnih promenljivih, stvarne imejlove čitalaca ili privatne podatke.

# Članci, fotografije i Pravni kompas

## Urednički rad

U članku, u polje **Link na kraju članka (CTA)** unesu se tekst linka i URL. Može da se unese lokalna putanja (npr. `/sr/a/slug`) ili puna HTTP(S) adresa. Kod internih članaka prati se jezik čitaoca. Za nedostajući prevod teksta koristi se osnovni tekst. Na javnom članku link je odmah ispod poslednjeg pasusa, pre priloga. Ako nedostaje adresa, Strapi prikazuje napomenu, a na sajtu nema praznog dugmeta. Članak 47 nije menjan.

U **Članci** opcija **Pretraži postojeće fotografije** radi uz naslovnu, sliku u podacima o naslovnoj i redove za fotografije u tekstu i potpise. Vide se naziv fajla i da li se već koristi u članku. Interni naziv reda ne menja javni potpis, opis ni alternativni tekst. Izbor nove slike u podacima o naslovnoj usklađuje naslovnu ako urednik ima pravo da je menja. Promena slike u telu članka uklanja staru zamensku adresu samo iz tog reda. Postojeći članci se ne menjaju masovno.

Na **O nama** ukinute su male ponovljene oznake Princip, Sistem, Teren, Tišina, Kontra i Ljudi. Sačuvani su glavni naslovi, redosled i skokovi kroz stranicu.

## Pravni kompas

Zakoni imaju zlatnu oznaku, obrasci tirkiznu, međunarodni dokumenti ljubičastu. Tekst vrste ostaje vidljiv i kad se ne razlikuju boje. Iskorišćene su već postojeće kategorije Strapi-ja. Ovo je dopuna kataloga sa šest unosa, ne kompletan spisak međunarodnih dokumenata. Unosi imaju naslove i opise na osam jezika; PDF je original institucije. Postojeći zahtev za pristup informacijama ne unosi se ponovo.

| Zapis | Tip | Izdavač i PDF |
| --- | --- | --- |
| Evropska konvencija o ljudskim pravima | Međunarodni dokument | [Evropski sud za ljudska prava](https://www.echr.coe.int/documents/604084/839313/Convention_SRP.pdf/193521ba-6c28-0e04-211c-0ec52b488d12?version=1.1&t=1675077932530&download=true) |
| Konvencija o pravima deteta | Međunarodni dokument | [UNICEF Srbija](https://www.unicef.org/serbia/media/3186/file/Konvencija%20o%20pravima%20deteta.pdf) |
| Konvencija o pravima osoba sa invaliditetom | Međunarodni dokument | [Narodna skupština Republike Srbije](https://www.parlament.gov.rs/upload/archive/files/lat/pdf/zakoni/2009/980-09Lat.pdf) |
| Predstavka Evropskom sudu za ljudska prava | Obrazac | [Evropski sud za ljudska prava](https://www.echr.coe.int/documents/604084/839313/Application_Form_SRP.pdf/da273f2e-1995-fef2-38db-17edf4fe1fc5?version=1.1&t=1675077661441&download=true) |
| Punomoćje za zastupanje pred Evropskim sudom za ljudska prava | Obrazac | [Evropski sud za ljudska prava](https://www.echr.coe.int/documents/604084/839313/Authority_Form_SRP.pdf/d06b3bec-c3a3-e36b-faa4-8b42a561ac1e?version=1.1&t=1675078040057&download=true) |
| Zahtev za odobravanje besplatne pravne pomoći | Obrazac | [Opština Malo Crniće](https://www.malocrnice.ls.gov.rs/wp-content/uploads/2025/07/Obrazac-zahteva-BPP_Malo-Crnice.pdf) |

Za pregled već proverenog originala otvara se direktni zvanični PDF. Za preuzimanje sajt služi proverene bajtove kao prilog; ako server ne može da dohvati fajl, čitalac dobija isti dokument kod izdavača i može ga sačuvati iz PDF čitača. Naknadno priložen dokument u CMS-u ima prednost. Za interaktivne obrasce Suda čitaocu je dato uputstvo da sačuva fajl i otvori ga u Adobe Acrobat Readeru ako pregled u pregledaču ne radi.

## Primena na postojećem projektu

1. Primeni zakrpu na posebnoj grani izvedenoj iz **aktuelnog** glavnog koda. Proveri moguće ranije lokalne izmene; nemoj ih odbaciti. Uradi uobičajeni build za web i Strapi admin i proveri preview pre objave.
2. Iz korena repozitorijuma mogu se ponoviti ciljane provere:
   ```sh
   node apps/cms/scripts/verify-gallery-admin.cjs
   node apps/cms/scripts/verify-compass-import.cjs
   node apps/web/scripts/verify-legal-documents.cjs
   node apps/web/tests/legal-catalogue.cjs
   node apps/web/tests/legal-catalogue-client.cjs
   node apps/cms/scripts/import-compass-documents.cjs --verify-files
   ```
3. Na svom računaru, iz korena repozitorijuma, prvo izvrši pregled produkcionih izmena:
   ```sh
   node apps/cms/scripts/import-compass-documents.cjs --dry-run --login
   ```
   Prijava se unosi samo u lični terminal. Lozinka se ne prikazuje; ovaj alat ne zapisuje nalog ni token. Ako je za ovaj proces već podešen `AVANGARDA_CMS_ADMIN_TOKEN`, izostavi `--login`.
4. Kad plan prikazuje samo očekivane sluge kao `create` ili `skip`, pokreni:
   ```sh
   node apps/cms/scripts/import-compass-documents.cjs --create-drafts --login
   ```
   Ovo kreira samo nacrte. Ne menja niti objavljuje stare unose. Isti potvrđeni zapis se preskače; sumnjivo poklapanje ili promenjen PDF zaustavljaju uvoz. Ako HTTP zahtev prekine vezu, ponovi dry-run pre sledećeg pokušaja. Nacrti se pregledaju u **Content Manager → Pravni kompas**, pa se za svaki željeni unos izabere **Publish**.
5. Po objavi proveri članak sa popunjenim CTA, sačuvaj i ponovo otvori probni članak sa zamenjenim slikama, potom otvori novi resurs i klikni **Preuzmi PDF**. Proveri telefon i desktop. Promene ovog paketa ne traže nov plan hostinga ni migraciju baze.

## Šta je provereno

Probni Strapi: stvaran Save i ponovno otvaranje članka sa različitim slikama za naslovnu i telo; prvi uvoz šest nacrta, svih osam lokalizacija i ponovljen uvoz bez novih unosa. Probni sajt: CTA za osam jezika (uključujući RTL), stanje bez adrese, kartice i oznake u tri teme, mobilni prikaz i svih šest preuzimanja do PDF-a izdavača, sa proverom dužine i SHA-256. Build za web i Strapi admin i ciljane provere su prošli.

# WristQuay 4.0 · Garmin ciparnīcu redaktors operētājsistēmai Windows

[**Lejupielādēt Windows x64 versiju ↓**](https://github.com/gruvX/garmin-control-center/releases/download/v4.0.0/WristQuay-4.0.0-win-x64.zip) · [Laidiena piezīmes un SHA-256](https://github.com/gruvX/garmin-control-center/releases/tag/v4.0.0) · [English](README.md) · [Русский](README.ru.md)

**WristQuay 4.0** piedāvā deviņas rediģējamas ciparnīcas. Sadaļā **Ciparnīcas** izvēlies stilu un atver priekšskatījumu, lai salīdzinātu aktīvo ekrānu ar Always On. PNG pogas saglabā apaļus 466 × 466 attēlus mapē `%LOCALAPPDATA%\GarminControlCenter\Studio\Previews`. Laiks ir no datora, aktivitāšu dati ir piemēri. Priekšskatījums neko neinstalē pulkstenī.

**Ctrl + K** meklē iestatījumus, sadaļas un ciparnīcas. Atzīmē iestatījumu ar zvaigznīti, lai to redzētu pārskatā. **Ctrl + Z** atsauc izmaiņas, **Ctrl + Y** tās atjauno. Pirms ielādes salīdzini kopijas ar pašreizējiem datiem. Sadaļā **Izskats** pieejamas četras tēmas, animācijas un kompaktais skats. Izvēle tiek saglabāta datorā.

Windows lietotne Garmin pulksteņa iestatījumu apskatei, dublēšanai un rediģēšanai, izmantojot USB. Garmin konts nav nepieciešams. Neatkarīgs projekts, ko Garmin neizstrādā un neatbalsta.


![Iestatījumu redaktors ar parauga datiem](docs/latvian.png)

> [!IMPORTANT]
> Katalogā ir 70 apaļo ekrānu profili. USB funkcijas ir atkarīgas no modeļa un programmaparatūras. Ierakstīšana ir eksperimentāla. Pirms izmaiņām izveido kopiju. Tieša instalēšana no studijas pieejama tikai fēnix 9 Pro inReach 51 mm.

## Izmēģini bez pulksteņa

Pēc instalēšanas lietotnes mapē atver PowerShell un palaid `.\wristquay.exe --demo`. Demonstrācijas režīmā tiek izmantoti parauga dati. Izmaiņas pulkstenī ierakstīt nevar.

**WristQuay 4.0** ir viena Rust programma. USB, FIT, dublējumi un papildu rīki darbojas bez .NET. Saskarni attēlo Microsoft Edge WebView2. Aizver iepriekšējo versiju un izpako jauno atsevišķā mapē. Esošie šifrētie dublējumi ir pieejami ar to pašu Windows kontu. Lasīšana, dublēšana un izmaiņu priekšskatījums ir pārbaudīti arī ar fēnix 9 Pro inReach 51 mm (8.26). Ja nav pieejams pašreizējais uzlādes līmenis, programma parāda pēdējo žurnāla mērījumu ar UTC laiku.

## Ciparnīcu studija

Izvēlies **Tukšs**, lai sāktu no nulles, vai **Ion**, lai izpētītu gatavu piemēru. Pievieno laiku, datumu, pulsa grafiku, progresa gredzenus, tekstu, ikonas un paneļus. Maini izmēru, velkot rāmja stūrus. Iespējams līdz 32 slāņiem, tajā skaitā 12 dinamiskiem un 6 skaitļu slāņiem. Importē vienu fontu projektam (TTF, OTF, WOFF vai WOFF2 līdz 3 MB) un ikonas (SVG, PNG, JPG vai WebP līdz 8 MB). Projektā saglabājas fonta un ikonu dati. Lieto tikai saturu, kuru drīksti izplatīt. Jauno ciparnīcu darbība pulkstenī nav pārbaudīta.

[Pamācība angliski](docs/garmin-watch-face-editor.md) · [Pamācība krieviski](docs/garmin-watch-face-editor.ru.md)

Atver **Veidnes**. Izvēlies vienu no sešām veidnēm — Alpine, Aurora, Circuit, Meridian, Vector vai Duplex. Kreisajā pusē var atvērt iepriekš saglabātu projektu. Pievieno JPG, PNG vai WebP attēlu līdz 25 MB un velc to uz ciparnīcas. Tuvini ar peles ritenīti. Pagriez attēlu, maini tā gaišumu vai izvēlies melnbalto režīmu.

Izvēlies laika, datuma, teksta vai datu slāni. Maini tā pozīciju ar peli, koordinātēm vai bultiņām. Ctrl+Z atsauc izmaiņas. Ctrl+Y tās atjauno. Priekšskatījumā redzams vietējais laiks un parauga dati. Always On režīmā fotoattēls un uzraksts ir paslēpti.

Saglabājot projektu, arī demonstrācijas režīmā, lietotne atjauno Monkey C pirmkodu mapē %LOCALAPPDATA%\GarminControlCenter\Studio\Projects. Pirms manuālas rediģēšanas nokopē mapi **Generated**. Projekts satur samazinātu visa fotoattēla kopiju, arī daļas ārpus kadra. Būvējumā ir ciparnīcas fons. Glabā šos failus privāti.

Izvēlies **Analogs** vai **Hibrīds**, vai sāc ar tukšu ciparnīcu. Pievieno skalu un trīs rādītājus. Importē PNG vai SVG ar galu uz augšu. Ar slīdni pārbaudi laiku, paātrini priekšskatījumu 60× vai 720× un ar **Tagad** atgriezies pie vietējā laika. Always On režīmā paliek stundu un minūšu rādītāji. Ar `wristquay.exe --studio` redaktors atveras bez USB pārbaudes.

Lai izveidotu `.prg`, vajadzīga Java un [Garmin Connect IQ SDK](https://developer.garmin.com/connect-iq/sdk/) ar pulksteņa profilu. Ja vajadzīgs, norādi `java.exe` un `bin/monkeybrains.jar`. Pieejami 70 apaļo AMOLED un MIP ekrānu profili no 218 līdz 466 pikseļiem. Meklē modeli vai izmēru. Būvēšanai nepieciešams instalēts profils, rādītājiem vajag vismaz Connect IQ 4.2.1. Pārbaudi ciparnīcu savā ierīcē. No studijas failu var nosūtīt tikai uz fēnix 9 Pro inReach 51 mm pēc apstiprinājuma.

Atsevišķu lokālu parakstīšanas atslēgu aizsargā Windows DPAPI. Kompilēšanas laikā lietotne izveido pagaidu failu ar nešifrētu atslēgu. Nepublicē Studio mapi.

## Pirmā palaišana

1. Ja nepieciešams, instalē [Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/). Lejupielādē visu ZIP arhīvu, pārbaudi tā SHA-256 kontrolsummu un izpako visus failus. Lietotne nav digitāli parakstīta.
2. Sagaidi Garmin Express atjauninājumu beigas un aizver to. Pievieno vienu pulksteni ar USB datu kabeli. Izvēlies MTP vai noņemamā diska režīmu.
3. Palaid `wristquay.exe`. Sākumā programma izmanto Windows displeja valodu. Valodu izvēlnē kreisajā pusē vari izvēlēties latviešu, angļu vai krievu valodu. Citām Windows valodām noklusējums ir angļu.
4. Izvēlies **Atjaunot** un **Veidot kopiju**. Šifrētās kopijas un melnraksti glabājas atsevišķi katram pulkstenim pašreizējā Windows lietotāja profilā.
5. Sadaļā **Iestatījumi** izmēģini vienu viegli atceļamu izmaiņu. Izvēlies **Pārskatīt izmaiņas**, lai pārbaudītu melnrakstu atmiņā. **Sūtīt uz pulksteni** pieprasa apstiprinājumu.
6. Sagaidi pārsūtīšanas beigas. Atvieno pulksteni, sagaidi ciparnīcu un pievieno pulksteni vēlreiz. Izvēlies **Atjaunot**. Rezultātu pārbaudi arī pulkstenī.

## Saderība

Atpazītiem modeļiem pieejami līdz 26 rediģējamiem FIT laukiem. Tie ietver mērvienības, laika formātu, miega grafiku, apgaismojumu, skārienvadību, aktivitāšu un sinhronizācijas iestatījumus. Pulkstenim jānodrošina atbilstošie lauki un FIT iestatījumu imports. fēnix 9 Pro inReach 51 mm atsevišķi var mainīt arī dziļuma mērvienības. Mērvienību komplekti dziļumu nemaina.

Rakstīšana ir eksperimentāla. Citu modeļu atpazīšana pārbaudīta ar mākslīgi izveidotiem failiem. Papildu profilu rakstīšana pēc noklusējuma ir izslēgta. Ja pieejams enerģijas taupīšanas slēdzis, tā kalibrēšanai nepieciešams cikls izslēgts → ieslēgts → izslēgts ar nolasīšanu pēc katras izmaiņas. Neveic izmaiņas aktivitātes laikā.

[Detalizēta saderības tabula](README.md#compatibility) · [Ziņot par problēmu](https://github.com/gruvX/garmin-control-center/issues). Neievieto publiski pulksteņa failus, sērijas numurus, žurnālus vai privātas rezerves kopijas.

# WristQuay

Windows lietotne Garmin pulksteņa iestatījumu apskatei, dublēšanai un rediģēšanai, izmantojot USB. Garmin konts nav nepieciešams. Neatkarīgs projekts, ko Garmin neizstrādā un neatbalsta.

[Lejupielādēt Windows x64 versiju](https://github.com/gruvX/garmin-control-center/releases/latest) · [English](README.md) · [Русский](README.ru.md)

![Iestatījumu redaktors ar parauga datiem](docs/latvian.png)

## Izmēģini bez pulksteņa

Pēc instalēšanas lietotnes mapē atver PowerShell un palaid `.\wristquay.exe --demo`. Demonstrācijas režīmā tiek izmantoti parauga dati. Izmaiņas pulkstenī ierakstīt nevar.

Galvenais logs un FIT izmaiņu pārbaude ir izstrādāti Rust valodā. Saskarnei nepieciešama [Microsoft Edge WebView2 vide](https://developer.microsoft.com/en-us/microsoft-edge/webview2/). USB savienojumam, kopiju aizsardzībai un papildu rīkiem tiek izmantots .NET 10 modulis. Atstāj mapi `adapter` blakus programmai. Versija 2.0 ir pārbaudīta ar simulētām ierīcēm.

## Pirmā palaišana

1. Instalē [Microsoft .NET 10 Desktop Runtime x64](https://dotnet.microsoft.com/en-us/download/dotnet/10.0). Lejupielādē visu ZIP arhīvu, pārbaudi tā SHA-256 kontrolsummu un izpako visus failus. Lietotne nav digitāli parakstīta.
2. Sagaidi Garmin Express atjauninājumu beigas un aizver to. Pievieno vienu pulksteni ar USB datu kabeli. Izvēlies MTP vai noņemamā diska režīmu.
3. Palaid `wristquay.exe`. Sākumā programma izmanto Windows displeja valodu. Valodu izvēlnē kreisajā pusē vari izvēlēties latviešu, angļu vai krievu valodu. Citām Windows valodām noklusējums ir angļu.
4. Izvēlies **Atjaunot** un **Veidot kopiju**. Šifrētās kopijas un melnraksti glabājas atsevišķi katram pulkstenim pašreizējā Windows lietotāja profilā.
5. Sadaļā **Iestatījumi** izmēģini vienu viegli atceļamu izmaiņu. Izvēlies **Pārbaudīt izmaiņas**, lai pārbaudītu melnrakstu atmiņā. **Sūtīt uz pulksteni** pieprasa apstiprinājumu.
6. Sagaidi pārsūtīšanas beigas. Atvieno pulksteni, sagaidi ciparnīcu un pievieno pulksteni vēlreiz. Izvēlies **Atjaunot**. Rezultātu pārbaudi arī pulkstenī.

## Saderība

Atpazītiem modeļiem pieejami līdz 26 rediģējamiem FIT laukiem. Tie ietver mērvienības, laika formātu, miega grafiku, apgaismojumu, skārienvadību, aktivitāšu un sinhronizācijas iestatījumus. Pulkstenim jānodrošina atbilstošie lauki un FIT iestatījumu imports. fēnix 9 Pro inReach 51 mm atsevišķi var mainīt arī dziļuma mērvienības. Mērvienību komplekti dziļumu nemaina.

Rakstīšana ir eksperimentāla. Citu modeļu atpazīšana pārbaudīta ar mākslīgi izveidotiem failiem. Papildu profilu rakstīšana pēc noklusējuma ir izslēgta. Ja pieejams enerģijas taupīšanas slēdzis, tā kalibrēšanai nepieciešams cikls izslēgts → ieslēgts → izslēgts ar nolasīšanu pēc katras izmaiņas. Neveic izmaiņas aktivitātes laikā.

[Detalizēta saderības tabula](README.md#compatibility) · [Ziņot par problēmu](https://github.com/gruvX/garmin-control-center/issues). Neievieto publiski pulksteņa failus, sērijas numurus, žurnālus vai privātas rezerves kopijas.

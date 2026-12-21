# Leima – tavat ja rutiinit

Tapojen ja rutiinien seurantasovellus, suunniteltu taittuvan iPhonen sisänäytölle.
Toimii verkkosovelluksena (PWA), jonka voi lisätä Koti-valikkoon koko näytön sovellukseksi.

## Ominaisuudet

- **Tavat**: leimaa tehty tapa yhdellä napautuksella. Toistuville tavoille (esim. 8 lasia vettä) oma laskuri.
- **Rutiinit**: aamun, päivän tai illan vaiheet järjestyksessä, ruksi vaihe kerrallaan.
- **Aikataulu**: jokaiselle tavalle ja rutiinille omat viikonpäivät.
- **Tilastot**: nykyinen putki, paras putki, onnistuminen 30 päivän ajalta ja 20 viikon leimakalenteri.
- **Viikkokatsaus**: kaikki tavat ja rutiinit viikon ruudukossa.
- **Menneet päivät**: unohtuneen merkinnän voi lisätä jälkikäteen viikkonauhasta.
- **Varmuuskopio**: vienti ja tuonti JSON-tiedostona. Tiedot pysyvät vain laitteella (localStorage).

## Näytöt

- **Sisänäyttö (≥ 720 px)**: kaksi palstaa kuin aukeama. Vasemmalla päivän tavat ja rutiinit,
  oikealla valitun kohteen tiedot tai viikkokatsaus. Vaakatasossa rutiinit kahdessa sarakkeessa.
- **Kansinäyttö (< 720 px)**: yksi palsta, tiedot liukuvat esiin oikealta.

## Käyttöönotto

Sovellus on pelkkiä staattisia tiedostoja, ei käännösvaihetta. Julkaisu GitHub Pagesiin:
Settings → Pages → Deploy from a branch → `main` / root. Avaa osoite iPhonen Safarissa ja valitse
Jaa → Lisää Koti-valikkoon.

## Tiedostot

| Tiedosto | Sisältö |
| --- | --- |
| `index.html` | Sivun runko |
| `styles.css` | Ulkoasu ja asettelut eri näytöille |
| `app.js` | Tila, laskenta ja käyttöliittymä |
| `sw.js` | Välimuisti, jotta sovellus aukeaa ilman verkkoa |
| `manifest.webmanifest`, `icons/` | Koti-valikon sovellus ja kuvakkeet |

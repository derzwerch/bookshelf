![Mein Bücherregal: eine Burg vor Bergen und Vollmond, darüber fliegt ein Drache](bild-titel.png)

# Mein Bücherregal

Ein Lese-Tracker mit sechs Designs: Fantasy mit Burg und Drache, Grusel mit Friedhof und Rabe, ein Feenwald, eine Palastapotheke, dazu schlicht in Beere oder Blau. Er zeigt, was du gelesen hast, wo du gerade stehst und welches Buch als Nächstes wartet.

Die App läuft im Browser und lässt sich auf den Home-Bildschirm legen. Sie braucht kein Konto, und deine Bücherliste bleibt auf deinem Gerät.

| Regal | Übersicht | Orakel | Jahreschronik |
|:---:|:---:|:---:|:---:|
| <img src="bild-regal.png" width="200" alt="Regal mit Lederbänden, darunter die Bücher, die gerade gelesen werden"> | <img src="bild-uebersicht.png" width="200" alt="Übersicht mit Rang, Reihen und Genres"> | <img src="bild-orakel.png" width="200" alt="Kristallkugel, die ein Buch von der Wunschliste auswählt"> | <img src="bild-chronik.png" width="200" alt="Jahreschronik mit Regal, Zahlen und Lieblingsbuch"> |

*Alle Bücher und Personen auf den Bildern sind erfunden.*

## Sechs Designs

![Dasselbe Regal in den Designs Fantasy, Grusel, Feenwald, Palastapotheke, Beere und Blau](bild-designs.png)

Umschalten kannst du jederzeit in der Übersicht unter „Aussehen“. Alle haben eine helle und eine dunkle Variante und richten sich nach der Einstellung deines Geräts. Die Szenen in Fantasy, Grusel, Feenwald und Palastapotheke bewegen sich sanft. Ist auf dem Gerät „Bewegung reduzieren“ eingeschaltet, stehen sie still. In den schlichten Designs heißen Orakel, Ränge und Jahreschronik Zufallsbuch, Stufen und Jahresrückblick.

## Was sie kann

**Bücher erfassen**
- Strichcode scannen, nach Titel oder ISBN suchen oder von Hand eintragen
- Cover aus dem Netz übernehmen oder selbst fotografieren, die App erkennt die Kanten, schneidet zu und zieht das Bild gerade, ganz ohne fremde Dienste
- Warnung, wenn ein Titel schon in der Liste steht

**Lesen verfolgen**
- Gelesen, gerade in Arbeit und Wunschliste
- Fortschritt in Prozent, Seiten pro Tag und das voraussichtliche Ende
- Reihen mit gelesenen Bänden und dem nächsten Band
- Verliehene Bücher mit Name und Datum
- Ein Regal aus Buchrücken: je mehr Seiten, desto dicker, und ein Tipp darauf zeigt das Cover

**Abenteuer**
- Zehn Ränge von der Novizin bis zur Legende der Bibliothek
- 30 Abzeichen, vom ersten Kapitel bis zu 50.000 Seiten, dazu eins pro gelesenem Genre in Bronze, Silber und Gold
- Ein Orakel, das entscheidet, wenn du es nicht kannst
- Jahresquest und eine Jahreschronik als Bild zum Teilen

## Auf dem iPhone installieren

1. Öffne den Link zur App in Safari. Er steht auf dieser Seite unter „About“.
2. Tippe auf „Teilen“ und dann auf „Zum Home-Bildschirm“.
3. Starte die App über das neue Symbol und trag **erst dort** deine Bücher ein. Die installierte App hat einen eigenen Speicher, getrennt von Safari.

Danach funktioniert das Regal auch ohne Internet. Nur die Buchsuche und Updates brauchen eine Verbindung.

Ganz unten in der App steht unter „Version“, ob du die aktuelle Fassung hast. Was sich geändert hat, zeigen dort die Patch Notes. Sie kommen aus [CHANGELOG.md](CHANGELOG.md).

## Deine Daten

- Bücher, Notizen, dein Vorname und selbst fotografierte Cover speichert die App nur auf deinem Gerät. Es gibt keine Werbung, keine Statistik und keinen eigenen Server.
- Bei der Buchsuche gehen Titel, Autor oder ISBN samt IP-Adresse an die Deutsche Nationalbibliothek und Open Library.
- Cover kommen von Open Library (Internet Archive). Lässt sich ein Cover nicht speichern, wird es verlinkt und bei Bedarf neu geladen. Auch dabei wird deine IP-Adresse übertragen.
- GitHub liefert die App aus, beantwortet beim Öffnen die Frage nach Updates und protokolliert dabei laut eigener Angabe IP-Adressen.
- Sicherungsdateien sind nicht verschlüsselt. Sie enthalten auch Notizen und die Namen von Personen, denen du Bücher geliehen hast.
- Löschst du die App oder verlierst du das Gerät, sind die Bücher weg. Exportiere deshalb ab und zu eine Sicherung und importiere sie auf dem neuen Gerät.

Buchcover sind in der Regel urheberrechtlich geschützt. Die Jahreschronik zeichnet deshalb Buchrücken. Cover lassen sich einschalten, gedacht ist das nur für privates Teilen.

## Selbst betreiben

Die App besteht nur aus statischen Dateien. Es gibt nichts zu installieren und nichts zu bauen.

1. Lade alle Dateien in ein öffentliches GitHub-Repository hoch, ohne Unterordner.
2. Wähle unter **Settings > Pages** als Quelle „Deploy from a branch“, dann den Branch `main` und den Ordner `/ (root)`.
3. Trag den Link, der dort erscheint, unter „About“ als Website ein.

Nutze dafür am besten ein GitHub-Konto ohne andere Pages-Projekte: Alle Projekte unter derselben `github.io`-Adresse können auf denselben Browser-Speicher zugreifen.

Sicherungsdateien (`Buecherregal-*.json`) enthalten deine Leseliste und gehören nicht in das Repository.

<details>
<summary>Welche Datei macht was?</summary>

| Datei | Aufgabe |
|---|---|
| `index.html` | Aufbau und Gestaltung |
| `app.js` | Ablauf der App |
| `look.js` | Designs: Farben und Wörter |
| `store.js` | Speicher auf dem Gerät |
| `lookup.js` | Suche in den Buchdatenbanken |
| `sw.js` | Betrieb ohne Internet |
| `CHANGELOG.md` | Patch Notes, die App liest sie direkt |
| `.nojekyll` | Sorgt dafür, dass GitHub `CHANGELOG.md` unverändert ausliefert |
| `version.json` | Aktuelle Versionsnummer für die Update-Prüfung |
| `zxing.min.js` | Strichcode lesen |

Für ein neues Release die Nummer in `app.js`, `version.json` und `sw.js` erhöhen und die Änderung in `CHANGELOG.md` eintragen.

</details>

## Dank

Die Buchdaten stammen von der [Deutschen Nationalbibliothek](https://www.dnb.de) und von [Open Library](https://openlibrary.org).

Strichcodes liest [ZXing](https://github.com/zxing-js/library). Die Schriften sind Almendra, Grenze Gotisch, Milonga, Yuji Boku, Alegreya, Young Serif und Figtree. Die Lizenzen stehen in [LICENSES.txt](LICENSES.txt).

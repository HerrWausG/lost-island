# Lost Island – Das letzte Signal

Ein begehbarer 3D-Escape-Room für die Förderschule, Klasse 7–9. Die Gruppe überlebt einen Schiffbruch, erkundet die Insel und setzt schließlich einen Notruf ab. Für Zusammenarbeit, Erkundung und Rechenzeit sind etwa 45–60 Minuten angesetzt. Ortskundige Gruppen können mit den Hilfen schneller fertig sein.

## Spiel starten

Die Startdatei ist `index.html`. Öffne sie über einen Webserver. Ein Doppelklick auf die HTML-Datei startet die lokalen 3D-Ressourcen in vielen Browsern nicht.

- **PC** · WASD oder Pfeiltasten zum Laufen, Maus ziehen zum Umsehen. **E** untersucht den Gegenstand im Fadenkreuz. **M** öffnet die Karte. Unter **Optionen** lässt sich freier Mausblick einschalten. **Esc** gibt die Maus wieder frei.
- **Digitale Tafel / Tablet** · Pfeile am unteren Rand halten, die Landschaft mit dem Finger ziehen. **Untersuchen** führt die angezeigte Aktion aus. Werkzeug unten antippen und die Stelle erneut untersuchen.
- **Logbuch** · Zeigt den nächsten Auftrag sowie die gefundenen Funkziffern und die Frequenz.
- **Hilfe** · Pro Aufgabe gibt es drei Stufen, vom Suchhinweis bis zur konkreten Lösung.
- **Fortsetzen** · Der Browser speichert lokal. Beim erneuten Öffnen lässt sich derselbe Spielstand fortsetzen. **Mission starten** beginnt eine neue Runde auf demselben Gerät. Der Spielstand ist an Browser und Website-Adresse gebunden.
- **Optionen** · Ton, Vollbild, Grafikdetail und Rückkehr zum Strand. Die Rückkehr lässt Fundstücke und Rätselstand erhalten.

Das Spiel setzt einen aktuellen Browser mit WebGL voraus. Bei einer schwächeren Schultafel hilft die einfachere Grafikstufe. Ein erster Ladevorgang kann je nach Schulnetz länger dauern. Grafikressourcen und Bibliotheken liegen im Projekt, es gibt keine externen Anfragen beim Spielen.

### Lokaler Test

Im entpackten Ordner `Lost_Island` ein Terminal öffnen und den folgenden Befehl ausführen:

```sh
python -m http.server 8000
```

Unter Windows funktioniert je nach Installation `py -m http.server 8000`. Danach im Browser [http://localhost:8000/](http://localhost:8000/) öffnen. Das Terminal bleibt währenddessen geöffnet.

## Veröffentlichung auf GitHub Pages

1. ZIP entpacken. Auf GitHub ein **öffentliches** Repository anlegen, zum Beispiel `lost-island`.
2. **Den Inhalt des Ordners `Lost_Island`** in die oberste Ebene des Repositorys hochladen. Dort müssen `index.html`, `assets/`, `vendor/` und die JavaScript-Dateien liegen. Die mitgelieferte Datei `.nojekyll` gehört ebenfalls dazu. Am zuverlässigsten geht das mit GitHub Desktop oder Git, da die Ordnerstruktur und versteckte Datei dabei erhalten bleiben.
3. Im Repository **Settings → Pages** öffnen. Unter **Build and deployment** die Quelle **Deploy from a branch** auswählen. **main** und **/(root)** wählen und mit **Save** bestätigen.
4. Sobald der Pages-Status die veröffentlichte Adresse anzeigt, diese auf der Schultafel öffnen. Sie lautet typischerweise `https://DEINNAME.github.io/lost-island/`. Öffne die Startseite einmal vor der Stunde und prüfe Ton, Vollbild und die Touchsteuerung.

Alle Pfade im Spiel sind relativ. Die Veröffentlichung funktioniert dadurch unter dem Projektnamen in der URL. Quellen und Lizenzen zusammen mit den Dateien hochladen.

[Offizielle GitHub-Anleitung zur Veröffentlichung aus einem Branch](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Für die Lehrkraft

Für eine Kleingruppe bieten sich drei wechselnde Rollen an. Eine Person navigiert, eine liest Spuren vor, eine notiert Rechenwege und Funkziffern. Nach dem Brunnen oder der Hütte wechseln. Für die Würfelaufgaben hilft ein Blatt mit Platz für drei Reihensummen. An der Tafel können die Lernenden das Würfelmodell per Ziehen oder mit den Drehknöpfen wenden.

<details>
<summary>Lösungen anzeigen</summary>

| Station | Lösung |
|---|---|
| Wrack am Strand | Hammer, Schaufel und Seil auf dem niedrigen Brett einsammeln. |
| Frachtkiste | Hammer auswählen. 4 × 3 − 5 = **7**. Magnet und erste Funkziffer. |
| Dschungelhütte | Karte lesen und Taschenlampe mitnehmen. |
| Brunnen | Magnet auswählen, Seil im Inventar. 3 m 50 cm = **350 cm**. Schlüssel bergen. |
| Truhe | Schlüssel auswählen. 1000 g − 750 g = **250 g**. Batterie und zweite Funkziffer **3**. |
| X am Strand | Karte zuvor lesen, Schaufel auswählen. 2 m 50 cm = **250 cm**. Sicherung bergen. |
| Erste Steintafel | Taschenlampe auswählen. **15** Würfel. Dritte Funkziffer **5**. |
| Zweites Steinfach | **16** Würfel. Ersatzantenne mitnehmen. |
| Relais | 120 + 80 + 50 = **250**. Frequenzkarte. |
| Funkstation | Batterie oder Sicherung am Stromkasten auswählen. Seil oder Antenne am Mast auswählen. |
| Notruf | Frequenz **250**, Funkcode **735**. Landeanflug startet. |

</details>

Die Lösungsübersicht liegt im öffentlichen Repository, wenn es mit diesem Inhalt veröffentlicht wird. Für den Unterricht genügt es, den Lernenden die Spieladresse zu geben.

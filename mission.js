export const tools={
  Hammer:'Hebelt die verrostete Kiste auf.',
  Seil:'Hilft am tiefen Brunnen und beim Montieren der Antenne.',
  Schaufel:'Öffnet die Grabstelle beim X.',
  Magnet:'Hebt den Eisenschlüssel aus dem Brunnen.',
  Schlüssel:'Öffnet die Truhe in der Dschungelhütte.',
  Taschenlampe:'Aktiviert den Lichtkegel und macht die Steintafel lesbar.',
  Batterie:'Liefert Strom für die Funkstation.',
  Sicherung:'Schützt den Stromkreis.',
  Antenne:'Sendet den Notruf.',
  Frequenzkarte:'Notiert die Frequenz aus dem Relais.'
};
export const labels={
  chart:'Karte des Inselwarts', manifest:'Nasse Frachtliste', crate:'Verrostete Frachtkiste', well:'Tiefer Brunnen',
  chest:'Truhe des Inselwarts', dig:'Lockerer Sand beim X', stone:'Steintafel im Felsstollen',
  cache:'Steinfach', relay:'Relais im Dschungel', power:'Stromkasten', mast:'Antennenmast', radio:'Funkgerät',
  cable:'Bergungsnotiz', handbook:'Schaltplan', plate:'Funkprotokoll'
};
export const grids=[
  [[2,1,3],[1,3,2],[0,2,1]],
  [[1,0,2,1],[2,3,1,0],[1,2,2,1]]
];
export const sum=grid=>grid.flat().reduce((a,b)=>a+b,0);
export const notes={
  manifest:['Frachtliste vom Strand','Die Kiste trägt den Stempel <strong>Funkteil 1</strong>. Der Deckel ist verrostet. Auf dem Rettungsboot war Werkzeug.'],
  chart:['Karte des Inselwarts','Der Schlüssel zur Truhe ist in den Brunnen gefallen. Am Strand markiert ein <strong>X</strong> die vergrabene Ersatzsicherung. Der Rückweg führt an der Weggabelung vorbei.'],
  cable:['Bergungsnotiz','Der Schlüssel liegt tief. Versenkt den <strong>Magneten am Seil</strong>. Die Markierung am Brunnen zeigt, wie viel Seil gebraucht wird.'],
  handbook:['Schaltplan','Der Stromkasten braucht <strong>Batterie und Sicherung</strong>. Der Mast braucht <strong>Antenne und Seil</strong>. Stellt danach das Funkgerät auf die Relaisfrequenz ein.'],
  plate:['Funkprotokoll','Verwendet die Frequenz vom Relais. Die drei Funkziffern gehören in der Reihenfolge <strong>Frachtkiste → Truhe → Steinfach</strong> in den Funkcode.']
};
export const hints=[
  ['wreck','Am Strand ist ein Boot angespült worden.','Sucht bei den losen Planken neben dem Boot.','Nehmt Hammer, Schaufel und Seil mit.'],
  ['crate','In der Nähe des Boots liegt eine Frachtkiste.','Der verrostete Deckel muss aufgehebelt werden.','Hammer auswählen und Kiste untersuchen. 4 × 3 − 5 = 7.'],
  ['chart','Folgt dem Weg zur Dschungelhütte.','Auf dem Tisch liegt eine Karte.','Öffnet die Karte des Inselwarts und sammelt die Taschenlampe ein.'],
  ['well','Die Karte erwähnt einen verlorenen Schlüssel.','Beim Brunnen braucht ihr zwei Werkzeuge. Lest auch den Zettel am Pfosten.','Wählt den Magneten bei vorhandenem Seil. 3 m sind 300 cm. Plus 50 cm ergibt 350 cm.'],
  ['chest','Bringt den kleinen Schlüssel zurück zur Hütte.','Die Truhe hat ein Zahlenschloss hinter dem Schlüsselfach.','Wählt den Schlüssel. 4 × 250 g = 1000 g. 1000 g − 750 g = 250 g.'],
  ['dig','Die Sicherung liegt am Strand.','Sucht östlich vom Boot den Pfosten mit dem X.','Wählt die Schaufel und untersucht den lockeren Sand. 2 m + 50 cm ergeben 250 cm.'],
  ['stone','Jetzt führt der Weg zum Höhleneingang.','Die Steintafel liegt im dunklen Teil des Stollens.','Wählt die Taschenlampe. Zählt die Stapel nach Reihen. 6 + 6 + 3 = 15.'],
  ['cache','Im Stollen wartet ein zweites Steinfach.','Zählt haufenweise nach Reihen. Eine leere Stelle ist 0.','Die Reihen ergeben 4, 6 und 6. Zusammen sind es 16 Würfel.'],
  ['relay','Folgt dem Weg östlich um die Höhle herum.','Das Relais hat drei Leitungen. Addiert ihre Längen in Zentimetern.','1 m 20 cm + 80 cm + 50 cm = 120 + 80 + 50 = 250 cm.'],
  ['repair','Die Funkstation steht auf dem Hügel im Norden.','Stromkasten und Mast müssen zuerst repariert werden.','Wählt Batterie oder Sicherung am Stromkasten und Seil oder Antenne am Mast.'],
  ['radio','Lest die Ziffern in eurem Logbuch nach.','Die Reihenfolge lautet Kiste, Truhe, Steinfach.','Gebt Frequenz 250 und Funkcode 735 ein.']
];
export function newMission(){
  return {version:1,items:[],done:{},digits:{},selected:'',elapsed:0,hints:{},pose:null};
}
export function nextStep(s){
  const has=name=>s.items.includes(name);
  if(!['Hammer','Schaufel','Seil'].every(has))return 0;
  if(!s.done.crate)return 1;
  if(!s.done.chart||!has('Taschenlampe'))return 2;
  if(!s.done.well)return 3;
  if(!s.done.chest)return 4;
  if(!s.done.dig)return 5;
  if(!s.done.stone)return 6;
  if(!s.done.cache)return 7;
  if(!s.done.relay)return 8;
  if(!s.done.power||!s.done.mast)return 9;
  return 10;
}
export const objectives=[
  'Untersucht das Wrack und nehmt drei Werkzeuge mit.',
  'Hebelt die Frachtkiste am Strand auf.',
  'Findet Karte und Taschenlampe in der Dschungelhütte.',
  'Bergt den Schlüssel aus dem Brunnen.',
  'Öffnet die Truhe in der Dschungelhütte.',
  'Grabt die Sicherung beim X am Strand aus.',
  'Untersucht die Steintafel im Stollen.',
  'Öffnet das zweite Steinfach.',
  'Ermittelt die Frequenz am Relais.',
  'Repariert Stromkasten und Antennenmast.',
  'Setzt am Funkgerät einen Notruf ab.'
];

import * as T from './vendor/three.module.js';
import {island,height,edge,sites,routes} from './world.js';
import {locations} from './locations.js';
import {newMission,labels,tools,notes,hints,objectives,nextStep,grids,sum} from './mission.js';
import {islandAudio} from './audio.js';
import {cubeViewer} from './cubes.js';

const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const preview=query.has('coast'), qualityDebug=query.has('test');
const saveKey='lost-island-das-letzte-signal-v1';
const initial={x:-.7,z:55,yaw:1.04,pitch:-.078};
const movement={w:'w',a:'a',s:'s',d:'d',arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'};
const moveButtons=[...document.querySelectorAll('[data-move]')];
const stageNames=['Wrack','Frachtkiste','Dschungelhütte','Brunnen','Truhe','Strand beim X','Felsstollen','Steinfach','Relais','Funkstation','Notruf'];

try {
  const w=island(document.body,{preview,low:matchMedia('(pointer:coarse)').matches});
  const {camera,renderer,scene}=w;
  const audio=islandAudio(), keys=new Set(), touchKeys=new Map();
  const rayDirection=new T.Vector3(), delta=new T.Vector3();
  const focusPoint=new T.Vector3(), forwardPoint=new T.Vector3(), tempVector=new T.Vector3();
  const modal=$('modal'), body=$('modalBody');
  let mission=newMission(), active=false, drag=null, cleanup=null, target=null;
  let compact=matchMedia('(pointer:coarse)').matches, muted=false, pointerMode=false;
  let yaw=initial.yaw,pitch=initial.pitch,currentEye=0, bob=0, sinceSave=0;
  let startTime=performance.now(), previous=startTime, cinematic=null;
  let frameInterval=0,lastUi=0,renderWorld=true;
  const torch=new T.SpotLight('#ffe8b0',47,17,.47,.69,1.35);
  torch.intensity=0;scene.add(torch,torch.target);
  function cleanKeys(){keys.clear();touchKeys.clear();moveButtons.forEach(b=>b.classList.remove('active'));drag=null;}
  const protect=(fn)=>{try{return fn();}catch{return null;}};
  const stored=preview?null:protect(()=>JSON.parse(localStorage.getItem(saveKey)));
  const resume=stored?.version===1&&Array.isArray(stored.items)&&stored.done&&stored.digits&&stored.hints&&Number.isFinite(stored.elapsed);
  resetPose(initial);
  $('load').textContent='3D-Modelle und Fototexturen werden geladen …';
  await w.load();
  if(w.failures.length)throw Error('Fehlende Dateien ('+w.failures.join(', ')+'). Bitte das ZIP vollständig entpacken.');
  const land=locations(w,preview);
  w.mergeStatics();
  $('load').textContent=preview?'Küstenabschnitt bereit.':'Die Insel ist bereit.';
  $('start').disabled=false;
  $('resume').hidden=!resume;
  renderer.setAnimationLoop(frame);

  function resetPose(p){
    yaw=p.yaw;pitch=p.pitch;currentEye=w.stepY(p.x,p.z)+1.66;
    camera.position.set(p.x,currentEye,p.z);camera.rotation.set(pitch,yaw,0);
  }
  function save(){
    if(!active||preview)return;
    mission.pose={x:camera.position.x,z:camera.position.z,yaw,pitch};
    protect(()=>localStorage.setItem(saveKey,JSON.stringify(mission)));
  }
  function start(reuse){
    if(reuse){
      mission=stored;
      if(mission.pose&&Object.values(mission.pose).every(Number.isFinite)&&w.free(mission.pose.x,mission.pose.z)){
        resetPose(mission.pose);
      }
    }
    $('boot').hidden=true;$('hud').hidden=false;active=true;
    for(const name of mission.items)if(land.props.has(name))land.props.get(name).visible=false;
    if(land.fitted)land.fitted.visible=!!mission.done.mast;
    updateInventory();save();audio.start().catch(()=>{});
    if(mission.done.saved)land.finale(17);
    if(!reuse&&!preview)message('Gestrandet','Findet das angespülte Boot und sucht dort nach Werkzeug. Das Logbuch merkt sich eure Funde. Die Karte zeigt eure Position.', 'Los geht’s');
  }
  $('start').onclick=()=>start(false);
  $('resume').onclick=()=>start(true);

  function show(title,html,closeText='Weiter'){
    if(cleanup){cleanup();cleanup=null;}
    cleanKeys();document.exitPointerLock?.();
    $('modalTitle').textContent=title;
    body.innerHTML=html+'<div class="dismiss"><button id="continue">'+closeText+'</button></div>';
    if(!modal.open)modal.showModal();
    $('continue').onclick=()=>modal.close();
    body.scrollTop=0;modal.scrollTop=0;
  }
  function message(title,html,button){show(title,'<p>'+html+'</p>',button);}
  $('close').onclick=()=>modal.close();
  modal.onclose=()=>{if(modal.open)return;cleanKeys();if(cleanup){cleanup();cleanup=null;}renderer.domElement.focus({preventScroll:true});};
  renderer.domElement.tabIndex=0;
  function setSelected(name){
    mission.selected=mission.selected===name?'':name;
    updateInventory();save();
  }
  function updateInventory(){
    $('inventory').replaceChildren();
    for(const name of mission.items){
      const b=document.createElement('button');b.textContent=name;b.title=tools[name]??'';
      b.classList.toggle('active',name===mission.selected);b.setAttribute('aria-pressed',String(name===mission.selected));
      b.onclick=()=>setSelected(name);$('inventory').append(b);
    }
  }
  function give(name){
    if(!mission.items.includes(name))mission.items.push(name);
    if(land.props.has(name))land.props.get(name).visible=false;
    updateInventory();
  }
  function has(...names){return names.every(name=>mission.items.includes(name));}
  function complete(id,digit,tool,title,text){
    mission.done[id]=true;if(digit)mission.digits[id]=digit;if(tool)give(tool);
    save();message(title,text);
  }
  function needs(name){
    if(mission.selected===name)return true;
    message('Werkzeug auswählen',has(name)?'Tippt im Inventar auf <strong>'+name+'</strong> und untersucht die Stelle erneut.':'Hier fehlt ein Werkzeug. Das Logbuch und die Hinweise helfen euch weiter.');
    return false;
  }
  function numberPuzzle(title,description,answer,success,opts={}){
    show(title,'<p>'+description+'</p>'+(opts.cube?'<canvas id="cube" aria-label="Drehbares Würfelgebäude"></canvas><div class="turns"><button id="turnLeft">↶ Links drehen</button><button id="turnRight">Rechts drehen ↷</button></div>':'')+
      '<form id="answerForm"><input id="answer" type="text" inputmode="numeric" maxlength="5" autocomplete="off" aria-label="Zahl eingeben" placeholder="Zahl"><button type="submit">Prüfen</button></form><p id="feedback" class="feedback" role="status"></p>');
    if(opts.cube)cleanup=cubeViewer(renderer,$('cube'),opts.cube,$('turnLeft'),$('turnRight'));
    $('answerForm').onsubmit=e=>{
      e.preventDefault();const guess=$('answer').value.trim();
      if(/^\d+$/.test(guess)&&Number(guess)===answer){success();return;}
      $('feedback').textContent=opts.feedback??'Das stimmt noch nicht. Rechnet noch einmal und prüft die Einheit.';
      $('answer').select();
    };
  }
  const doneMessages={
    crate:['Frachtkiste geöffnet','Der <strong>Magnet</strong> liegt im Inventar. Erste Funkziffer: <strong>7</strong>.'],
    well:['Schlüssel geborgen','Der <strong>Schlüssel</strong> passt zur Truhe in der Dschungelhütte.'],
    chest:['Truhe offen','Die <strong>Batterie</strong> ist geborgen. Zweite Funkziffer: <strong>3</strong>.'],
    dig:['Sicherung ausgegraben','Die <strong>Sicherung</strong> liegt im Inventar.'],
    stone:['Steintafel gelöst','Dritte Funkziffer: <strong>5</strong>. Untersucht das zweite Steinfach weiter hinten.'],
    cache:['Steinfach offen','Ihr habt die <strong>Ersatzantenne</strong>. Das Relais liegt östlich vom Stollen.'],
    relay:['Relais entschlüsselt','Die Frequenz lautet <strong>250</strong>. Sie steht jetzt im Logbuch.'],
    power:['Stromversorgung aktiv','Das Funkgerät hat wieder Strom.'],
    mast:['Antenne montiert','Der Antennenmast ist einsatzbereit.']
  };
  function action(id){
    if(tools[id]){give(id);save();message(id+' gefunden',tools[id]);return;}
    if(notes[id]){
      mission.done[id]=true;save();message(...notes[id]);return;
    }
    if(mission.done[id]&&doneMessages[id]){message(...doneMessages[id]);return;}
    const finish=(digit,tool)=>complete(id,digit,tool,...doneMessages[id]);
    switch(id){
      case 'crate':
        if(!needs('Hammer'))return;
        numberPuzzle('Der Frachtstempel','Unter dem aufgebrochenen Deckel steht ein Rechenzeichen für Funkteil 1.<br><strong>4 × 3 − 5 = ?</strong><br>Das Ergebnis ist die erste Funkziffer.',7,()=>finish(7,'Magnet'));
        break;
      case 'well':
        if(!has('Magnet','Seil'))return message('Tiefer Brunnen','Hier braucht ihr einen Magneten und ein Seil.');
        if(!needs('Magnet'))return;
        numberPuzzle('Das Seil am Brunnen','Bis zum Schlüssel sind es <strong>3 m und 50 cm</strong>. Wie viele <strong>Zentimeter</strong> Seil müsst ihr abrollen?',350,()=>finish(null,'Schlüssel'));
        break;
      case 'chest':
        if(!needs('Schlüssel'))return;
        numberPuzzle('Die Waage in der Truhe','Vier Gewichte wiegen jeweils <strong>250 g</strong>. Drei davon wiegen zusammen 750 g. Wie viel wiegt das übrige Gewicht? Gebt die Zahl in <strong>Gramm</strong> ein.',250,()=>finish(3,'Batterie'));
        break;
      case 'dig':
        if(!needs('Schaufel'))return;
        if(!mission.done.chart)return message('Die Grabstelle','Lest zuerst die Karte in der Hütte. Sie erklärt die Markierung.');
        numberPuzzle('Die Markierung beim X','Von der Markierung bis zum vergrabenen Behälter sind es <strong>2 m und 50 cm</strong>. Gebt den Abstand in <strong>Zentimetern</strong> ein.',250,()=>finish(null,'Sicherung'));
        break;
      case 'stone':
        if(!needs('Taschenlampe'))return;
        numberPuzzle('I · Die Steintafel','Wie viele einzelne Würfel bilden das Gebäude? Dreht es. Würfel unter anderen Würfeln zählen mit.',sum(grids[0]),()=>finish(5,null),{cube:grids[0],feedback:'Zählt jeden Stapel einzeln. Prüft auch die Rückseite.'});
        break;
      case 'cache':
        if(!needs('Taschenlampe'))return;
        if(!mission.done.stone)return message('II · Das Steinfach','Löst zuerst die Steintafel beim ersten Sockel.');
        numberPuzzle('II · Das Steinfach','Zählt alle Würfel. Addiert die Stapel am besten Reihe für Reihe.',sum(grids[1]),()=>finish(null,'Antenne'),{cube:grids[1],feedback:'Geht jede Reihe durch. Leere Plätze zählen als 0.'});
        break;
      case 'relay':
        if(!has('Antenne'))return message('Relais','Die Frequenzanzeige reagiert auf die Ersatzantenne aus dem Stollen.');
        numberPuzzle('Frequenz am Relais','Das Relais hat drei Leitungen. Sie sind <strong>1 m 20 cm</strong>, <strong>80 cm</strong> und <strong>50 cm</strong> lang. Addiert die Längen in <strong>Zentimetern</strong>. Das Ergebnis ist die Frequenz.',250,()=>finish(null,'Frequenzkarte'));
        break;
      case 'power':
        if(!has('Batterie','Sicherung'))return message('Stromkasten','Batterie und Sicherung fehlen noch.');
        if(!['Batterie','Sicherung'].includes(mission.selected))return message('Stromkasten','Wählt Batterie oder Sicherung im Inventar.');
        finish();break;
      case 'mast':
        if(!has('Antenne','Seil'))return message('Antennenmast','Für die Montage braucht ihr die Ersatzantenne und ein Seil.');
        if(!['Antenne','Seil'].includes(mission.selected))return message('Antennenmast','Wählt Antenne oder Seil im Inventar.');
        land.fitted.visible=true;renderer.shadowMap.needsUpdate=true;
        finish();break;
      case 'radio':radio();break;
    }
  }
  function radio(){
    if(mission.done.saved)return message('Rettung eingetroffen','Euer Notruf wurde empfangen. Spielzeit: <strong>'+timeText()+'</strong>.');
    if(!mission.done.power||!mission.done.mast)return message('Funkgerät','Repariert zuerst den Stromkasten und den Antennenmast.');
    if(!has('Frequenzkarte')||Object.keys(mission.digits).length<3)return message('Funkgerät','Ihr braucht die Frequenz vom Relais und drei Funkziffern. Schaut ins Logbuch.');
    show('Notruf senden','<p>Tragt Relaisfrequenz und Funkcode ein. Reihenfolge der Ziffern: Kiste, Truhe, Steinfach.</p>'+
      '<form id="radioForm"><input id="frequency" type="text" inputmode="numeric" maxlength="3" placeholder="Frequenz" aria-label="Frequenz"><input id="code" type="text" inputmode="numeric" maxlength="3" placeholder="Funkcode" aria-label="Funkcode"><button>Senden</button></form><p id="feedback" class="feedback" role="status"></p>');
    $('radioForm').onsubmit=e=>{
      e.preventDefault();
      if($('frequency').value.trim()!=='250'||$('code').value.trim()!=='735'){
        $('feedback').textContent='Das Funkgerät antwortet nicht. Prüft Frequenz und Reihenfolge.';return;
      }
      mission.done.saved=true;save();modal.close();
      cinematic={at:performance.now()};
    };
  }
  function timeText(){
    const t=Math.floor(mission.elapsed);
    return Math.floor(t/60)+' min '+String(t%60).padStart(2,'0')+' s';
  }
  $('objective').onclick=()=>{
    const s=nextStep(mission);
    const digits=['crate','chest','stone'].map(id=>mission.digits[id]??'–').join(' · ');
    const progress=objectives.map((text,i)=>'<li>'+ (i<s||mission.done.saved?'✓ ':i===s?'➜ ':'') + text+'</li>').join('');
    show('Logbuch','<p><strong>'+ (mission.done.saved?'Rettung eingetroffen.':objectives[s])+'</strong></p><dl><dt>Funkziffern</dt><dd>'+digits+'</dd><dt>Frequenz</dt><dd>'+(mission.done.relay?'250':'–')+'</dd><dt>Spielzeit</dt><dd>'+timeText()+'</dd></dl><details><summary>Aufgabenfolge</summary><ol>'+progress+'</ol></details>');
  };
  $('hint').onclick=()=>{
    if(mission.done.saved)return message('Mission geschafft','Die Inselmission ist abgeschlossen.');
    const step=nextStep(mission);
    const tier=Math.min(mission.hints[step]??0,2);
    function hint(level){
      mission.hints[step]=level;save();
      show('Hilfe '+(level+1)+' von 3','<p><strong>'+stageNames[step]+'</strong></p><p>'+hints[step][level+1]+'</p>'+(level<2?'<button id="moreHelp">Genaueren Hinweis anzeigen</button>':''));
      if(level<2)$('moreHelp').onclick=()=>hint(level+1);
    }
    hint(tier);
  };
  function map(){
    let islandEdge=[];
    for(let i=0;i<100;i++){
      const a=i/100*Math.PI*2;
      for(let r=1.16;r>.7;r-=.012){
        const x=Math.cos(a)*62*r,z=Math.sin(a)*68*r;
        if(edge(x,z)<0){islandEdge.push(x.toFixed(2)+','+z.toFixed(2));break;}
      }
    }
    const trail=routes.map(path=>'<polyline points="'+path.map(p=>p.join(',')).join(' ')+'"/>').join('');
    const tags=[['wreck','Wrack',-9,6],['dig','X',4,3],['hut','Hütte',-13,1],['well','Brunnen',-4,-4],['cave','Stollen',5,0],['relay','Relais',5,0],['radio','Funkstation',6,-1],['landing','Landeplatz',6,1]];
    const icons=tags.map(([k,n,dx,dz])=>{
      const [x,z]=sites[k];
      return '<circle cx="'+x+'" cy="'+z+'" r="1.25" fill="#f3ddb0"/><text x="'+(x+dx)+'" y="'+(z+dz)+'">'+n+'</text>';
    }).join('');
    const {x,z}=camera.position;
    show('Inselkarte','<p>Der rote Pfeil zeigt euren Standort und eure Blickrichtung.</p><svg id="routeMap" viewBox="-75 -73 150 148" role="img" aria-label="Inselkarte mit Standort"><rect x="-75" y="-73" width="150" height="148" rx="4" fill="#17414a"/><polygon points="'+islandEdge.join(' ')+'" fill="#526945" stroke="#cfb88e" stroke-width="2.8"/><g fill="none" stroke="#d3bf91" stroke-width="1.25" stroke-linecap="round">'+trail+'</g><g fill="#fff3cd" font-size="4.3" font-family="system-ui" paint-order="stroke" stroke="#263b2b" stroke-width=".6">'+icons+'<text x="-65" y="-60" font-size="6">↑ N</text></g><path d="M 0 -3.4 L 2.4 2.4 L 0 1.15 L -2.4 2.4 Z" transform="translate('+x+' '+z+') rotate('+(-yaw*180/Math.PI)+')" fill="#ff613b" stroke="#fff4e1" stroke-width=".46"/></svg>');
  }
  $('map').onclick=map;
  $('options').onclick=()=>{
    show('Optionen','<p>WASD / Pfeiltasten oder die vier Bildschirmtasten zum Laufen. Zum Umsehen die Landschaft mit Maus oder Finger ziehen. Mit E oder dem Bildschirmknopf untersucht ihr den Gegenstand im Fadenkreuz.</p>'+
      '<div class="settings"><button id="mute">'+(muted?'Ton einschalten':'Ton ausschalten')+'</button><button id="quality">'+(compact?'Grafikdetail erhöhen':'Grafik vereinfachen')+'</button><button id="fullscreen">Vollbild umschalten</button><button id="pointer">'+(pointerMode?'Maus ziehen':'Freier Mausblick')+'</button><button id="recover">Zum Strand zurück</button></div>');
    $('mute').onclick=()=>{muted=!muted;audio.mute(muted);$('mute').textContent=muted?'Ton einschalten':'Ton ausschalten';};
    $('quality').onclick=()=>{compact=!compact;w.renderSettings(compact);$('quality').textContent=compact?'Grafikdetail erhöhen':'Grafik vereinfachen';};
    $('fullscreen').onclick=()=>{const p=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.();p?.catch(()=>{});};
    $('pointer').onclick=()=>{pointerMode=!pointerMode;modal.close();if(pointerMode){try{renderer.domElement.requestPointerLock()?.catch(()=>{});}catch{}}};
    $('recover').onclick=()=>{resetPose(initial);save();modal.close();};
  };

  function findTarget(){
    if(!active||modal.open||cinematic)return null;
    camera.getWorldDirection(rayDirection);
    let best=null, smallest=Infinity;
    for(const item of w.interactables){
      if(!item.o.visible)continue;
      delta.copy(item.point).sub(camera.position);
      const along=delta.dot(rayDirection), depth=delta.length();
      if(along<=0||depth>4.1)continue;
      const miss=Math.sqrt(Math.max(0,depth*depth-along*along));
      if(miss>item.radius*.68+.10)continue;
      const score=miss/depth+depth*.034;
      if(score>=smallest)continue;
      let occluded=false;
      for(let s=.35;s<depth-Math.min(item.radius,.74)-.14;s+=.255){
        tempVector.copy(delta).multiplyScalar(s/depth).add(camera.position);
        if(w.solids.some(b=>Math.abs(tempVector.x-b.x)<b.w*.5&&Math.abs(tempVector.z-b.z)<b.d*.5&&tempVector.y>b.y&&tempVector.y<b.y+b.h)){
          occluded=true;break;
        }
      }
      if(!occluded){smallest=score;best=item;}
    }
    return best;
  }
  function use(){
    if(!active||modal.open||cinematic)return;
    target=findTarget();
    if(target)action(target.id);
    else{
      $('prompt').textContent='Geht näher heran und richtet den Kreis auf den Gegenstand.';
      lastUi=performance.now()+800;
    }
  }
  $('use').onclick=use;
  addEventListener('keydown',e=>{
    if(!active||modal.open||cinematic||e.altKey||e.ctrlKey||e.metaKey)return;
    const k=e.key.toLowerCase();
    if(movement[k]){keys.add(movement[k]);e.preventDefault();}
    if(k==='e'&&!e.repeat)use();
    if(k==='m'&&!e.repeat)map();
  });
  addEventListener('keyup',e=>keys.delete(movement[e.key.toLowerCase()]));
  addEventListener('blur',cleanKeys);
  document.addEventListener('visibilitychange',()=>{previous=performance.now();if(document.hidden){save();cleanKeys();}});
  addEventListener('pagehide',save);
  moveButtons.forEach(b=>{
    b.onpointerdown=e=>{
      if(!active||modal.open||cinematic)return;
      e.preventDefault();b.setPointerCapture(e.pointerId);touchKeys.set(e.pointerId,b.dataset.move);b.classList.add('active');
    };
    b.onlostpointercapture=e=>{touchKeys.delete(e.pointerId);b.classList.remove('active');};
    b.onpointerup=b.onpointercancel=e=>{touchKeys.delete(e.pointerId);b.classList.remove('active');};
  });
  function look(dx,dy){yaw-=dx*.0044;pitch=T.MathUtils.clamp(pitch-dy*.0044,-1.34,1.32);}
  const canvas=renderer.domElement;
  canvas.onpointerdown=e=>{
    if(!active||modal.open||cinematic||drag)return;
    if(pointerMode&&e.pointerType==='mouse'&&document.pointerLockElement!==canvas){
      try{canvas.requestPointerLock()?.catch(()=>{});}catch{}
      return;
    }
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(document.pointerLockElement===canvas){look(e.movementX,e.movementY);return;}
    if(drag?.id!==e.pointerId)return;
    look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
  };
  canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null;};
  addEventListener('resize',()=>{w.renderSettings(compact);});
  function nearby(){
    const {x,z}=camera.position;
    if(z>40)return 'Strand';
    if(Math.hypot(x-sites.hut[0],z-sites.hut[1])<10)return 'Dschungelhütte';
    if(Math.hypot(x-sites.cave[0],z-sites.cave[1])<13)return 'Felsstollen';
    if(z<-31)return 'Funkstation';
    if(Math.hypot(x-sites.well[0],z-sites.well[1])<10)return 'Alter Brunnen';
    if(Math.hypot(x-sites.relay[0],z-sites.relay[1])<9)return 'Relais';
    return 'Dschungel';
  }
  function frame(now){
    const elapsed=(now-previous)/1000;
    const realDt=Math.min(.25,elapsed);
    const dt=Math.min(.165,realDt);previous=now;
    let walking=false,rescue=0;
    if(active&&cinematic){
      const t=(now-cinematic.at)/1000;
      const {x,y,z}=land.landing;
      land.finale(t);
      const angle=.99+t*.071, distance=13.0-Math.min(6.7,t*.42);
      camera.position.set(x+Math.cos(angle)*distance,y+3.1+Math.sin(t*.21)*.8,z+Math.sin(angle)*distance);
      focusPoint.set(x-8*(1-T.MathUtils.smoothstep(t,0,13)),y+1.6+6.6*(1-T.MathUtils.smoothstep(t,0,13)),z-36*(1-T.MathUtils.smoothstep(t,0,13)));
      camera.lookAt(focusPoint);
      rescue=T.MathUtils.smoothstep(t,0,13);
      if(t>=17){
        cinematic=null;resetPose({x:x+2,z:z+5,yaw:.34,pitch:0});
        save();message('Rettung eingetroffen','Der Hubschrauber hat den Landeplatz erreicht. Ihr habt die Inselmission in <strong>'+timeText()+'</strong> gelöst.');
      }
    }else if(active){
      if(!mission.done.saved&&!document.hidden)mission.elapsed+=elapsed;
      if(!modal.open){
        const pressed=k=>keys.has(k)||[...touchKeys.values()].includes(k);
        const f=Number(pressed('w'))-Number(pressed('s')), side=Number(pressed('d'))-Number(pressed('a'));
        if(f||side){
          const steps=Math.max(1,Math.ceil(dt/.042));
          const speed=(pressed('s')?3.7:4.7)*dt/(steps*Math.hypot(f,side));
          const dx=(-Math.sin(yaw)*f+Math.cos(yaw)*side)*speed;
          const dz=(-Math.cos(yaw)*f-Math.sin(yaw)*side)*speed;
          const {x,z}=camera.position;
          for(let i=0;i<steps;i++){
            const p=camera.position;
            if(w.free(p.x+dx,p.z))p.x+=dx;
            if(w.free(p.x,p.z+dz))p.z+=dz;
          }
          walking=x!==camera.position.x||z!==camera.position.z;
        }
        if(walking)bob+=dt*13;
        const eye=w.stepY(camera.position.x,camera.position.z)+1.66+(walking?Math.sin(bob)*.034:0);
        currentEye=T.MathUtils.damp(currentEye,eye,15,dt);camera.position.y=currentEye;
        camera.rotation.set(pitch,yaw,0);
      }
      sinceSave+=realDt;if(sinceSave>7){sinceSave=0;save();}
    }
    if(now-lastUi>82){
      target=findTarget();
      $('aim').classList.toggle('ready',Boolean(target));
      $('prompt').textContent=target?target.label:'';
      $('zone').textContent=nearby();
      lastUi=now;
    }
    const {x,z}=camera.position, [vx,vz]=sites.cave;
    const isInCave=Math.abs(x-vx)<2.57&&z>vz-10&&z<vz+3.5;
    const shade=isInCave?1-T.MathUtils.smoothstep(z,vz-5,vz+3.65):0;
    w.caveShade.value=T.MathUtils.damp(w.caveShade.value,shade,2.4,dt);
    const torchOn=active&&!cinematic&&mission.selected==='Taschenlampe';
    torch.intensity=torchOn?64:0;
    torch.position.copy(camera.position);
    camera.getWorldDirection(forwardPoint);
    torch.target.position.copy(camera.position).addScaledVector(forwardPoint,8);
    audio.update(realDt,T.MathUtils.smoothstep(edge(x,z),-.41,-.03),shade,walking,rescue);
    if(modal.open&&now-frameInterval<170)return;
    frameInterval=now;
    if(renderWorld)w.tick((now-startTime)/1000);
  }
  if(preview||qualityDebug)window.islandTest={w,land,drawing:enabled=>{renderWorld=enabled;},inputs:()=>[...keys,...touchKeys.values()],get state(){return structuredClone(mission)},pose:p=>resetPose(p),focus:id=>{
    const item=w.interactables.find(o=>o.id===id);if(!item)return;
    camera.lookAt(item.point);yaw=camera.rotation.y;pitch=camera.rotation.x;
  }};
} catch(e) {
  console.error(e);
  $('load').textContent='Die Insel konnte nicht starten. '+e.message+' Öffnet sie über einen lokalen Webserver oder GitHub Pages.';
}

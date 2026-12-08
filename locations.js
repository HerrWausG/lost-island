import * as T from './vendor/three.module.js';
import {height,sites} from './world.js';
import {labels} from './mission.js';

export function locations(w, coastOnly=false){
  const {scene,mesh,box,cylinder,pole,tube,objectAt,mark,makeMat,solid,mats:m,platforms}=w;
  const props=new Map();
  const white=makeMat('#e9dcbb'),black=makeMat('#181f1b'), light=makeMat('#9bcbb1',{emissive:'#5da889',emissiveIntensity:.7});
  const green=makeMat('#3c513c',{metalness:.3}), plank=m.wood.clone();
  const stone=m.stone.clone();stone.color.set('#aa9f83');
  const deck=plank.clone();deck.color.set('#a99b84');
  function group(x,y,z){const obj=new T.Group();obj.position.set(x,y,z);scene.add(obj);return obj;}
  function register(o,id,x,y,z,r){
    props.set(id,o);return mark(o,id,labels[id]??id,x,y,z,r);
  }
  function board(text,x,y,z,{width=2.2,rot=0,front='#25352c',frame=true}={}){
    const c=document.createElement('canvas');c.width=512;c.height=192;
    const g=c.getContext('2d');g.fillStyle=front;g.fillRect(0,0,512,192);
    if(frame){g.strokeStyle='#c9b18a';g.lineWidth=7;g.strokeRect(13,13,486,166);}
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f8edd0';g.font='bold 51px system-ui';
    const lines=text.split('|');
    lines.forEach((s,i)=>g.fillText(s,256,96+(i-(lines.length-1)/2)*60,465));
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const o=mesh(new T.PlaneGeometry(width,width*.375),new T.MeshStandardMaterial({map,roughness:.86,side:T.DoubleSide}),x,y,z);
    o.rotation.y=rot;o.castShadow=false;return o;
  }
  function signpost(x,z,text,rot=0){
    const y=height(x,z);
    cylinder(x,y+.9,z,.072,.097,1.9,plank);
    return board(text,x,y+1.62,z+.085,{width:2.05,rot});
  }
  function sheet(id,x,y,z,wid=.43){
    const o=group(x,y,z);
    box(0,0,0,wid,.017,wid*.72,m.paper,false,o);
    for(let i=0;i<5;i++)box(-.015,.009,-.092+i*.044,wid*(.66-i*.06),.004,.008,m.rope,false,o);
    return register(o,id,x,y+.02,z,.34);
  }
  function crate(x,y,z,width=1.28,material=m.wood){
    const o=group(x,y,z),d=width*.66,h=width*.49;
    box(0,h/2,0,width,h,d,material,false,o);
    for(const j of [-1,1]){
      box(j*width*.33,h/2,d*.502,.092,h,.034,m.steel,false,o);
      box(j*width*.33,h+.011,0,.097,.03,d,m.steel,false,o);
      box(j*width*.33,h/2,-d*.502,.092,h,.034,m.steel,false,o);
    }
    for(const a of [-1,1])box(0,h/2+a*h*.32,d*.505,width,.046,.039,m.dark,false,o);
    box(0,h*.66,d*.53,.22,.15,.035,m.steel,false,o);
    solid(x,z,width,d,y,h);
    return o;
  }
  function gear(id,x,y,z){
    const o=group(x,y,z);
    if(id==='Hammer'){
      pole([-.28,.05,.04],[.14,.11,-.06],.043,m.wood,o);
      box(.14,.11,-.08,.14,.12,.28,m.steel,false,o);
      box(.14,.11,.015,.17,.14,.087,m.steel,false,o);
    }else if(id==='Schaufel'){
      pole([-.38,.05,0],[.28,.09,.07],.029,m.wood,o);
      const blade=mesh(new T.SphereGeometry(1,16,10),m.steel,.39,.066,.09,o);blade.scale.set(.21,.034,.14);
      const handle=mesh(new T.TorusGeometry(.074,.015,8,16),m.dark,-.39,.06,0,o);handle.rotation.x=Math.PI/2;
    }else if(id==='Seil'){
      for(let i=0;i<5;i++){
        const ring=mesh(new T.TorusGeometry(.095+i*.014,.014,7,30),m.rope,0,.038+Math.sin(i)*.014,0,o);ring.rotation.x=Math.PI/2;
      }
      tube([[-.1,.04,.05],[-.2,.03,.13],[-.31,.045,.02],[-.37,.03,.095]],.012,m.rope,o);
    }else{
      const body=cylinder(0,.068,0,.047,.045,.24,m.ruby,o);body.rotation.z=Math.PI/2;
      const rim=cylinder(.12,.068,0,.07,.07,.055,m.steel,o);rim.rotation.z=Math.PI/2;
      const lens=cylinder(.15,.068,0,.053,.053,.01,white,o);lens.rotation.z=Math.PI/2;
    }
    return register(o,id,x,y+.075,z,id==='Schaufel'?.55:.36);
  }
  const [bx,bz]=sites.wreck;
  const beachY=height(bx,bz);
  const boat=objectAt('boat',bx,beachY-.26,bz-.95,[2.1,1.23,1.72],.57);
  if(boat){boat.rotation.z=.12;boat.rotation.x=-.06;}
  solid(bx,bz-.95,2.1,3.8,beachY-.4,1.2);
  for(let i=0;i<6;i++){
    const x=bx-2.65+i*.78,z=bz+1.8+Math.sin(i*2)*.49;
    const boardMesh=box(x,height(x,z)+.04,z,.53+i*.06,.073,.27,plank);boardMesh.rotation.y=.4+i*1.41;
  }
  const workX=bx+2.6,workZ=bz+2;
  box(workX,height(workX,workZ)+.31,workZ,3.4,.1,1.18,plank);
  for(const off of [-1.25,1.25])box(workX+off,height(workX,workZ)+.135,workZ,.23,.27,1.12,m.wood);
  gear('Hammer',workX-.95,height(workX,workZ)+.367,workZ);
  gear('Schaufel',workX+.03,height(workX,workZ)+.367,workZ);
  gear('Seil',workX+1.18,height(workX,workZ)+.367,workZ);
  const cx=-5,cz=47,cy=height(cx,cz);
  const cargo=crate(cx,cy,cz,1.46,m.rust);
  register(cargo,'crate',cx,cy+.48,cz+.1,.72);
  sheet('manifest',cx-1.42,height(cx-1.42,cz)+.51,cz);
  box(cx-1.42,height(cx-1.42,cz)+.24,cz,.65,.49,.59,deck);
  signpost(-3,40,'↑ INSELWEG');
  const [dx,dz]=sites.dig,dy=height(dx,dz);
  const digSign=signpost(dx,dz-.73,'X');
  const hole=mesh(new T.CircleGeometry(.84,30),makeMat('#7a654b',{map:w.assets.sanddiff}),dx,dy+.045,dz);
  hole.rotation.x=-Math.PI/2;
  register(digSign,'dig',dx,dy+.35,dz,1.05);
  if(coastOnly)return {props};

  signpost(2.4,28,'← HÜTTE|HÖHLE →');
  signpost(-29,21,'↑ BRUNNEN',-.25);
  signpost(2.1,9.3,'↑ FUNKSTATION');
  signpost(16,12,'HÖHLE →');
  signpost(34,-8,'↑ RELAIS');
  signpost(-.8,-28,'↑ FUNKSTATION');

  const [hx,hz]=sites.hut,hy=height(hx,hz);
  const floor=hy+.24,wallH=2.86,halfW=4.05,halfD=3.25;
  platforms.push({x:hx,z:hz,w:8.52,d:7.02,y:floor});
  for(let i=0;i<25;i++){
    box(hx-4.1+i*.34,floor-.083,hz,.33,.16,7.0,deck);
  }
  for(const a of [-1,1])for(const b of [-1,1]){
    box(hx+a*halfW,hy+1.65,hz+b*halfD,.22,3.45,.24,m.wood);
    box(hx+a*halfW,hy+.2,hz+b*halfD,.37,.45,.37,stone);
  }
  const doorway=1.12;
  for(let i=0;i<12;i++){
    const y=floor+.105+i*.232;
    box(hx,y,hz-halfD,8.05,.224,.17,plank);
    for(const side of [-1,1]){
      const x=hx+side*halfW;
      if(i<4||i>8)box(x,y,hz,.17,.224,6.45,plank);
      else for(const front of [-1,1])box(x,y,hz+front*2.15,.17,.224,2.2,plank);
      box(hx+side*(halfW+doorway)/2,y,hz+halfD,halfW-doorway,.224,.17,plank);
    }
  }
  solid(hx,hz-halfD,8.2,.2,hy,3.2);
  for(const side of [-1,1]){
    solid(hx+side*halfW,hz,.20,6.6,hy,3.2);
    solid(hx+side*(halfW+doorway)/2,hz+halfD,halfW-doorway,.2,hy,3.2);
    for(const z of [-1.1,1.1])box(hx+side*halfW,floor+1.49,hz+z,.24,1.22,.13,deck);
  }
  box(hx,floor+2.63,hz+halfD,2.25,.25,.26,deck);
  box(hx,floor-.14,hz+3.68,2.55,.14,.55,deck);
  box(hx,floor-.20,hz+4.09,2.73,.11,.38,deck);
  for(const side of [-1,1]){
    for(let j=0;j<20;j++){
      const z=hz-3.85+j*.404;
      const sheet=box(hx+side*2.27,floor+3.66,z,5.25,.075,.46,j%5===0?m.rust:m.roof);
      sheet.rotation.z=-side*.43;
      for(let k=0;k<2;k++){
        const ridge=box(hx+side*2.27,floor+3.703,z-.12+k*.23,5.27,.065,.044,m.roof);
        ridge.rotation.z=-side*.43;
      }
    }
    for(const z of [-3.23,0,3.23]){
      pole([hx,floor+4.62,hz+z],[hx+side*4.48,floor+2.75,hz+z],.105,plank);
    }
    pole([hx+side*3.96,floor+2.67,hz-3.55],[hx+side*3.96,floor+2.67,hz+3.55],.107,plank);
  }
  pole([hx,floor+4.63,hz-4],[hx,floor+4.63,hz+4],.13,m.rust);
  board('HÜTTE DES INSELWARTS',hx,floor+2.66,hz+3.41,{width:2.22});
  function table(x,y,z,wid,deep){
    box(x,y+.86,z,wid,.1,deep,deck);
    for(const a of [-1,1])for(const b of [-1,1])box(x+a*(wid/2-.11),y+.41,z+b*(deep/2-.09),.11,.82,.11,plank);
    solid(x,z,wid,deep,y,.9);
  }
  table(hx-2.58,floor,hz-.83,1.68,.78);
  const lanternX=hx-3.10,lanternZ=hz-1.11;
  cylinder(lanternX,floor+.98,lanternZ,.098,.11,.14,m.steel);
  cylinder(lanternX,floor+1.15,lanternZ,.064,.08,.19,makeMat('#f8dfaf',{emissive:'#ffbc63',emissiveIntensity:1.55}));
  cylinder(lanternX,floor+1.25,lanternZ,.095,.102,.049,m.dark);
  const lamp=new T.PointLight('#ffdb9d',22,7.8,2);
  lamp.position.set(lanternX+.20,floor+1.33,lanternZ+.17);scene.add(lamp);
  gear('Taschenlampe',hx-2.95,floor+.92,hz-.72);
  sheet('chart',hx-2.20,floor+.92,hz-.72,.52);
  const chestX=hx+2.26,chestZ=hz-1.73;
  register(crate(chestX,floor,chestZ,1.52,green),'chest',chestX,floor+.57,chestZ+.14,.71);
  for(const pos of [[hx+2.95,hz+.98],[hx+2.85,hz+.03]])crate(pos[0],floor,pos[1],.62);
  const accessory=objectAt('furnish',hx-2.25,floor,hz-2.4,.90,Math.PI*.48);
  if(accessory)accessory.traverse(o=>{if(o.isMesh)o.castShadow=false;});
  box(hx-.1,floor+.46,hz-2.75,2.69,.13,.53,deck);
  pole([hx-1.33,floor,hz-2.72],[hx-1.33,floor+.41,hz-2.72],.048,deck);
  pole([hx+1.13,floor,hz-2.72],[hx+1.13,floor+.41,hz-2.72],.048,deck);

  const [wx,wz]=sites.well,wy=height(wx,wz);
  for(let i=0;i<3;i++)for(let j=0;j<16;j++){
    const a=(j+i*.52)*Math.PI*2/16;
    const part=mesh(new T.SphereGeometry(1,10,7),stone,wx+Math.cos(a)*1.02,wy+.13+i*.25,wz+Math.sin(a)*1.02);
    part.scale.set(.27,.18,.24);part.rotation.y=-a;
  }
  const water=cylinder(wx,wy+.28,wz,.88,.88,.014,m.glass);water.castShadow=false;
  for(const s of [-1,1])cylinder(wx+s*1.22,wy+1.16,wz,.10,.138,2.43,plank);
  pole([wx-1.37,wy+2.3,wz],[wx+1.37,wy+2.3,wz],.1,plank);
  tube([[wx,wy+2.3,wz],[wx-.07,wy+1.9,wz],[wx+.08,wy+.78,wz]],.019,m.rope);
  solid(wx,wz,1.78,1.78,wy,.83);register(water,'well',wx,wy+.8,wz,1.0);
  signpost(wx+2.6,wz+2.05,'BRUNNEN');
  sheet('cable',wx+1.26,wy+.88,wz+.60,.42);
  box(wx+1.26,wy+.43,wz+.60,.47,.86,.48,plank,false);

  const [vx,vz]=sites.cave,vy=height(vx,vz);
  const front=vz+5.25,back=vz-10.0,len=front-back;
  const rockWave=(i,k)=>.59*Math.sin(i*.66+k*.74)+.33*Math.sin(k*1.12-i*.48)+.22*Math.cos(i*.47+k*1.63);
  const xC=j=>vx+.53*Math.sin(j*.37);
  function caveShell(){
    const pos=[],uv=[],idx=[],rows=28,cols=28;
    for(let j=0;j<=rows;j++){
      const depth=j/rows*len,z=front-depth;
      const width=2.28+.32*Math.sin(j*.33)+.45*Math.exp(-j*.32);
      for(let i=0;i<=cols;i++){
        const phi=i/cols*Math.PI,radius=1+.057*rockWave(i,j)+.034*Math.sin(j*.36+i*.51);
        pos.push(xC(depth)+Math.cos(phi)*width*radius,vy-.11+Math.sin(phi)*(3.48+.38*Math.cos(j*.32))*radius,z+.035*rockWave(i,j));
        uv.push(i*.185,j*.21);
      }
    }
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const a=i*(cols+1)+j,b=a+cols+1;idx.push(a,a+1,b,b,a+1,b+1);
    }
    const model=new T.BufferGeometry();
    model.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    model.setAttribute('uv',new T.Float32BufferAttribute(uv,2));model.setIndex(idx);model.computeVertexNormals();
    const rockMat=stone.clone();rockMat.side=T.DoubleSide;rockMat.envMapIntensity=.03;rockMat.normalScale.setScalar(.43);rockMat.roughness=1;
    const shell=mesh(model,rockMat);shell.castShadow=true;
    for(let d=0;d<len;d+=.6){
      const zz=front-d,xx=xC(d),j=d/len*rows;
      const width=2.28+.32*Math.sin(j*.33)+.45*Math.exp(-j*.32);
      for(const s of [-1,1])solid(xx+s*(width+.5),zz,1.49,.72,vy-.2,4.0);
    }
    const caveFloor=new T.PlaneGeometry(5.4,len,12,32);
    caveFloor.rotateX(-Math.PI/2);
    const points=caveFloor.attributes.position,texCoords=caveFloor.attributes.uv;
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),z=points.getZ(i),t=(z+len/2)/len;
      points.setY(i,.035+.036*Math.sin(x*2.7+z*2.66)*Math.sin(z*1.82));
      texCoords.setXY(i,x*.37,z*.37);
      if(t>.92)points.setY(i,-.045+(1-t)*.50);
    }
    caveFloor.computeVertexNormals();
    const caveGround=rockMat.clone();caveGround.color.set('#80765f');
    mesh(caveFloor,caveGround,vx,vy,back+len/2).castShadow=false;
    const cap=objectAt('boulder',vx,vy-.64,back-1.5,[6.8,4.45,3.3],1.27);
    if(cap)cap.castShadow=true;
    solid(vx,back-.1,7,.7,vy,4);
  }
  caveShell();
  function weatheredRock(x,y,z,sx,sy,sz,a){
    const geometry=new T.SphereGeometry(1,38,27);
    const p=geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const ux=p.getX(i),uy=p.getY(i),uz=p.getZ(i);
      const n=.10*Math.sin(ux*6.2+uz*6.9)*Math.cos(uy*7.9+uz*4.6)+.047*Math.sin(ux*15.3+uy*10.)*Math.cos(uz*9.1);
      const width=1+n+.11*Math.cos(uz*3.9-uy*3.3);
      p.setXYZ(i,ux*width*sx*.5,(uy*(1+n)+1)*sy*.5,uz*width*sz*.5);
    }
    geometry.computeVertexNormals();
    const rockMat=stone.clone();rockMat.roughness=1;rockMat.envMapIntensity=.2;
    const o=mesh(geometry,rockMat,x,y,z);o.rotation.y=a;
  }
  for(const [x,z,sy,sx,sz,a] of [
    [-4,3.7,4.8,4.7,4.8,.4],[4.4,3.55,5.12,5.2,4.8,3.1],[-4.7,-1.7,5.6,6.5,6.1,5],
    [5.4,-2,6.1,5.7,5.8,2],[-5.7,-7,4.6,6.5,6.0,6],[5.3,-7,5.1,5.6,6.6,.7],
    [-2.7,.3,2.7,6.5,5.3,1.3],[2.5,-3.3,3.1,7,6.5,3.7],[-1.3,-6,3.0,6.55,5.2,5],
    [-4.7,7,1.9,2.8,2.2,1.6],[5.5,7.2,1.7,2.4,2.7,1]
  ]){
    const raised=sy<3.2&&z<1;
    const xx=vx+x+(raised?0:Math.sign(x)*.48), yy=raised?vy+3.0:height(vx+x,vz+z)-sy*.19;
    if(z<0||sy>4.5)weatheredRock(xx,yy,vz+z,sx*1.17,sy,sz,a);
    else objectAt('boulder',xx,yy,vz+z,[sx,sy,sz],a);
    if(!raised)solid(vx+x,vz+z,2.1,3.8,vy-.25,4.8);
  }
  board('FELSSTOLLEN',vx,vy+2.66,front+.23,{width:2.11,front:'#423f35'});
  const plinth=mesh(new T.CylinderGeometry(.57,.76,1.03,15),stone,vx-.73,vy+.515,vz-2.95);
  solid(vx-.73,vz-2.95,1.05,.96,vy,1.02);
  register(plinth,'stone',vx-.73,vy+1.05,vz-2.95,.68);
  board('I · STEINTAFEL',vx-.73,vy+.95,vz-2.32,{width:.94,front:'#4b493c'});
  const wallSconce=new T.PointLight('#d99e58',1.8,5.6,2);wallSconce.position.set(vx+1.52,vy+1.8,front-.9);scene.add(wallSconce);
  const cache=crate(vx+.68,vy,vz-7.60,.91,m.stone);
  register(cache,'cache',vx+.68,vy+.55,vz-7.6,.59);
  board('II · STEINFACH',vx+.68,vy+.73,vz-7.23,{width:.95,front:'#443b32'});

  const [rx,rz]=sites.relay,ry=height(rx,rz);
  signpost(rx-2.2,rz+2.2,'RELAIS');
  const panel=box(rx,ry+1.16,rz,1.15,.94,.46,green,true);
  box(rx,ry+.54,rz,.25,1.07,.27,m.steel,true);
  for(let i=0;i<3;i++){
    const u=rx-.36+i*.35;
    tube([[u,ry+.82,rz+.253],[u,ry+.63,rz+.37],[u+.09,ry+.44,rz+.28],[rx,ry+.11,rz+.16]],.024,[m.ruby,m.paint,m.dark][i]);
    box(u,ry+1.28,rz+.25,.13,.077,.034,i===1?m.paint:light);
  }
  register(panel,'relay',rx,ry+1.17,rz+.21,.77);

  const [fx,fz]=sites.radio,fy=height(fx,fz);
  const [lx,lz]=sites.landing,ly=height(lx,lz);
  box(fx,fy+.11,fz,9.25,.22,7.5,deck);
  platforms.push({x:fx,z:fz,w:9.25,d:7.5,y:fy+.22});
  for(const a of [-1,1])for(const b of [-1,1]){
    const x=fx+a*4.20,z=fz+b*3.30;
    pole([x,fy,z],[x,fy+3.25,z],.11,m.steel);
  }
  for(let j=0;j<16;j++){
    const z=fz-3.59+j*.46;
    const strip=box(fx,fy+3.33+(z-fz)*-.085,z,9.66,.08,.51,j%7===0?m.rust:m.roof);
    strip.rotation.x=.085;
  }
  for(let i=0;i<7;i++){
    box(fx,fy+.43+i*.31,fz-3.40,8.52,.23,.11,i%2?m.wood:m.roof);
  }
  solid(fx,fz-3.43,8.45,.16,fy,3);
  board('FUNKSTATION 07',fx,fy+2.85,fz+3.41,{width:2.65});
  const p=box(fx-2.85,fy+1.07,fz-.75,1.08,1.36,.63,green,true);
  box(fx-2.85,fy+1.27,fz-.405,.62,.40,.025,m.dark);
  for(let i=0;i<3;i++)box(fx-3.03+i*.18,fy+1.27,fz-.38,.055,.069,.026,i===1?m.ruby:m.paint);
  register(p,'power',fx-2.85,fy+1.17,fz-.44,.69);
  const ax=fx+3.44,az=fz-.87;
  for(const offs of [-.31,.31]){
    pole([ax+offs,fy+.24,az-.24],[ax+offs*.47,fy+8.1,az],.041,m.steel);
    pole([ax+offs,fy+.24,az+.31],[ax+offs*.47,fy+8.1,az],.041,m.steel);
  }
  for(let i=0;i<10;i++){
    const y=fy+.4+i*.73;
    pole([ax-.28,y,az+.16],[ax+.26,y+.69,az+.16],.029,m.steel);
    pole([ax+.27,y,az+.16],[ax-.25,y+.69,az+.16],.028,m.steel);
  }
  tube([[ax,fy+7.82,az],[ax+.22,fy+6.6,az+.54],[ax+.07,fy+2.0,az+.47],[ax,fy+1.18,az+.42]],.034,m.rope);
  const base=box(ax,fy+.65,az,1.04,.87,.82,green,true);
  register(base,'mast',ax,fy+1.02,az+.33,.78);
  const fitted=new T.Group();scene.add(fitted);fitted.visible=false;
  pole([ax,fy+8,az],[ax,fy+10.2,az],.038,m.steel,fitted);
  for(let i=0;i<4;i++) pole([ax-1.13+i*.16,fy+9.04+i*.28,az],[ax+1.14-i*.16,fy+9.04+i*.28,az],.025,m.steel,fitted);
  table(fx,fy+.22,fz-1.6,2.5,1.0);
  const radio=box(fx,fy+1.34,fz-1.55,1.59,.48,.67,m.dark);
  box(fx-.24,fy+1.37,fz-1.202,.72,.23,.028,m.glass);
  for(let i=0;i<4;i++)box(fx-.5+i*.14,fy+1.39,fz-1.18,.066,.08,.02,light);
  for(let i=0;i<2;i++){
    const knob=cylinder(fx+.38+i*.2,fy+1.34,fz-1.17,.085,.085,.069,m.steel);knob.rotation.x=Math.PI/2;
  }
  register(radio,'radio',fx,fy+1.36,fz-1.14,.79);
  sheet('handbook',fx-.95,fy+1.14,fz-1.56,.36);
  sheet('plate',fx+.97,fy+1.14,fz-1.54,.34);

  const circle=mesh(new T.RingGeometry(3.55,3.66,64),makeMat('#f5dec0'),lx,ly+.033,lz);
  circle.rotation.x=-Math.PI/2;circle.castShadow=false;
  for(const s of [-1,1])box(lx+s*.65,ly+.038,lz,.16,.031,2.60,white);
  box(lx,ly+.038,lz,1.41,.03,.18,white);
  const lamps=[];
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
    const x=lx+Math.sin(a)*3.76,z=lz+Math.cos(a)*3.76, y=height(x,z);
    cylinder(x,y+.10,z,.10,.16,.20,m.dark);
    lamps.push(cylinder(x,y+.24,z,.095,.095,.11,m.paint.clone()));
  }
  const heliRoot=group(lx,ly+20,lz-85);
  const airframe=objectAt('helicopter',0,0,0,3.55,0);
  let rotor=null;
  if(airframe){
    heliRoot.add(airframe);
    const pivot=airframe.children[0], bodyMesh=pivot.children[0];
    const original=bodyMesh.geometry, positions=original.attributes.position;
    const frameIndices=[],spinning=[];
    const source=original.index.array;
    for(let i=0;i<source.length;i+=3){
      const ids=[source[i],source[i+1],source[i+2]];
      const x=ids.reduce((sum,id)=>sum+positions.getX(id),0)/3;
      const y=ids.reduce((sum,id)=>sum+positions.getY(id),0)/3;
      const z=ids.reduce((sum,id)=>sum+positions.getZ(id),0)/3;
      const blade=y>.238&&y<.273&&(z>-.72||Math.abs(x)>.105)&&Math.hypot(x,z+.04)>.066;
      (blade?spinning:frameIndices).push(...ids);
    }
    const bodyGeometry=new T.BufferGeometry(),rotorGeometry=new T.BufferGeometry();
    for(const [name,value] of Object.entries(original.attributes)){
      bodyGeometry.setAttribute(name,value);rotorGeometry.setAttribute(name,value);
    }
    bodyGeometry.setIndex(frameIndices);rotorGeometry.setIndex(spinning);
    bodyMesh.geometry=bodyGeometry;
    rotor=new T.Group();rotor.position.z=-.04;pivot.add(rotor);
    mesh(rotorGeometry,bodyMesh.material,0,0,.04,rotor).castShadow=false;
    const beacon=new T.PointLight('#feb050',2.4,8.5,2);
    beacon.position.set(0,.15,.61);pivot.add(beacon);
  }
  heliRoot.visible=false;
  function finale(t){
    heliRoot.visible=true;
    if(rotor)rotor.rotation.y=t*31;
    const u=T.MathUtils.smoothstep(t,0,14), lift=T.MathUtils.smoothstep(t,12,17);
    heliRoot.position.set(lx-35*(1-u),ly+.26+24*(1-u)+Math.sin(t*7)*.035*(1-lift),lz-78*(1-u));
    heliRoot.rotation.set(.07*(1-u),.48-(u*.67)+Math.sin(t*1.2)*.032*(1-u),-.18*(1-u));
    for(let i=0;i<lamps.length;i++)lamps[i].material.emissive.set(Math.sin(t*9-i)>0?'#d97519':'#230e00');
  }
  return {props,fitted,finale,landing:new T.Vector3(lx,ly,lz)};
}

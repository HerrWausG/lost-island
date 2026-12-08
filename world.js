import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {RGBELoader} from './vendor/RGBELoader.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';

export const sites = {
  beach:[0,51], wreck:[-11,49], dig:[18,49], fork:[1,29],
  hut:[-25,18], well:[-33,-10], cave:[25,8], relay:[32,-13],
  radio:[1,-46], landing:[2,-36]
};
export const routes = [
  [[0,52],[-2,42],[1,29],[-1,13],[5,-5],[-5,-20],[2,-34],[1,-46]],
  [[1,29],[-11,25],[-25,22],[-32,9],[-32,-11],[-20,-21],[-5,-20]],
  [[-1,13],[10,12],[25,12],[31,5],[35,-7],[32,-13],[21,-21],[2,-34]],
  [[-11,49],[0,52],[18,49]]
];
const flat = [['hut',5,5],['well',3,3],['cave',5,10],['radio',6,5],['landing',8,6],['relay',4,4]];
const clamp=T.MathUtils.clamp;
const smooth=T.MathUtils.smoothstep;
export function edge(x,z){
  const u=x/62,v=z/68,a=Math.atan2(v,u);
  return Math.hypot(u,v)-1-.052*Math.sin(3*a+.4)-.041*Math.sin(5*a-1)-.024*Math.sin(9*a)+.155*Math.exp(-((x+30)**2+(z-58)**2)/220);
}
export function pathDistance(x,z){
  let min=120;
  for(const path of routes) for(let j=1;j<path.length;j++){
    const [a,b]=path[j-1], [c,d]=path[j], dx=c-a,dz=d-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
    min=Math.min(min,(x-a-dx*t)**2+(z-b-dz*t)**2);
  }
  return Math.sqrt(min);
}
function natural(x,z){
  const e=edge(x,z);
  const inland=1-smooth(e,-.48,.01);
  return -.06-e*7.5+inland*(Math.sin(x*.15+Math.cos(z*.13))*1.07+Math.sin(z*.19-x*.07)*.67+
    6.4*Math.exp(-((x+15)**2+(z+35)**2)/410)+
    4.1*Math.exp(-((x-37)**2+(z-18)**2)/365)+.14*Math.sin(x*.71+z*.55));
}
export function height(x,z){
  let y=natural(x,z);
  for (const [k,w,d] of flat){
    const [a,b]=sites[k],f=smooth(Math.max(Math.abs(x-a)-w,Math.abs(z-b)-d),0,6);
    y=T.MathUtils.lerp(natural(a,b),y,f);
  }
  return y;
}
export function island(root,{preview=false,low=false}={}){
  const scene=new T.Scene(), skyColor=new T.Color('#b4c9c4');
  scene.fog=new T.FogExp2(skyColor,.009);
  const camera=new T.PerspectiveCamera(67,innerWidth/innerHeight,.085,690);
  camera.rotation.order='YXZ';
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.domElement.id='world';
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.02;
  root.prepend(renderer.domElement);
  const sunDir=new T.Vector3(-.61,.62,.47).normalize();
  const sun=new T.DirectionalLight('#fff0d6',2.45);
  sun.position.copy(sunDir).multiplyScalar(110);
  sun.castShadow=true;
  sun.shadow.bias=-.00015;sun.shadow.normalBias=.016;
  sun.shadow.camera.near=10;sun.shadow.camera.far=215;
  Object.assign(sun.shadow.camera,{left:-76,right:76,top:76,bottom:-76});
  const hemi=new T.HemisphereLight('#d5eaff','#545342',1.42);
  scene.add(sun,hemi);
  const clock={value:0}, caveShade={value:0};
  const geometry=new T.SphereGeometry(590,36,22);
  const cloudGLSL=`
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    float fb(vec2 p){return .54*noise2(p)+.25*noise2(p*2.08)+.13*noise2(p*4.17)+.08*noise2(p*8.3);}
    vec3 atmos(vec3 d,vec3 sunDir){float h=max(d.y,0.);float g=max(dot(d,sunDir),0.);
      vec3 c=mix(vec3(.57,.74,.80),vec3(.075,.32,.60),pow(h,.49));
      c+=vec3(.95,.62,.31)*(.29*pow(g,18.)+.86*pow(g,170.)+8.*pow(g,4200.));return c;}
  `;
  const sky=new T.Mesh(geometry,new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{sunDir:{value:sunDir}},
    vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 sunDir; varying vec3 v;${cloudGLSL}
      void main(){vec3 d=normalize(v);vec3 c=atmos(d,sunDir);
        vec2 p=d.xz/(max(d.y,0.)+.19)*2.1+vec2(13.4,8.);
        float n=fb(p), light=fb(p+vec2(-.14,-.12));
        float a=smoothstep(.48,.68,n)*smoothstep(.015,.25,d.y);
        c=mix(c,mix(vec3(.53,.63,.66),vec3(1.,.94,.83),smoothstep(.35,.68,light))*1.23,a*.94);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder=-5;scene.add(sky);
  const textures=new T.TextureLoader(), models=new GLTFLoader(), assets={};
  const solids=[], interactables=[], platforms=[], modelBatches=new Map();
  let seed=812633;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const sandFallback='#ad9773', forestFallback='#676749';
  const modelFiles={
    palm:'palm.glb', coconut:'tropical-coconut-palm.glb',
    fern:'fern_02/fern_02_1k.gltf', bush:'jungle-understory.glb', sapling:'jungle-sapling.glb', grass:'island-grass.glb', broadleaf:'calathea.glb', canopy:'island-canopy.glb', shrub:'shrub.glb', treeRoots:'tree-roots.glb', pebbles:'beach-pebbles.glb', furnish:'island-hut-furnishings.glb',
    rock:'coastal-rock.glb', boulder:'boulder_01/boulder_01_1k.gltf',
    moss:'moss-rocks.glb', roots:'roots.glb',
    boat:'wooden-rowboat.glb', helicopter:'coast-guard-rescue-helicopter.glb'
  };
  function renderSettings(compact){
    renderer.setPixelRatio(compact?1:Math.min(devicePixelRatio,1.5));
    renderer.setSize(innerWidth,innerHeight);
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    sun.shadow.map?.dispose();sun.shadow.map=null;
    sun.shadow.mapSize.setScalar(compact?1024:2048);
    renderer.shadowMap.needsUpdate=true;
  }
  renderSettings(low);
  const makeMat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.84,envMapIntensity:.22,...options});
  const mats={
    wood:makeMat('#b0a18a'), steel:makeMat('#526565',{metalness:.65}),
    dark:makeMat('#222924'), roof:makeMat('#625848',{metalness:.35}),
    rope:makeMat('#ae9070'), paper:makeMat('#e6cd91'), rust:makeMat('#6e4832',{metalness:.38}),
    stone:makeMat('#8b8b77'), paint:makeMat('#df9a39'), ruby:makeMat('#842c21',{metalness:.36}),
    glass:makeMat('#508284',{metalness:.65,roughness:.23}), leaf:makeMat('#40582b')
  };
  function texture(path,color){
    return textures.loadAsync('./assets/'+path).then(t=>{
      t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
      t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
    });
  }
  const failures=[];
  async function load(){
    const needed=preview?['palm','coconut','fern','bush','sapling','grass','broadleaf','shrub','pebbles','rock','boulder','roots','boat']:Object.keys(modelFiles);
    const jobs=needed.map(async key=>{
      try{
        const {scene:model}=await models.loadAsync('./assets/'+modelFiles[key]);
        model.updateMatrixWorld(true);
        const box=new T.Box3().setFromObject(model),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
        if(!Number.isFinite(box.min.y)||size.y<.0001)throw Error('Leeres Modell');
        const parts=[];
        model.traverse(o=>{if(o.isMesh){
          const material=o.material;
          for(const m of [material].flat())m.envMapIntensity=['rock','moss','boulder','canopy'].includes(key)?.30:.38;
          if(['palm','coconut','fern','bush','sapling','grass'].includes(key)){
            for(const m of [material].flat()){
              m.side=T.DoubleSide;
              if(m.transparent){m.alphaTest=.48;m.transparent=false;}
            }
          }
          parts.push({name:o.name,geometry:o.geometry,material,matrix:o.matrixWorld.clone()});
        }});
        assets[key]={parts,offset:new T.Vector3(-center.x,-box.min.y,-center.z),size};
      }catch(e){failures.push(key);console.error(modelFiles[key],e);}
    });
    const mapFiles={sand:'coast_sand_02',soil:'forest_floor',wood:'wood_planks_grey',stone:'mossy_sandstone',bark:'palm_tree_bark'};
    for(const [key,name] of Object.entries(mapFiles)){
      jobs.push((async()=>{
        for(const [kind,color] of [['diff',true],['nor_gl',false]]){
          try{assets[key+kind]=await texture(name+'_'+kind+'.jpg',color);}catch(e){failures.push(name+'_'+kind);}
        }
      })());
    }
    jobs.push(new RGBELoader().loadAsync('./assets/daylight.hdr').then(hdr=>{
      hdr.mapping=T.EquirectangularReflectionMapping;
      const generator=new T.PMREMGenerator(renderer);
      const environment=generator.fromEquirectangular(hdr);
      scene.environment=environment.texture;
      hdr.dispose();generator.dispose();
    }).catch(()=>failures.push('daylight.hdr')));
    await Promise.all(jobs);
    if(assets.palm&&assets.barkdiff){
      const trunk=assets.palm.parts.find(p=>/trunk/i.test(p.name));
      if(trunk){
        const {material,geometry}=trunk,uv=geometry.attributes.uv;
        if(uv)for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*1.0,uv.getY(i)*3.1);
        material.map=assets.barkdiff;material.normalMap=assets.barknor_gl;
        material.color.set('#cec4a6');material.normalScale.setScalar(.68);
      }
    }
    for(const k of ['wood','stone']){
      if(assets[k+'diff']){mats[k].map=assets[k+'diff'];mats[k].color.set(k==='wood'?'#d2c3ad':'#c6c6b7');}
      mats[k].normalMap=assets[k+'nor_gl']??null;mats[k].normalScale.setScalar(.64);
    }
    terrain();ocean();decorate();if(!preview)shafts();
  }
  function terrain(){
    const geo=new T.PlaneGeometry(178,178,180,180);geo.rotateX(-Math.PI/2);
    const p=geo.attributes.position,uv=geo.attributes.uv;const weights=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),e=edge(x,z);
      p.setY(i,height(x,z));uv.setXY(i,x*.37,z*.37);
      const n=.023*Math.sin(x*.9+z*.73)+.038*Math.sin(z*.29-x*.39);
      const path=(1-smooth(pathDistance(x,z)+n*12,.72,2.55))*.78;
      const dunes=smooth(-z, -51,-33);
      weights.push((1-smooth(e+n,-.29,-.16))*(1-path)*dunes);
    }
    geo.computeVertexNormals();geo.setAttribute('soilAmount',new T.Float32BufferAttribute(weights,1));
    const surface=makeMat('#ffffff',{map:assets.sanddiff,normalMap:assets.sandnor_gl});
    surface.normalScale.setScalar(.42);
    surface.onBeforeCompile=s=>{
      s.uniforms.soil={value:assets.soildiff??assets.sanddiff};
      s.uniforms.soilNormal={value:assets.soilnor_gl??assets.sandnor_gl};
      s.vertexShader='attribute float soilAmount; varying float vSoil; varying vec3 vGround;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSoil=soilAmount;vGround=position;');
      s.fragmentShader='uniform sampler2D soil;uniform sampler2D soilNormal;varying float vSoil;varying vec3 vGround;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 earth=texture2D(soil,vGround.xz*.31).rgb;
        float mottling=sin(vGround.x*.54+cos(vGround.z*.25))*sin(vGround.z*.35);
        diffuseColor.rgb=mix(diffuseColor.rgb,earth*vec3(.64,.74,.50),vSoil);
        diffuseColor.rgb*= (1.+mottling*.13)*mix(.66,1.,smoothstep(-.2,.98,vGround.y));`)
        .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        #ifdef USE_NORMALMAP_TANGENTSPACE
          vec3 ns=texture2D(soilNormal,vGround.xz*.31).xyz*2.-1.;
          normal=normalize(mix(normal,tbn*vec3(ns.xy*.52,ns.z),vSoil));
        #endif`);
    };
    if(!assets.sanddiff)surface.color.set(sandFallback);
    mesh(geo,surface,0,0,0).castShadow=false;
  }
  function ocean(){
    const geo=new T.PlaneGeometry(1100,1100,210,210);geo.rotateX(-Math.PI/2);
    const water=new T.ShaderMaterial({
      uniforms:{time:clock,sunDir:{value:sunDir}},
      vertexShader:`uniform float time;varying vec3 vW;
        void main(){vec3 p=position;p.y+=.10*sin(p.x*.44+p.z*.31-time*1.25)+.075*sin(p.z*.73+p.x*.2-time*.88);
          vW=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:`varying vec3 vW;uniform float time;uniform vec3 sunDir;${cloudGLSL}
        void main(){vec2 p=vW.xz;vec2 m=p/vec2(62.,68.);float a=atan(m.y,m.x);
          float e=length(m)-1.-.052*sin(3.*a+.4)-.041*sin(5.*a-1.)-.024*sin(9.*a);
          e+=.155*exp(-dot(p-vec2(-30.,58.),p-vec2(-30.,58.))/220.);
          float depth=max(0.,e*61.);vec3 view=normalize(cameraPosition-vW);
          float dist=length(cameraPosition-vW), f=1.-smoothstep(70.,215.,dist);
          float s=time;
          float ripple=fb(p*.42+vec2(s*.09,-s*.13));
          float d1=cos(dot(p,vec2(.55,.38))-s*1.4), d2=cos(dot(p,vec2(-.38,.83))-s*1.2);
          float d3=cos(dot(p,vec2(2.6,-1.7))+s*2.1+ripple*4.2);
          vec3 n=normalize(vec3(-.12*d1+.074*d2+.05*d3*f,1.,-.12*d2-.05*d1+.045*cos(p.y*3.4-s*2.+ripple*3.)*f));
          vec3 refl=reflect(-view,n);
          vec3 reflection=atmos(refl,sunDir);
          float fres=.055+.68*pow(1.-clamp(dot(n,view),0.,1.),4.7);
          vec3 base=mix(vec3(.17,.53,.42),vec3(.008,.11,.165),smoothstep(0.,21.,depth));
          base*=.88+.20*ripple+(1.-smoothstep(0.,9.,depth))*.25*pow(ripple+.21,2.);
          vec3 c=mix(base,reflection,fres);
          float spec=pow(max(dot(normalize(view+sunDir),n),0.),130.);
          c+=vec3(1.0,.77,.46)*spec*1.25;
          float wave=sin(e*166.+s*1.92+fb(p*.16)*3.2);
          float foam=(smoothstep(.72,.99,wave)*(1.-smoothstep(0.,.065,abs(e-.014)))*
            smoothstep(.28,.62,fb(p*1.05+vec2(s*.13,s*.07)))+
            (1.-smoothstep(.001,.013,abs(e+.006+sin(s*1.4+ripple*3.)*.006)))*.73);
          c=mix(c,vec3(.77,.91,.86),clamp(foam,0.,.87));
          c=mix(c,vec3(.58,.71,.74),smoothstep(110.,550.,dist)*.75);
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const o=mesh(geo,water,0,0,0);o.receiveShadow=o.castShadow=false;
  }
  function shafts(){
    const poses=[[-20,18],[-13,35],[4,24],[12,9],[-30,-1],[24,-9],[-14,-15],[-1,-23],[20,-26]];
    for(let i=0;i<poses.length;i++){
      const [x,z]=poses[i],y=height(x,z);
      const bottom=new T.Vector3(x,y+.35,z);
      const top=bottom.clone().addScaledVector(sunDir,9.5+i%3);
      const center=top.clone().lerp(bottom,.5);
      const g=new T.PlaneGeometry(1.48+i%3*.35,top.distanceTo(bottom),1,1);
      const material=new T.ShaderMaterial({
        uniforms:{time:clock},transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
        vertexShader:`varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`uniform float time;varying vec2 vUV;
        void main(){float v=sin(vUV.y*3.14159);
          float drift=sin(time*.39+vUV.y*2.7)*.055;
          float d=abs(vUV.x-.5+drift);
          float a=pow(max(0.,1.-d*2.),3.)*pow(max(0.,v),.9)*.081;
          gl_FragColor=vec4(.95,.83,.62,a);}`
      });
      const ray=mesh(g,material,center.x,center.y,center.z);
      ray.castShadow=ray.receiveShadow=false;
      ray.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),top.sub(bottom).normalize());
      ray.rotateY(i*1.72);
    }
  }
  function mesh(g,m,x=0,y=0,z=0,parent=scene){
    const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;
  }
  function solid(x,z,w,d,y=-100,h=200){
    const entry={x,z,w,d,y,h};solids.push(entry);return entry;
  }
  function box(x,y,z,w,h,d,m,collide=false,parent=scene){
    if(collide)solid(x,z,w,d,y-h/2,h);
    return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent);
  }
  function tube(points,radii,material,parent=scene){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const o=mesh(new T.TubeGeometry(path,Math.max(14,points.length*5),radii,7,false),material,0,0,0,parent);
    return o;
  }
  function cylinder(x,y,z,rt,rb,h,m,parent=scene,sides=14){
    return mesh(new T.CylinderGeometry(rt,rb,h,sides),m,x,y,z,parent);
  }
  function pole(a,b,r,m,parent=scene){
    const start=new T.Vector3(...a),end=new T.Vector3(...b),p=start.clone().lerp(end,.5);
    const o=cylinder(p.x,p.y,p.z,r*.94,r,start.distanceTo(end),m,parent,9);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize());return o;
  }
  function objectAt(key,x,y,z,s=1,yaw=0,opt={}){
    const a=assets[key];if(!a)return null;
    const group=new T.Group();
    group.position.set(x,y,z);group.rotation.y=yaw;
    const sy=typeof s==='number'?s:s[1],sx=typeof s==='number'?s:s[0],sz=typeof s==='number'?s:s[2];
    group.scale.set(sx/a.size.y,sy/a.size.y,sz/a.size.y);
    const pivot=new T.Group();pivot.position.copy(a.offset);group.add(pivot);
    for(const part of a.parts){
      const o=mesh(part.geometry,part.material,0,0,0,pivot);
      o.matrixAutoUpdate=false;o.matrix.copy(part.matrix);o.castShadow=opt.shadow!==false;
    }
    scene.add(group);return group;
  }
  function plant(key,x,y,z,s,yaw,stretch=1){
    const a=assets[key];if(!a)return;
    const group=new T.Object3D();group.position.set(x,y,z);group.rotation.y=yaw;
    group.scale.set(s/a.size.y*stretch,s/a.size.y,s/a.size.y*stretch);group.updateMatrix();
    group.matrix.multiply(new T.Matrix4().makeTranslation(...a.offset.toArray()));
    const chunk=key+':'+Math.floor(x/24)+':'+Math.floor(z/24);
    if(!modelBatches.has(chunk))modelBatches.set(chunk,{key,transforms:[]});
    modelBatches.get(chunk).transforms.push(group.matrix);
  }
  function commitPlants(){
    const moving=new Map();
    for(const {key,transforms} of modelBatches.values()) for(const part of assets[key].parts){
      const animated=['fern','grass','bush','palm','broadleaf'].includes(key);
      if(animated&&!moving.has(part.material)){
        const asset=assets[key];const leafMat=part.material.clone();
        const bend=key==='palm'?.019:.033;
        const lo=part.geometry.boundingBox??(part.geometry.computeBoundingBox(),part.geometry.boundingBox);
        const [start,end]=[lo.min.y,lo.max.y];
        leafMat.onBeforeCompile=shader=>{
          shader.uniforms.windTime=clock;
          shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
            #include <begin_vertex>
            #ifdef USE_INSTANCING
            float windHeight=clamp((position.y - (${start.toFixed(5)}))/${Math.max(.05,end-start).toFixed(5)},0.,1.);
            vec2 seed=instanceMatrix[3].xz;
            transformed.x+=sin(windTime*1.75+seed.x*.17+seed.y*.2)*windHeight*windHeight*${bend};
            #endif
          `);
        };
        leafMat.customProgramCacheKey=()=>key+':'+start+':'+end;
        moving.set(part.material,leafMat);
      }
      const o=new T.InstancedMesh(part.geometry,moving.get(part.material)??part.material,transforms.length);
      transforms.forEach((g,i)=>o.setMatrixAt(i,g.clone().multiply(part.matrix)));
      o.castShadow=['palm','coconut','rock','boulder','moss','canopy','broadleaf'].includes(key);o.receiveShadow=true;
      o.computeBoundingSphere();scene.add(o);
    }
  }
  function decorate(){
    const reserved=(x,z)=>Object.entries(sites).some(([k,p])=>Math.hypot(x-p[0],z-p[1])<
      ({hut:8,well:4,cave:11,radio:10,landing:10,relay:5,wreck:5,dig:3,beach:3,fork:2}[k]));
    function palm(x,z,s,yaw,kind='palm'){
      plant(assets[kind]?kind:'palm',x,height(x,z)-.06,z,s,yaw);
      solid(x,z,.64,.64);
    }
    for(const [x,z,s,a] of [[-5,47,8,2],[-12,41,10,5],[10,46,9,1],[16,39,11,3],[6,33,12,2],[-7,32,12,0],[-18,34,10,1],[22,31,9,6],[1,39,8,5]]){
      palm(x,z,s,a,a%2?'coconut':'palm');
    }
    for(let i=0;i<(preview?88:420);i++){
      const x=(rnd()-.5)*(preview?64:121), z=preview?26+rnd()*31:(rnd()-.5)*133;
      const e=edge(x,z),d=pathDistance(x,z), y=height(x,z);
      if(e>-.115||reserved(x,z)||d<2.1)continue;
      if(rnd()<.42){
        if(!solids.some(b=>Math.hypot(b.x-x,b.z-z)<2.9)){
          palm(x,z,7+rnd()*7,rnd()*6.28,rnd()<.36?'coconut':'palm');
          if(e<-.24&&rnd()<.25)plant('roots',x+.6,y-.14,z+.4,.49,rnd()*6.28);
          if(e<-.24&&rnd()<.36)for(let k=0;k<3;k++){
            const a=rnd()*6.28,l=.65+rnd()*1.7,ex=x+Math.sin(a)*l,ez=z+Math.cos(a)*l;
            tube([[x,y+.39,z],[(x+ex)/2,y+.08,(z+ez)/2],[ex,height(ex,ez)-.06,ez]],.065,mats.wood);
          }
        }
      }else if(rnd()<.32&&d>3.9){
        const scale=.75+rnd()*1.9;
        plant(assets.moss&&rnd()<.55?'moss':assets.rock?'rock':'boulder',x,y-scale*.29,z,scale,rnd()*6.28);
        solid(x,z,scale*1.15,scale*.9);
      }
    }
    for(let i=0;i<(preview?210:1300);i++){
      const x=(rnd()-.5)*(preview?66:117),z=preview?23+rnd()*31:(rnd()-.5)*128;
      const d=pathDistance(x,z),e=edge(x,z);
      if(e>-.15||d<1.38||reserved(x,z)||(z>46&&rnd()<.59))continue;
      const a=rnd();
      const k=a<.15?'fern':a<.31?'broadleaf':a<.48?'bush':a<.54&&d>3&&z<33?'sapling':'grass';
      plant(k,x,height(x,z)-.035,z,.25+rnd()*(k==='sapling'?2.65:k==='grass'?.52:1.08),rnd()*6.28,.8+rnd()*.55);
    }
    for(const [x,z,s] of [[-25,47,3],[-27,46,2],[25,48,3.8],[29,46,4.7],[-34,40,4],[32,38,3],[17,53,1.5],[-16,52,1.4],[-14,45,.85],[8,43,.9]]){
      plant(assets.rock?'rock':'boulder',x,height(x,z)-s*.38,z,s,rnd()*6.28);
      solid(x,z,s*1.5,s);
    }
    for(const [x,z,h,a] of [[-5,46,.37,2],[4,48,.25,1],[-13,39,.33,1.9],[-7,55,.23,1.2],[-5,52,.16,.3],[-16,48,.26,2],[13,50,.29,.8],[18,46,.23,1.1],[23,53,.42,0]]){
      plant('pebbles',x,height(x,z)-h*.25,z,h,a);
    }
    for(const [x,z,h,a] of [[-4.9,37,1.34,2],[-13.8,43,1.62,1],[-3.4,48,.66,0],[12,39,1.22,1],[9,43,.86,.7],[-12.6,35,1.04,3]]){
      plant('broadleaf',x,height(x,z)-.06,z,h,a);
      plant('fern',x+.7,height(x+.7,z-.13)-.04,z-.13,h*.66,a+2);
    }
    if(!preview)for(const [x,z] of [[-8,20],[-13,17],[-17,20],[-25,12],[-20,10],[-5,17],[2,21],[4,16],[7,4],[12,7],[15,11],[-17,29],[-23,26],[-24,-5],[-31,-1],[-28,-9],[-21,-14],[-11,-18],[6,-10],[21,-16],[11,-31]]){
      for(let j=0;j<7;j++){
        const a=rnd()*Math.PI*2,l=.4+rnd()*3.05,k=j%3===0?'shrub':j%3===1?'fern':'broadleaf';
        const xx=x+Math.sin(a)*l,zz=z+Math.cos(a)*l;
        if(!reserved(xx,zz)&&pathDistance(xx,zz)>1.75)plant(k,xx,height(xx,zz)-.045,zz,.52+rnd()*1.24,a);
      }
    }
    if(!preview)for(const [x,z,h,a] of [[-10,15,12,3],[-26,9,11,1],[10,19,13,2],[-19,-7,14,.2],[-36,4,10,5],[16,-9,15,4],[12,-25,12,2],[-18,-35,11,2],[-10,-48,13,.4],[38,-23,10,5],[27,-32,13,1],[-39,-22,13,1]]){
      const y=height(x,z);
      plant('canopy',x,y-.65,z,h,a);
      solid(x,z,1.45,1.45);
      plant('treeRoots',x,y-.17,z,.62,a);
      for(let j=0;j<4;j++){
        const d=a+j*1.61,xx=x+Math.sin(d)*1.9,zz=z+Math.cos(d)*1.9;
        if(pathDistance(xx,zz)>1.5)plant(j%2?'shrub':'broadleaf',xx,height(xx,zz)-.08,zz,.84+(j%3)*.33,d);
      }
    }
    commitPlants();
  }
  function mark(o,id,label,x,y,z,radius=.55){
    interactables.push({o,id,label,point:new T.Vector3(x,y,z),radius});return o;
  }
  function stepY(x,z){return Math.max(height(x,z),...platforms.filter(p=>Math.abs(p.x-x)<p.w/2&&Math.abs(p.z-z)<p.d/2).map(p=>p.y));}
  function free(x,z,y=stepY(x,z)){
    return edge(x,z)<.025 && !solids.some(b=>y+1.54>b.y&&y+.29<b.y+b.h&&Math.abs(x-b.x)<b.w/2+.24&&Math.abs(z-b.z)<b.d/2+.24);
  }
  function mergeStatics(){
    const keep=new Set(interactables.map(item=>item.o));
    const groups=new Map();
    for(const obj of scene.children){
      if(!obj.isMesh||obj.isInstancedMesh||keep.has(obj)||obj.material.type!=='MeshStandardMaterial'||
        !obj.geometry.index||!['BoxGeometry','CylinderGeometry','TubeGeometry','SphereGeometry'].includes(obj.geometry.type))continue;
      const p=obj.position;
      const key=[obj.material.id,Math.floor(p.x/19),Math.floor(p.z/19),obj.castShadow,obj.receiveShadow].join(':');
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(obj);
    }
    for(const entries of groups.values()){
      if(entries.length<4)continue;
      const parts=entries.map(obj=>{
        obj.updateMatrix();
        return obj.geometry.clone().applyMatrix4(obj.matrix);
      });
      const merged=mergeGeometries(parts);
      parts.forEach(item=>item.dispose());
      if(!merged)continue;
      const first=entries[0],obj=mesh(merged,first.material);
      obj.castShadow=first.castShadow;obj.receiveShadow=first.receiveShadow;
      for(const entry of entries){entry.removeFromParent();entry.geometry.dispose();}
    }
  }
  function tick(t){
    clock.value=t;sky.position.copy(camera.position);
    sun.intensity=2.85-caveShade.value*2.68;hemi.intensity=1.5-caveShade.value*1.45;
    renderer.render(scene,camera);
  }
  return {scene,camera,renderer,sun,load,failures,assets,mats,renderSettings,mergeStatics,tick,caveShade,box,mesh,cylinder,pole,tube,objectAt,mark,solids,solid,interactables,platforms,stepY,free,makeMat};
}

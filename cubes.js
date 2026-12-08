import * as T from './vendor/three.module.js';
export function cubeViewer(renderer,canvas,grid,left,right){
  const scene=new T.Scene();
  scene.background=new T.Color('#142e2a');
  const camera=new T.PerspectiveCamera(42,1,.1,80);
  const model=new T.Group();scene.add(model);
  const origin=new T.Vector3(0,1.05,0);
  camera.position.set(6,5.3,7.5);camera.lookAt(origin);
  const g=new T.BoxGeometry(.94,.94,.94), edge=new T.EdgesGeometry(g);
  const palette=['#a6663d','#cb8f59','#e4bc83'].map(color=>new T.MeshStandardMaterial({color,roughness:.82}));
  const lines=new T.LineBasicMaterial({color:'#38261b'});
  for(const [z,row] of grid.entries())for(const [x,h] of row.entries())for(let y=0;y<h;y++){
    const block=new T.Mesh(g,palette[y%3]);
    block.position.set(x-(row.length-1)/2,y+.5,z-(grid.length-1)/2);
    block.add(new T.LineSegments(edge,lines));model.add(block);
  }
  const baseG=new T.BoxGeometry(grid[0].length+.65,.21,grid.length+.65);
  const baseM=new T.MeshStandardMaterial({color:'#5d6e5d'});
  const base=new T.Mesh(baseG,baseM);base.position.y=-.12;model.add(base);
  scene.add(new T.HemisphereLight('#fff0d6','#6a7c7e',2.4));
  const sun=new T.DirectionalLight('#fff1d2',2.25);sun.position.set(-5,8,7);scene.add(sun);
  const context=canvas.getContext('2d');
  const output=new T.WebGLRenderTarget(540,320,{colorSpace:T.SRGBColorSpace});
  const pixels=new Uint8Array(540*320*4);
  const frame=new ImageData(540,320);
  canvas.width=540;canvas.height=320;camera.aspect=540/320;camera.updateProjectionMatrix();
  function draw(){
    const prev=renderer.getRenderTarget();
    renderer.setRenderTarget(output);renderer.render(scene,camera);
    renderer.readRenderTargetPixels(output,0,0,540,320,pixels);
    renderer.setRenderTarget(prev);
    for(let j=0;j<320;j++)frame.data.set(pixels.subarray(j*2160,(j+1)*2160),(319-j)*2160);
    context.putImageData(frame,0,0);
  }
  let drag=null;
  canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(drag===null)return;model.rotation.y+=(e.clientX-drag)*.016;drag=e.clientX;draw();};
  canvas.onlostpointercapture=()=>drag=null;
  left.onclick=()=>{model.rotation.y-=Math.PI/6;draw();};
  right.onclick=()=>{model.rotation.y+=Math.PI/6;draw();};
  draw();
  return ()=>{output.dispose();g.dispose();edge.dispose();lines.dispose();baseG.dispose();baseM.dispose();palette.forEach(m=>m.dispose());};
}

import {
  ACESFilmicToneMapping, AdditiveBlending, AmbientLight, BoxGeometry, CanvasTexture, Color,
  CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  OrthographicCamera, PlaneGeometry, PointLight, Scene, Shape, ShapeGeometry, SphereGeometry,
  Sprite, SpriteMaterial, SRGBColorSpace, Vector3, Quaternion, WebGLRenderer, PCFSoftShadowMap,
} from 'three';
import { fetchStudioModel, parseStudioModel } from '../../scenes/studio-model.mjs';
import { createRig } from './studio-rig';
import { rotateWorld } from '../../scenes/reach.mjs';
import { standing } from './studio-choreography';
import { dressSophia } from './studio-wardrobe';
import { scribeFrame, scatter, random, FLOOR_SHEETS, LINES } from '../../scenes/writing-scribe/timeline.mjs';

const modelUrl = '/assets/characters/sophia/studio/sophia-v14.glb.gz';
const pageWidth = .122, pageLength = .157;
const deskY = .365, sheetY = deskY+.004;
const pageX = -.215, pageZ = .31;
const axis = new Vector3(0,1,0);
const vector = (x:number,y:number,z:number) => new Vector3(x,y,z);

function texture(width:number,height:number,draw:(g:CanvasRenderingContext2D)=>void) {
  const canvas = document.createElement('canvas');
  canvas.width=width; canvas.height=height;
  const g=canvas.getContext('2d')!;
  draw(g);
  const map=new CanvasTexture(canvas); map.colorSpace=SRGBColorSpace;
  return {canvas,g,map};
}

function woodTexture() {
  return texture(512,128,g=>{
    const rand=random(204);g.fillStyle='#50321e';g.fillRect(0,0,512,128);
    for(let y=0;y<128;y++){
      g.strokeStyle='rgba('+(rand()>.6?'187,122,62':'29,14,8')+','+(rand()*.19)+')';
      g.lineWidth=.6+rand()*1.5;g.beginPath();g.moveTo(0,y);
      for(let x=0;x<=512;x+=16)g.lineTo(x,y+Math.sin(x*.033+y*.29)*1.6);
      g.stroke();
    }
  }).map;
}

function parchment(seed:number) {
  return texture(256,320,g=>{
    const rand=random(seed);
    const gradient=g.createRadialGradient(128,158,35,128,158,185);
    gradient.addColorStop(0,'#e7cc96');gradient.addColorStop(.78,'#d6b57e');gradient.addColorStop(1,'#986438');
    g.fillStyle=gradient;g.fillRect(0,0,256,320);
    for(let i=0;i<1800;i++){
      g.fillStyle=rand()>.55?'rgba(102,63,23,.10)':'rgba(255,242,205,.14)';
      g.fillRect(rand()*256,rand()*320,.5+rand()*2,.6+rand()*1.4);
    }
    g.strokeStyle='#9c663c';g.lineWidth=1;g.strokeRect(13,13,230,294);
  });
}

function drawInk(g:CanvasRenderingContext2D,amount:number,seed=12) {
  const rand=random(seed);
  const lineY=(i:number)=>37+i*34;
  g.strokeStyle='#473020';g.lineWidth=2.25;g.lineCap='round';g.lineJoin='round';
  for(let l=0;l<LINES;l++){
    const progress=Math.max(0,Math.min(1,amount-l));
    const end=24+progress*207;
    // Each hand-written letter is a small connected, irregular group of strokes.
    let x=24;
    while(x<end){
      const step=6+rand()*8, h=3+rand()*8;
      g.beginPath();g.moveTo(x,lineY(l));
      g.lineTo(Math.min(end,x+2),lineY(l)-h);
      g.quadraticCurveTo(x+step*.6,lineY(l)-h*.6,Math.min(end,x+step*.7),lineY(l)+2);
      g.lineTo(Math.min(end,x+step),lineY(l)-rand()*4);g.stroke();
      x+=step+(rand()>.78?8:1.5);
    }
  }
}

export function mountWritingScribe() {
  const host=document.querySelector<HTMLElement>('[data-scribe]');
  const canvas=host?.querySelector<HTMLCanvasElement>('[data-scribe-canvas]');
  const toggle=host?.querySelector<HTMLButtonElement>('[data-scribe-toggle]');
  const poster=host?.querySelector<HTMLImageElement>('[data-scribe-poster]');
  if(!host || !canvas || !toggle || !poster) return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,started=false,disposed=false,paused=reduced.matches,raf=0,elapsed=1.8,last=0;
  let draw:(time:number)=>void=()=>{};
  let release:()=>void=()=>{};
  const abort=new AbortController();
  function label(){
    const en=document.documentElement.dataset.lang==='en';
    const text=paused?(en?'Play animation':'Reproduzir animação'):(en?'Pause animation':'Pausar animação');
    toggle!.setAttribute('aria-label', text);
    toggle!.setAttribute('aria-pressed', String(paused));
    toggle!.querySelector('[data-scribe-label]')!.textContent=text;
    toggle!.querySelector('[data-scribe-icon]')!.textContent=paused?'▶':'Ⅱ';
    poster!.alt = en ? 'Sophia, a medieval scribe, seated at a desk by candlelight, with manuscript pages on the floor.' : 'Sophia, escriba medieval, sentada à mesa com uma vela e manuscritos ao chão.';
    canvas!.setAttribute('aria-label', en?'Sophia, a medieval scribe, copying manuscripts by candlelight and tossing the completed pages onto the floor.':'Sophia, escriba medieval, copiando manuscritos à luz de uma vela e jogando as folhas prontas no chão.');
  }
  const langWatch=new MutationObserver(label);
  langWatch.observe(document.documentElement,{attributes:true,attributeFilter:['data-lang']});label();
  function tick(now:number){
    raf=0;
    if(!visible||paused||document.hidden||disposed)return;
    elapsed+=last?Math.min(.25,(now-last)/1000):0;
    last=now;draw(elapsed);raf=requestAnimationFrame(tick);
  }
  function playback(){
    cancelAnimationFrame(raf);raf=0;last=0;
    if(visible&&!paused&&!document.hidden&&host!.hasAttribute('data-ready')&&!disposed)raf=requestAnimationFrame(tick);
    label();
  }
  toggle.addEventListener('click',()=>{paused=!paused;playback();});
  document.addEventListener('visibilitychange',playback);
  reduced.addEventListener('change',()=>{paused=reduced.matches;playback();});
  const observer=new IntersectionObserver(entries=>{
    visible=entries.some(e=>e.isIntersecting);
    if(visible&&!started){started=true;void initialise();}
    playback();
  },{rootMargin:'0px',threshold:.08});
  observer.observe(host);
  window.addEventListener('pagehide',e=>{
    // A bfcache entry is merely suspended; no GPU resources are destroyed.
    if(e.persisted){cancelAnimationFrame(raf);raf=0;return;}
    disposed=true;abort.abort();observer.disconnect();langWatch.disconnect();cancelAnimationFrame(raf);release();
  });
  window.addEventListener('pageshow',playback);

  async function initialise(){
    let renderer:WebGLRenderer|undefined;
    try {
      renderer=new WebGLRenderer({canvas:canvas!,antialias:true,alpha:false,powerPreference:'low-power'});
      renderer.outputColorSpace=SRGBColorSpace;renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
      renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFSoftShadowMap;
      const scene=new Scene();scene.background=new Color(0x100b08);
      // Approximate the candle’s indirect warm bounce in the enclosed room; no second lamp.
      scene.add(new AmbientLight(0xab876d,.62));
      const camera=new OrthographicCamera(-.6,.6,.6,-.6,.01,6);
      camera.position.set(-.52,.83,1.60);camera.lookAt(-.048,.34,.20);
      const mat=(color:number,roughness=.9)=>new MeshStandardMaterial({color,roughness});
      const wood=new MeshStandardMaterial({color:0x9f8063,map:woodTexture(),roughness:.92});
      const darkWood=mat(0x523523), floorMat=mat(0x685448);
      const brass=new MeshStandardMaterial({color:0x9a6a35,roughness:.39,metalness:.65});
      function add(geo:any,material:any,x:number,y:number,z:number,parent:Group|Scene=scene){
        const mesh=new Mesh(geo,material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
      }
      const box=(w:number,h:number,d:number,m:any,x:number,y:number,z:number,parent:Group|Scene=scene)=>add(new BoxGeometry(w,h,d),m,x,y,z,parent);
      const cylinder=(rt:number,rb:number,h:number,m:any,x:number,y:number,z:number,parent:Group|Scene=scene)=>add(new CylinderGeometry(rt,rb,h,20),m,x,y,z,parent);
      // Dark, enclosed scriptorium: stone rear wall and floor, no windows or secondary lights.
      box(4,.045,3,floorMat,0,-.024,.3);
      const rand=random(73);const stoneMats=Array.from({length:7},(_,i)=>mat(0x564a41+i*0x030303));
      for(let row=0;row<7;row++)for(let col=-4;col<5;col++){
        const block=box(.28,.139,.085,stoneMats[Math.floor(rand()*7)],col*.285+(row%2)*.14,row*.145+.065,-.68);
        block.rotation.z=(rand()-.5)*.012;
      }
      box(.075,1.15,.095,darkWood,-.68,.57,-.64);
      box(.075,1.15,.095,darkWood,.66,.57,-.64);
      box(1.45,.07,.10,darkWood,-.02,.96,-.64);
      // Old plank desk, front edge and braces; seat behind it.
      const desk=new Group();scene.add(desk);
      for(let i=0;i<4;i++)box(.61,.025,.074,wood,-.205,deskY-.0125,.175+i*.076,desk);
      for(const x of [-.47,.06])for(const z of [.19,.405])box(.04,.342,.04,wood,x,.171,z,desk);
      box(.55,.039,.034,darkWood,-.205,.32,.423,desk);
      box(.035,.045,.24,darkWood,-.47,.125,.30,desk);
      box(.035,.045,.24,darkWood,.06,.125,.30,desk);
      box(.25,.027,.23,wood,-.177,.155,.08);
      for(const x of [-.27,-.083])for(const z of [-.005,.163])box(.028,.14,.028,darkWood,x,.07,z);
      for(const x of [-.275,-.08])box(.025,.37,.025,wood,x,.215,-.02);
      box(.25,.075,.024,wood,-.177,.372,-.02);
      // One candle only. Its point light drives all lighting and shadows.
      cylinder(.046,.038,.012,brass,-.427,deskY+.009,.405);
      cylinder(.017,.026,.022,brass,-.427,deskY+.025,.405);
      const wax=mat(0xe8d6ad,.72);
      cylinder(.018,.019,.115,wax,-.427,deskY+.087,.405);
      for(let i=0;i<5;i++){
        const a=rand()*Math.PI*2;const drop=add(new SphereGeometry(.005,8,8),wax,-.427+Math.cos(a)*.017,deskY+.101+rand()*.033,.405+Math.sin(a)*.017);
        drop.scale.y=2.9;
      }
      cylinder(.0015,.0025,.016,mat(0x25150a),-.427,deskY+.151,.405);
      const flamePos=vector(-.427,deskY+.17,.405);
      const flame=add(new SphereGeometry(.010,16,16),new MeshBasicMaterial({color:0xffc369}),flamePos.x,flamePos.y,flamePos.z);
      flame.scale.set(.68,2.05,.68);flame.castShadow=false;
      const core=add(new SphereGeometry(.0055,12,12),new MeshBasicMaterial({color:0xfff4cd}),flamePos.x,flamePos.y-.004,flamePos.z);
      core.scale.y=2;core.castShadow=false;
      const candle=new PointLight(0xffbf83,.34,2.7,2);candle.position.copy(flamePos).add(vector(.008,.008,.004));candle.castShadow=true;
      candle.shadow.mapSize.set(512,512);candle.shadow.camera.near=.035;candle.shadow.camera.far=2.7;candle.shadow.bias=-.002;candle.shadow.normalBias=.006;candle.shadow.radius=3;scene.add(candle);
      // Optical glow belongs to the flame; it is not another light source.
      const haloMap=texture(128,128,g=>{const grad=g.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'rgba(255,210,139,.72)');grad.addColorStop(.15,'rgba(255,155,59,.32)');grad.addColorStop(1,'rgba(255,137,32,0)');g.fillStyle=grad;g.fillRect(0,0,128,128);}).map;
      const halo=new Sprite(new SpriteMaterial({map:haloMap,transparent:true,blending:AdditiveBlending,depthWrite:false}));halo.position.copy(flamePos);halo.scale.set(.19,.19,1);scene.add(halo);
      // Ink bottle and an open exemplar. All manuscript textures are original procedural marks.
      cylinder(.021,.025,.039,mat(0x28201d,.32),-.32,deskY+.022,.198);
      cylinder(.012,.012,.013,mat(0x362a22,.5),-.32,deskY+.047,.198);
      const referenceTex=parchment(42);drawInk(referenceTex.g,LINES,24);referenceTex.map.needsUpdate=true;
      const refMat=new MeshStandardMaterial({map:referenceTex.map,side:DoubleSide,roughness:.98});
      box(.169,.010,.118,mat(0x573126),-.08,deskY+.008,.255);
      for(const x of [-.119,-.041]){
        const leaf=add(new PlaneGeometry(.075,.107),refMat,x,deskY+.016,.255);leaf.rotation.x=-Math.PI/2;leaf.rotation.z=(x<-.1?.035:-.035);
      }
      const blank=parchment(81);const written=parchment(81);const original=blank.g.getImageData(0,0,256,320);
      const pageMat=new MeshStandardMaterial({map:written.map,roughness:.96,side:DoubleSide});
      const pageGeo=new PlaneGeometry(pageWidth,pageLength,8,8);
      const sheet=add(pageGeo,pageMat,pageX,sheetY,pageZ);sheet.rotation.x=-Math.PI/2;
      const stackMat=new MeshStandardMaterial({map:blank.map,roughness:.96,side:DoubleSide});
      for(let i=0;i<5;i++){
        const p=add(new PlaneGeometry(pageWidth,pageLength),stackMat,-.055,deskY+.005+i*.001,.379);
        p.rotation.set(-Math.PI/2,0,(i-2)*.021);
      }
      const floorTex=parchment(109);drawInk(floorTex.g,LINES,55);floorTex.map.needsUpdate=true;
      const paperMat=new MeshStandardMaterial({map:floorTex.map,roughness:.95,side:DoubleSide});
      const scraps=Array.from({length:FLOOR_SHEETS},(_,index)=>{
        const geom=new PlaneGeometry(pageWidth,pageLength,5,5);
        const pos=geom.attributes.position;
        for(let i=0;i<pos.count;i++)pos.setZ(i,.005*Math.sin(pos.getX(i)*48+index)*Math.cos(pos.getY(i)*29));
        geom.computeVertexNormals();
        const mesh=add(geom,paperMat,0,0,0);mesh.castShadow=false;
        const s=scatter(index);mesh.position.set(s.x,s.y,s.z);mesh.rotation.set(-Math.PI/2+s.pitch,s.roll,s.yaw);
        return mesh;
      });
      // The feather is independently modelled, with a nib, rachis and broad tapering vane.
      const quill=new Group();scene.add(quill);
      cylinder(.0022,.0006,.11,mat(0xc7a26a),0,.055,0,quill);
      const vane=new Shape();vane.moveTo(0,.066);vane.quadraticCurveTo(-.035,.094,-.018,.158);vane.quadraticCurveTo(.025,.14,0,.066);
      const feather=add(new ShapeGeometry(vane,16),new MeshStandardMaterial({color:0xd4bea0,roughness:.9,side:DoubleSide}),0,0,0,quill);feather.rotation.y=.3;
      cylinder(.0013,.0013,.09,mat(0x6e4c31),0,.112,0,quill);
      // Tailor the original character rig in its rest pose before sitting it at the desk.
      const bytes=await fetchStudioModel(modelUrl,abort.signal);
      const {scene:fox}=await parseStudioModel(bytes);
      if(disposed){renderer.dispose();return;}
      const wardrobe=dressSophia(fox,'scribe');
      scene.add(fox);
      fox.traverse((node:any)=>{if(node.isMesh){ node.frustumCulled=false;node.castShadow=true;node.receiveShadow=false; if(node.material?.emissiveIntensity!==undefined)node.material.emissiveIntensity=0; }});
      const rig=createRig(fox);
      const tailBase=fox.getObjectByName('POC_TailBase')!;
      const tuckTail=new Quaternion().setFromAxisAngle(axis,1.18);
      let lastInk=-1,lastLanded=0;
      const pose={...standing,hipY:-.108,hipZ:-.026,lz:.082,rz:.082,lx:.014,rx:-.014,lk:.13,rk:.13,chestPitch:.22,headPitch:.31,smile:.08,tail:.12};
      const rightGrip=vector(0,0,0),leftGrip=vector(0,0,0);
      let lastSize='';
      const resize=()=>{
        const w=host!.clientWidth,h=host!.clientHeight;if(!w||!h)return;
        const key=w+'x'+h;if(key===lastSize)return;lastSize=key;
        renderer!.setPixelRatio(Math.min(devicePixelRatio||1,1.5,1000/Math.max(w,h)));
        renderer!.setSize(w,h,false);
        const halfY=.57,halfX=halfY*w/h;camera.left=-halfX;camera.right=halfX;camera.top=halfY;camera.bottom=-halfY;camera.updateProjectionMatrix();
      };
      draw=(seconds:number)=>{
        const f=scribeFrame(seconds);
        const copy=f.phase==='copy',sweep=f.phase==='sweep',throwing=f.phase==='throw';
        const active=sweep||throwing;
        const ink=(f.phase==='replace'?0:f.ink);
        if(Math.abs(ink-lastInk)>.025 || (ink===0 && lastInk!==0)){
          written.g.putImageData(original,0,0);drawInk(written.g,ink,12);written.map.needsUpdate=true;lastInk=ink;
        }
        const x=pageX-pageWidth*.406+f.stroke*pageWidth*.81;
        const z=pageZ-pageLength*.38+f.row*pageLength*.106;
        const nib=vector(x,sheetY+.002+f.lift+.002*Math.sin(seconds*58),z);
        if(!copy)nib.set(pageX+.045,sheetY+.027,pageZ+.035);
        const penDirection=vector(-.016,.085,-.044).normalize();
        rightGrip.copy(nib).addScaledVector(penDirection,.056);
        if(active)rightGrip.lerp(vector(-.32,deskY+.096,.255),sweep?f.sweep:1);
        const baseLeft=vector(pageX+.07,sheetY+.027,pageZ-.035);
        const releasePoint=vector(.035,deskY+.096,.31);
        leftGrip.copy(baseLeft);
        if(sweep)leftGrip.lerp(releasePoint,f.sweep);
        if(throwing)leftGrip.copy(releasePoint).lerp(vector(-.052,deskY+.05,.36),f.flight);
        if(f.phase==='replace')leftGrip.set(-.052,deskY+.05,.37).lerp(baseLeft,f.replace);
        rig.apply({...pose,headPitch:.31+(copy?.035*Math.sin(seconds*8):-.08*f.sweep),headYaw:active? .27*f.sweep: -.045,headRoll:copy?.018*Math.sin(seconds*10):-.08*f.sweep,chestYaw:.13*f.sweep*(active?1:0),chestPitch:.22-.055*f.sweep*(active?1:0)}, {ear:.06*Math.sin(seconds*3),tailLag:0,tailLift:0,time:seconds});
        rotateWorld(tailBase,tuckTail);
        rig.arms[0].solve(leftGrip,vector(.9,-.65,-.2));
        rig.arms[1].solve(rightGrip,vector(-.9,-.7,-.1));
        fox.updateMatrixWorld(true);
        const actualRight=rig.arms[1].joints[2].getWorldPosition(new Vector3());
        quill.position.copy(actualRight).addScaledVector(penDirection,-.056);
        quill.quaternion.setFromUnitVectors(axis,penDirection);
        // The sheet follows the non-writing hand through the sweep, flutters and lands.
        const landIndex=f.loop%FLOOR_SHEETS, target=scatter(landIndex,f.loop+1);
        const releaseCenter=releasePoint.clone().add(vector(.04,-.025,.02));
        sheet.rotation.set(-Math.PI/2,0,0);sheet.position.set(pageX,sheetY,pageZ);
        const verts=pageGeo.attributes.position;
        for(let i=0;i<verts.count;i++)verts.setZ(i,throwing ? .011*Math.sin(verts.getX(i)*36+f.flight*11)*Math.sin(Math.PI*f.flight) : 0);
        verts.needsUpdate=true;pageGeo.computeVertexNormals();
        if(sweep){
          sheet.position.lerp(releaseCenter,f.sweep);sheet.rotation.set(-Math.PI/2+.75*f.sweep,.3*f.sweep,-.38*f.sweep);
        } else if(throwing){
          sheet.position.copy(releaseCenter).lerp(vector(target.x,target.y,target.z),f.flight);
          sheet.position.y+=.12*Math.sin(Math.PI*f.flight);
          sheet.rotation.set(-Math.PI/2+.8*Math.sin(f.flight*Math.PI*2),.55*Math.sin(f.flight*9),-0.38+f.flight*(target.yaw+.38));
        } else if(f.phase==='replace'){
          sheet.position.set(-.055, sheetY+.008,.379);
          sheet.position.lerp(vector(pageX,sheetY,pageZ),f.replace);
          sheet.rotation.z=.09*(1-f.replace);
        }
        if(f.landed>lastLanded){
          for(let landed=Math.max(lastLanded,f.landed-FLOOR_SHEETS);landed<f.landed;landed++){
            const i=landed%FLOOR_SHEETS,s=scatter(i,landed+1),p=scraps[i];
            p.position.set(s.x,s.y,s.z);p.rotation.set(-Math.PI/2+s.pitch,s.roll,s.yaw);
          }lastLanded=f.landed;
        }
        candle.intensity=.34*(1+.06*Math.sin(seconds*13)+.035*Math.sin(seconds*29));
        flame.scale.set(.68,2.05+.12*Math.sin(seconds*17),.68);flame.rotation.z=.12*Math.sin(seconds*7);
        halo.material.opacity=.82+.12*Math.sin(seconds*13);
        resize();
        renderer!.render(scene,camera);
        host!.dataset.phase=f.phase;host!.dataset.landed=String(f.landed);host!.dataset.floorSheets=String(FLOOR_SHEETS);
        host!.dataset.ink=ink.toFixed(2);
      };
      const resizer=new ResizeObserver(()=>{resize();if(paused||!visible)draw(elapsed);});resizer.observe(host!);
      release=()=>{resizer.disconnect();wardrobe.dispose();const geometries=new Set<any>(),materials=new Set<any>(),textures=new Set<any>();scene.traverse((node:any)=>{if(node.geometry)geometries.add(node.geometry);if(node.material)for(const material of Array.isArray(node.material)?node.material:[node.material])materials.add(material);});for(const m of materials)for(const value of Object.values(m))if((value as any)?.isTexture)textures.add(value);for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();renderer!.dispose();};
      canvas!.addEventListener('webglcontextlost',event=>{event.preventDefault();paused=true;playback();host!.removeAttribute('data-ready');canvas!.setAttribute('aria-hidden','true');poster!.removeAttribute('aria-hidden');toggle!.hidden=true;});
      draw(elapsed);host!.setAttribute('data-ready','');canvas!.removeAttribute('aria-hidden');poster!.setAttribute('aria-hidden','true');toggle!.hidden=false;playback();
    } catch(error) {
      renderer?.dispose();host!.dataset.unavailable='true';
      // Quiet fallback: the commercial page remains completely usable.
      console.warn('Writing scriptorium unavailable',error);
    }
  }
}

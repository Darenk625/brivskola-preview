// K22.2: stable, lazy glass scenes. Three values share a thin transparent strip.
import {THREE,createStage} from './scene-kit.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const query=matchMedia('(max-width: 900px), (pointer: coarse), (prefers-reduced-motion: reduce)');
const ok=()=>!query.matches&&document.documentElement.dataset.perf==='3'&&!document.documentElement.classList.contains('calm');
const files={shield:'shield-1',team:'team-1',respect:'respect-1',responsibility:'responsibility-1'};
const loader=new GLTFLoader(), box=new THREE.Box3();
async function install(holder,keys,variants={}){
 if(!ok())return;
 const canvas=holder.querySelector('canvas'),source=holder.closest('[aria-labelledby="values-h"]');
 if(!canvas)return;
 const badges=source?[...source.querySelectorAll('.k22-value-art')]:[];
 let strip=null;
 function placeStrip(){
  if(!source||!badges.length)return;
  const r=holder.getBoundingClientRect(), spots=badges.map(x=>x.getBoundingClientRect()).filter(x=>x.height>0);
  if(!spots.length)return;
  const top=Math.max(0,Math.floor(Math.min(...spots.map(x=>x.top))-r.top-8));
  const bottom=Math.ceil(Math.max(...spots.map(x=>x.bottom))-r.top+8);
  const a=top+'px',b=(bottom-top)+'px';
  if(canvas.style.insetBlockStart!==a)canvas.style.insetBlockStart=a;
  if(canvas.style.height!==b)canvas.style.height=b;
 }
 placeStrip();
 const load=(key)=>{
  const chosen=variants[key]||files[key],dir=variants[key]?'k22':'k222';
  return loader.loadAsync(new URL('../img/'+dir+'/'+chosen+'.glb',import.meta.url).href);
 };
 const loaded=await Promise.all(keys.map(load));
 if(!ok())return;
 const orthoHeight=3.36; const stage=createStage(canvas,{orthoHeight,z:16,exposure:1.04,envIntensity:1.3,onDemand:true});
 function light(color,intensity,x,y,z){const l=new THREE.DirectionalLight(color,intensity);l.position.set(x,y,z);stage.scene.add(l)}
 light(0xfff0e2,1.9,-3,4,5);light(0x7ff9f4,1.55,-4,.8,-3);light(0xbb9aff,1.5,4,2,-1);
 const models=loaded.map((v,i)=>{
  const o=v.scene;box.setFromObject(o);const center=box.getCenter(new THREE.Vector3()),dims=box.getSize(new THREE.Vector3());
  const group=new THREE.Group(),inner=new THREE.Group();o.position.sub(center);inner.add(o);group.add(inner);stage.scene.add(group);
  return {group,inner,dims,i,x:0,y:0};
 });
 function align(){
  placeStrip();const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
  const size=orthoHeight,span=size*r.width/r.height;
  for(const z of models){
   const b=source?badges[z.i]?.getBoundingClientRect():r;
   if(!b||!b.width)continue;
   z.x=((b.left+b.width*.5-r.left)/r.width-.5)*span;
   z.y=(.5-(b.top+b.height*.5-r.top)/r.height)*size;
   const square=Math.min(b.width,b.height)/r.height*size;
   z.group.position.set(z.x,z.y,0);
   z.group.scale.setScalar(square*(source?.952:.94)/Math.max(z.dims.x,z.dims.y));
  }
 }
 if('ResizeObserver'in window){strip=new ResizeObserver(()=>{align();stage.wake()});strip.observe(canvas);for(const n of badges)strip.observe(n)}
 align();
 function recheck(){if(!ok())holder.classList.remove('has-3d');else{if(stage.renderer&&holder.classList.contains('k222-painted'))holder.classList.add('has-3d');stage.wake()}}
 new MutationObserver(recheck).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-perf']});
 query.addEventListener?.('change',recheck);
 let begin=null,tuned=false,painted=false;
 stage.run((t,dt)=>{
  if(!ok())return false;
  if(!tuned&&stage.renderer){stage.renderer.transmissionResolutionScale=.5;if(!source){stage.renderer.setPixelRatio(2);stage.resize()}tuned=true}
  if(begin===null)begin=t;
  const phase=Math.min(1,(t-begin)/.65),settle=Math.pow(1-phase,3);
  const lerp=1-Math.exp(-Math.max(.001,dt)*5.7);
  for(const m of models){
   const px=Number.isFinite(stage.pointer.x)?Math.min(1,Math.max(-1,stage.pointer.x)):0,py=Number.isFinite(stage.pointer.y)?Math.min(1,Math.max(-1,stage.pointer.y)):0;
   m.inner.rotation.y+=(px*(source?.067:.095)+Math.sin(t*1.12+m.i)*(source?.020:.027)-m.inner.rotation.y)*lerp;
   m.inner.rotation.x+=(py*.075-m.inner.rotation.x)*lerp;
   m.group.position.x=m.x;
   m.group.position.y=m.y+Math.sin(t*1.24+m.i)*.026-settle*.055;
  }
  if(!painted){painted=true;requestAnimationFrame(()=>{if(holder.classList.contains('has-3d'))holder.classList.add('k222-painted')})}
  return true;
 });
}
function start(node,keys,variants){install(node,keys,variants).catch(e=>{node.classList.remove('has-3d');console.warn('K22.2 static fallback',e)})}
const g=document.getElementById('k22-guarantee'),v=document.getElementById('k22-values');
const sel=/^(shield|team|respect|responsibility)-[123]$/.exec(new URLSearchParams(location.search).get('k22-variant')||'');
const variants=sel?{[sel[1]]:sel[0]}:{};
if(g)start(g,['shield'],variants);if(v)start(v,['team','respect','responsibility'],variants);


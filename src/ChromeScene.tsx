import {Canvas,useFrame} from '@react-three/fiber';
import {useEffect,useMemo,useRef,useState,Component,type ReactNode} from 'react';
import * as THREE from 'three';

// A sculpted image relief: cursor-driven parallax and a continuously moving
// iridescent reflection field. No external model or copyrighted soundtrack.
class Boundary extends Component<{children:ReactNode},{failed:boolean}> {
 state={failed:false};static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?<ChromeFallback/>:this.props.children}
}
function ChromeFallback(){
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=root.current;if(!el)return;
  const move=(e:PointerEvent)=>{
   const x=e.clientX/innerWidth*2-1,y=e.clientY/innerHeight*2-1;
   el.style.setProperty('--turn-y',(x*28)+'deg');el.style.setProperty('--turn-x',(-y*11)+'deg');
   el.style.setProperty('--drift-x',(x*12)+'px');el.style.setProperty('--drift-y',(y*7)+'px');
   el.style.setProperty('--light-x',(50+x*45)+'%');el.style.setProperty('--light-y',(50+y*45)+'%');
  };
  const reset=()=>{['--turn-y','--turn-x','--drift-x','--drift-y','--light-x','--light-y'].forEach(k=>el.style.removeProperty(k))};
  window.addEventListener('pointermove',move,{passive:true});document.addEventListener('pointerleave',reset);window.addEventListener('blur',reset);
  return()=>{window.removeEventListener('pointermove',move);document.removeEventListener('pointerleave',reset);window.removeEventListener('blur',reset)};
 },[]);
 return <div ref={root} className="chrome-dynamic-fallback"><div className="fallback-sculpt"><img src="/chrome-warrior.png" alt=""/><div className="fallback-reflections"/></div></div>
}
function Sculpt({texture,reduced}:{texture:THREE.Texture;reduced:boolean}){
 const mesh=useRef<THREE.Mesh>(null);
 const pointer=useRef({x:0,y:0});const elapsed=useRef(0);
 useEffect(()=>{
  if(reduced)return;
  const move=(e:PointerEvent)=>{pointer.current={x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2}};
  const reset=()=>{pointer.current={x:0,y:0}};
  window.addEventListener('pointermove',move,{passive:true});document.addEventListener('pointerleave',reset);window.addEventListener('blur',reset);
  return()=>{window.removeEventListener('pointermove',move);document.removeEventListener('pointerleave',reset);window.removeEventListener('blur',reset)}
 },[reduced]);
 const image=texture.image as HTMLImageElement;const aspect=image.width/image.height;
 const uniforms=useMemo(()=>({art:{value:texture},time:{value:0},mouse:{value:new THREE.Vector2()},texel:{value:new THREE.Vector2(1/image.width,1/image.height)}}),[texture,image.width,image.height]);
 const material=useMemo(()=>new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:`
 varying vec2 vUv; varying float vDepth;
 uniform sampler2D art;
 void main(){
  vUv=uv;
  vec4 c=texture2D(art,uv);
  float lum=dot(c.rgb,vec3(.299,.587,.114));
  // Curved torso and hair silhouette with gentle continuous sculpted relief.
  float convex=max(0.,1.-pow(abs(uv.x-.5)*2.,2.));
  float form=convex*(.33+.12*sin(uv.y*8.));
  float relief=c.a*(form+.10*lum);
  vec3 p=position; p.z+=relief;vDepth=relief;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }
 `,fragmentShader:`
 uniform sampler2D art; uniform float time; uniform vec2 mouse; uniform vec2 texel;
 varying vec2 vUv; varying float vDepth;
 vec3 spectrum(float t){return .5+.5*cos(6.28318*(t+vec3(.90,.61,.37)));}
 float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
 void main(){
  vec4 c=texture2D(art,vUv);
  if(c.a<.012)discard;
  float lum=luma(c.rgb);
  float gx=luma(texture2D(art,vUv+vec2(texel.x*4.,0.)).rgb)-luma(texture2D(art,vUv-vec2(texel.x*4.,0.)).rgb);
  float gy=luma(texture2D(art,vUv+vec2(0.,texel.y*4.)).rgb)-luma(texture2D(art,vUv-vec2(0.,texel.y*4.)).rgb);
  vec2 p=vUv;
  // Reflection bands bend around the sculpt; their direction responds to the cursor.
  float a=p.x*10.+p.y*5.+sin(p.y*14.+p.x*9.)*1.2+gx*4.+mouse.x*3.5+mouse.y*1.9-time*.85;
  float b=p.y*13.-p.x*4.+cos(p.x*19.-p.y*5.)*.9+gy*4.+mouse.y*3.-time*.60;
  float ribbon=pow(.5+.5*sin(a+sin(b)*1.65),5.);
  float filament=pow(.5+.5*sin(b+a*.31),13.);
  float sweep=pow(max(0.,cos(p.x*4.3+p.y*3.7-time*.62+mouse.x*1.8)),3.);
  float mask=smoothstep(.025,.35,max(lum,max(c.r,max(c.g,c.b))*.52));
  vec3 hue=spectrum(fract(a*.13+time*.065+mouse.x*.17));
  vec3 neon=mix(vec3(.13,.09,1.),vec3(.98,.12,.80),.5+.5*sin(b*.7+time*.4));
  neon=mix(neon,vec3(.15,.95,1.),filament*.7);
  vec3 base=c.rgb*(.92+.36*sweep+.17*sin(a));
  vec3 reflection=(neon*ribbon*.53+hue*filament*.27+vec3(.25,.34,.77)*sweep*.15)*mask;
  vec3 color=base+reflection;
  // Keep black chrome shadows while bright reflective areas gain intense iridescence.
  color=mix(color,color*vec3(.80,.85,1.18),.32);
  gl_FragColor=vec4(clamp(color,0.,1.),c.a);
 }
 `}),[uniforms]);
 useEffect(()=>()=>material.dispose(),[material]);
 useFrame((_,dt)=>{
  if(reduced)return;
  const delta=Math.min(dt,.05);elapsed.current+=delta;uniforms.time.value=elapsed.current;
  const {x,y}=pointer.current;
  uniforms.mouse.value.x=THREE.MathUtils.damp(uniforms.mouse.value.x,x,5.5,delta);
  uniforms.mouse.value.y=THREE.MathUtils.damp(uniforms.mouse.value.y,y,5.5,delta);
  if(mesh.current){
   mesh.current.rotation.y=THREE.MathUtils.damp(mesh.current.rotation.y,x*.48+Math.sin(elapsed.current*.55)*.045,5.3,delta);
   mesh.current.rotation.x=THREE.MathUtils.damp(mesh.current.rotation.x,-y*.19,5.0,delta);
   mesh.current.rotation.z=THREE.MathUtils.damp(mesh.current.rotation.z,x*-.032,4.5,delta);
   mesh.current.position.x=THREE.MathUtils.damp(mesh.current.position.x,x*.085,5,delta);
   mesh.current.position.y=THREE.MathUtils.damp(mesh.current.position.y,y*.055,5,delta);
  }
 });
 return <mesh ref={mesh} material={material}><planeGeometry args={[4.45*aspect,4.45,100,140]}/></mesh>
}
export default function ChromeScene({reduced}:{reduced:boolean}){
 const [texture,setTexture]=useState<THREE.Texture|null>(null);
 useEffect(()=>{let alive=true;let loaded:THREE.Texture|undefined;new THREE.TextureLoader().load('/chrome-warrior.png',t=>{loaded=t;t.colorSpace=THREE.NoColorSpace;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;if(alive)setTexture(t);else t.dispose()},undefined,()=>{});return()=>{alive=false;loaded?.dispose()}},[]);
 if(reduced)return <img src="/chrome-warrior.png" className="chrome-fallback" alt=""/>;
 if(!texture)return <ChromeFallback/>;
 return <Boundary><Canvas orthographic camera={{position:[0,0,7],zoom:1,near:.1,far:50}} dpr={[1,1.7]} gl={{alpha:true,antialias:true,powerPreference:'high-performance'}} onCreated={({camera,size})=>{if(camera instanceof THREE.OrthographicCamera){camera.zoom=size.height/4.55;camera.updateProjectionMatrix()}}}><Fit/><Sculpt texture={texture} reduced={reduced}/></Canvas></Boundary>
}
function Fit(){useFrame(({camera,size})=>{if(camera instanceof THREE.OrthographicCamera&&Math.abs(camera.zoom-size.height/4.55)>.1){camera.zoom=size.height/4.55;camera.updateProjectionMatrix()}});return null}

import {Canvas,useFrame} from '@react-three/fiber';
import {useMemo,useRef,Component,type ReactNode} from 'react';
import * as THREE from 'three';

class SceneBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false}; static getDerivedStateFromError(){return {failed:true}};render(){return this.state.failed?<div className="fallback-n" aria-hidden="true">N</div>:this.props.children}
}
function Monogram({reduced}:{reduced:boolean}){
 const group=useRef<THREE.Group>(null);const ring=useRef<THREE.Group>(null)
 const points=useMemo(()=>{
 const a=new Float32Array(720*3);let seed=42;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<720;i++){const r=2.8+rand()*3.2,theta=rand()*Math.PI*2,phi=Math.acos(rand()*2-1);a[i*3]=r*Math.sin(phi)*Math.cos(theta);a[i*3+1]=r*Math.cos(phi);a[i*3+2]=r*Math.sin(phi)*Math.sin(theta)}return a
 },[])
 const shape=useMemo(()=>{let s=new THREE.Shape();s.moveTo(-1.25,-1.5);s.lineTo(-1.25,1.5);s.lineTo(-.45,1.5);s.lineTo(.48,-.16);s.lineTo(.48,1.5);s.lineTo(1.25,1.5);s.lineTo(1.25,-1.5);s.lineTo(.45,-1.5);s.lineTo(-.48,.16);s.lineTo(-.48,-1.5);s.closePath();return s},[])
 const geo=useMemo(()=>new THREE.ExtrudeGeometry(shape,{depth:.42,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.065,bevelThickness:.065}),[shape])
 useFrame(({clock,pointer},dt)=>{if(reduced)return;let t=clock.elapsedTime;if(group.current){group.current.rotation.y=THREE.MathUtils.damp(group.current.rotation.y,Math.sin(t*.48)*.32+pointer.x*.22,3,dt);group.current.rotation.x=THREE.MathUtils.damp(group.current.rotation.x,-pointer.y*.15+.07,3,dt);group.current.position.y=Math.sin(t*.75)*.14}if(ring.current){ring.current.rotation.z=t*.09;ring.current.rotation.y=t*.1}})
 return <><ambientLight intensity={.7}/><directionalLight color="#e1cdff" position={[4,6,5]} intensity={3.2}/><pointLight position={[-4,-1,3]} color="#695aff" intensity={36}/><pointLight position={[0,0,-3]} color="#9b6dff" intensity={30}/><group ref={group} rotation={[.1,-.1,0]}><mesh geometry={geo} position={[0,0,-.21]}><meshStandardMaterial color="#eee7ff" metalness={.56} roughness={.28}/></mesh><lineSegments geometry={new THREE.EdgesGeometry(geo,25)} position={[0,0,-.21]}><lineBasicMaterial color="#e1cdff" transparent opacity={.4}/></lineSegments></group><group ref={ring}><mesh rotation={[Math.PI/2.7,0,.3]}><torusGeometry args={[2.36,.014,8,120]}/><meshBasicMaterial color="#9b6dff" transparent opacity={.5}/></mesh><mesh rotation={[.5,1.15,0]}><torusGeometry args={[2.55,.009,8,100]}/><meshBasicMaterial color="#7b72ff" transparent opacity={.65}/></mesh><mesh rotation={[1.2,-.4,.8]}><torusGeometry args={[2.8,.008,8,110]}/><meshBasicMaterial color="#78919b" transparent opacity={.3}/></mesh></group><points><bufferGeometry><bufferAttribute attach="attributes-position" args={[points,3]}/></bufferGeometry><pointsMaterial color="#9b6dff" size={.016} transparent opacity={.65} sizeAttenuation/></points></>
}
export default function Scene({reduced}:{reduced:boolean}) {return <SceneBoundary><Canvas dpr={[1,1.65]} camera={{position:[0,0,7.6],fov:43}} gl={{antialias:true,alpha:true,powerPreference:'low-power'}} frameloop={reduced?'demand':'always'} fallback={<div className="fallback-n">N</div>}><Monogram reduced={reduced}/></Canvas></SceneBoundary>}

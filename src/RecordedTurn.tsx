import {useEffect,useRef} from 'react'

// Each frame is a different view isolated from the supplied screen capture.
export default function RecordedTurn({reduced}:{reduced:boolean}){
 const surface=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const canvas=surface.current
  const ctx=canvas?.getContext('2d')
  if(!canvas||!ctx||reduced)return
  const frames:HTMLImageElement[]=[]
  let running=true,raf=0,angle=13,target=13,vertical=0,light=0,previous=0,lastInput=-10000
  const move=(e:PointerEvent)=>{
   target=32*(1-Math.max(0,Math.min(1,(e.clientX/innerWidth-.1)/.8)))
   vertical=e.clientY/innerHeight-.5
   lastInput=performance.now()
  }
  const reset=()=>{target=13;vertical=0;lastInput=performance.now()}
  const paint=(now:number)=>{
   if(!running)return
   raf=requestAnimationFrame(paint)
   const dt=Math.min(.06,(now-previous)/1000)
   if(dt<.015)return
   previous=now
   const idle=Math.min(1,Math.max(0,(now-lastInput-700)/1300))
   const a=target+idle*2.4*Math.sin(now*.0012)+vertical*2
   angle+=(Math.min(32,Math.max(0,a))-angle)*(1-Math.exp(-7*dt))
   light+=(vertical-light)*(1-Math.exp(-6*dt))
   let i=Math.floor(angle),j=Math.ceil(angle)
   if(!frames[i]?.naturalWidth||!frames[j]?.naturalWidth)return
   ctx.clearRect(0,0,620,906)
   ctx.globalAlpha=1
   ctx.drawImage(frames[i],0,0)
   if(j!==i){ctx.globalAlpha=angle-i;ctx.drawImage(frames[j],0,0);ctx.globalAlpha=1}
   ctx.globalCompositeOperation='source-atop'
   const x=620*(1-angle/32)+90*Math.sin(now*.0017),y=450+light*700+130*Math.cos(now*.0019)
   const glow=ctx.createRadialGradient(x,y,0,x,y,255)
   glow.addColorStop(0,'rgba(123,183,255,.19)')
   glow.addColorStop(.55,'rgba(168,70,255,.07)')
   glow.addColorStop(1,'rgba(100,45,255,0)')
   ctx.fillStyle=glow;ctx.fillRect(0,0,620,906)
   ctx.globalCompositeOperation='source-over'
   canvas.style.opacity='1';canvas.parentElement?.classList.add('painted')
  }
  const order=Array.from({length:33},(_,i)=>i).sort((a,b)=>Math.abs(a-13)-Math.abs(b-13))
  async function load(){
   while(running&&order.length){
    const i=order.shift()!
    const frame=new Image()
    frame.src='/turn/'+String(i+1).padStart(2,'0')+'.webp'
    try{await frame.decode();frames[i]=frame}catch{frames[i]=frames[13]}
   }
  }
  for(let k=0;k<4;k++)void load()
  window.addEventListener('pointermove',move,{passive:true})
  window.addEventListener('pointerdown',move,{passive:true})
  window.addEventListener('blur',reset)
  document.addEventListener('pointerleave',reset)
  raf=requestAnimationFrame(paint)
  return()=>{running=false;cancelAnimationFrame(raf);window.removeEventListener('pointermove',move);window.removeEventListener('pointerdown',move);window.removeEventListener('blur',reset);document.removeEventListener('pointerleave',reset)}
 },[reduced])
 return reduced?<img className="chrome-fallback" src="/turn/14.webp" alt=""/>:<div className="recording"><img src="/turn/14.webp" alt=""/><canvas width="620" height="906" ref={surface}/></div>
}

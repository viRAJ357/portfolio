import {useEffect,useRef} from 'react'

// Each frame is a different view isolated from the supplied screen capture.
export default function RecordedTurn({reduced}:{reduced:boolean}){
 const surface=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const canvas=surface.current
  const ctx=canvas?.getContext('2d')
  if(!canvas||!ctx||reduced)return
  const frames:(HTMLCanvasElement|HTMLImageElement)[]=[]
  const W=620,H=906
  const resize=()=>{
   const rect=canvas.getBoundingClientRect()
   const scale=Math.max(1,Math.min(2,Math.min(rect.width/W,rect.height/H)*Math.min(2,devicePixelRatio||1)))
   const width=Math.round(W*scale),height=Math.round(H*scale)
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
   ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize()
  // Mild alpha-aware detail enhancement at native resolution; no invented texture.
  const enhance=(frame:HTMLImageElement)=>{
   const c=document.createElement('canvas');c.width=W;c.height=H
   const g=c.getContext('2d',{willReadFrequently:true})!
   g.drawImage(frame,0,0,W,H)
   const result=g.getImageData(0,0,W,H),pixels=result.data,original=new Uint8ClampedArray(pixels)
   for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=(y*W+x)*4
    if(original[i+3]<245||original[i-1]<245||original[i+7]<245||original[i-W*4+3]<245||original[i+W*4+3]<245)continue
    for(let k=0;k<3;k++){const q=i+k,v=original[q];const detail=v-(original[q-4]+original[q+4]+original[q-W*4]+original[q+W*4])/4;pixels[q]=v+Math.max(-12,Math.min(12,detail*.28))}
   }
   g.putImageData(result,0,0);return c
  }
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
   const i=Math.round(angle)
   const current=frames[i]||frames[13]
   if(!current)return
   ctx.clearRect(0,0,W,H)
   ctx.globalAlpha=1
   ctx.drawImage(current,0,0,W,H)
   ctx.globalCompositeOperation='source-atop'
   const x=620*(1-angle/32)+90*Math.sin(now*.0017),y=450+light*700+130*Math.cos(now*.0019)
   const glow=ctx.createRadialGradient(x,y,0,x,y,255)
   glow.addColorStop(0,'rgba(123,183,255,.09)')
   glow.addColorStop(.55,'rgba(168,70,255,.035)')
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
    try{await frame.decode();if(running){try{frames[i]=enhance(frame)}catch{frames[i]=frame}}}catch{frames[i]=frames[13]}
   }
  }
  for(let k=0;k<4;k++)void load()
  window.addEventListener('pointermove',move,{passive:true})
  window.addEventListener('pointerdown',move,{passive:true})
  window.addEventListener('blur',reset)
  document.addEventListener('pointerleave',reset)
  raf=requestAnimationFrame(paint)
  return()=>{running=false;observer.disconnect();cancelAnimationFrame(raf);window.removeEventListener('pointermove',move);window.removeEventListener('pointerdown',move);window.removeEventListener('blur',reset);document.removeEventListener('pointerleave',reset)}
 },[reduced])
 return reduced?<img className="chrome-fallback" src="/turn/14.webp" alt=""/>:<div className="recording"><img src="/turn/14.webp" alt=""/><canvas width={620} height={906} ref={surface}/></div>
}

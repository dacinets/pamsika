'use client';
import {useEffect,useRef} from 'react';
/**
 * A silent, looping preview of a client film. It loads nothing until it is near
 * the screen, plays only while visible, and stays on its poster for visitors who
 * prefer reduced motion. The full film, with sound and captions, is one click away.
 */
export function LoopFilm({src,poster,label}:{src:string;poster:string;label:string}){
 const ref=useRef<HTMLVideoElement>(null);
 useEffect(()=>{
  const v=ref.current;if(!v||!('IntersectionObserver' in window))return;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const io=new IntersectionObserver(([e])=>{
   if(e.isIntersecting){if(!v.src)v.src=src;v.play().catch(()=>{});}
   else v.pause();
  },{rootMargin:'200px 0px',threshold:.15});
  io.observe(v);
  return()=>io.disconnect();
 },[src]);
 return <video ref={ref} className="loop-film" poster={poster} muted loop playsInline preload="none" aria-label={label}/>;
}

'use client';
import {useEffect,useState,type MouseEvent} from 'react';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ArrowRight,ShoppingBag} from 'lucide-react';
export default function FloatingOrderButton(){
 const [overStory,setOverStory]=useState(true);
 const [productsVisible,setProductsVisible]=useState(false);
 useEffect(()=>{
  let frame=0;
  const update=()=>{
   frame=0;
   const scene=document.querySelector('.cinematic-scene');
   const rect=scene?.getBoundingClientRect();
   const y=window.innerHeight-80;
   const story=!!rect&&rect.top<=y&&rect.bottom>=y;
   setOverStory(story);
   // Hidden from the end of the story until the product cards have scrolled past.
   const cards=document.querySelector('.shop-grid')?.getBoundingClientRect();
   setProductsVisible(!!rect&&!!cards&&!story&&rect.bottom<y&&cards.bottom>120);
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
  update();window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);};
 },[]);
 function jumpToProducts(event:MouseEvent<HTMLAnchorElement>){
  const products=document.getElementById('producten');
  if(!products)return;
  event.preventDefault();
  ScrollTrigger.refresh();
  const align=()=>{
   const header=document.querySelector('.opening-header')?.getBoundingClientRect().height||0;
   window.scrollTo({top:products.getBoundingClientRect().top+window.scrollY-header,behavior:'instant'});
   ScrollTrigger.update();
   ScrollTrigger.getById('pluqr-story')?.getTween()?.progress(1);
  };
  align();requestAnimationFrame(align);
  window.history.replaceState(null,'','#producten');
 }
 if(productsVisible)return null;
 return <a className={`story-order-button floating-order-button${overStory?' is-over-story':''}`} href="#producten" onClick={jumpToProducts} lang="nl">Bestel nu <ShoppingBag size={21} aria-hidden="true"/><ArrowRight size={20} aria-hidden="true"/></a>;
}

'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Mail, MapPin, Menu, Phone, X } from 'lucide-react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import BrandLogo from './BrandLogo';
import { socialLinks } from './SocialLinks';
import { CartButton } from './CartProvider';
import { site } from '../lib/seo/site';
// Shown next to the logo on large screens.
const inlineLinks=[['/over-pluqr','Over PLUQR'],['/#producten','Onze oliebollen']] as const;
// The full-screen menu on smaller screens.
const links=[['/#producten','Onze oliebollen'],['/over-pluqr','Over PLUQR'],['/#experience','De beleving'],['mailto:info@pluqr.nl?subject=Zakelijke%20bestelling%20PLUQR','Zakelijk bestellen']] as const;
// `dark` shows the green logo for the light homepage header.
export default function Navbar({dark=false}:{dark?:boolean}) {
 const [open,setOpen] = useState(false);
 const [scrolled,setScrolled]=useState(false);
 useEffect(()=>{
  const update=()=>setScrolled(window.scrollY>24);
  update();window.addEventListener('scroll',update,{passive:true});
  return()=>window.removeEventListener('scroll',update);
 },[]);
 const button = useRef<HTMLButtonElement>(null);
 const closeButton=useRef<HTMLButtonElement>(null);
 const headerRef=useRef<HTMLElement>(null);
 // The full-screen menu locks page scrolling, takes focus, and closes when the screen grows to the inline layout.
 useEffect(()=>{
  if(!open)return;
  const root=document.documentElement;
  const previous=root.style.overflow;
  root.style.overflow='hidden';
  closeButton.current?.focus();
  const wide=window.matchMedia('(min-width: 1025px)');
  const resize=()=>{if(wide.matches)setOpen(false);};
  wide.addEventListener('change',resize);
  return()=>{root.style.overflow=previous;wide.removeEventListener('change',resize);};
 },[open]);
 function close(){setOpen(false);button.current?.focus();}
 useLayoutEffect(()=>{
  const header=button.current?.closest('.opening-header');
  if(!header)return;
  let frame=0;
  let previousHeight=-1;
  const update=()=>{
   const height=header.getBoundingClientRect().height;
   if(height===previousHeight)return;
   previousHeight=height;
   document.documentElement.style.setProperty('--site-header-height',`${height}px`);
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>ScrollTrigger.refresh());
  };
  update();
  const observer=new ResizeObserver(update);observer.observe(header);
  return()=>{observer.disconnect();cancelAnimationFrame(frame);};
 },[]);
 useEffect(() => { const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape' && open)close();};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[open]);
 // The menu is rendered on <body> so it covers the whole screen above every pinned scene.
 const overlay=open&&createPortal(<div id="site-menu" className="menu-overlay" role="dialog" aria-modal="true" aria-label="Menu">
  <div className="menu-overlay-top" onClick={event=>{if((event.target as Element).closest('.brand-logo'))setOpen(false);}}><BrandLogo className="brand-logo-inverse"/><button ref={closeButton} type="button" className="menu-overlay-close" aria-label="Menu sluiten" onClick={close}><X size={22} aria-hidden="true"/></button></div>
  <nav aria-label="Hoofdnavigatie"><ol className="menu-overlay-links">{links.map(([href,label],index)=><li key={href} style={{'--i':index} as React.CSSProperties}><a href={href} onClick={()=>setOpen(false)}>{label}</a></li>)}</ol></nav>
  <div className="menu-overlay-footer">
   <a className="menu-overlay-cta" href="/#producten" onClick={()=>setOpen(false)}>Bestel oliebollen <ArrowRight size={18} aria-hidden="true"/></a>
   <ul className="menu-overlay-contact">
    <li><MapPin size={15} aria-hidden="true"/>Gratis afhalen · Pretoriusstraat 35, Amsterdam</li>
    <li><Phone size={15} aria-hidden="true"/><a href={`tel:${site.telephone}`}>085 – 301 5920</a></li>
    <li><Mail size={15} aria-hidden="true"/><a href={`mailto:${site.email}`}>{site.email}</a></li>
   </ul>
   <ul className="menu-overlay-social" aria-label="PLUQR op sociale media">{socialLinks.map(({name,href,icon})=><li key={name}><a href={href} target="_blank" rel="noopener noreferrer" aria-label={`PLUQR op ${name} (opent in nieuw tabblad)`}>{icon}</a></li>)}</ul>
  </div>
 </div>,document.body);
 return <header ref={headerRef} className={`cinema-nav${scrolled?' is-scrolled':''}`}><button className="nav-menu-button" ref={button} aria-expanded={open} aria-controls="site-menu" aria-label="Menu openen" onClick={()=>setOpen(true)}><Menu size={21}/></button><BrandLogo dark={dark}/><nav className="nav-inline" aria-label="Hoofdnavigatie">{inlineLinks.map(([href,label])=><a key={href} href={href}>{label}</a>)}</nav><div className="nav-right"><CartButton/></div>{overlay}</header>;
}

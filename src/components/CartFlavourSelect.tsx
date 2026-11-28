'use client';
import {useEffect,useId,useRef,useState,type KeyboardEvent} from 'react';
import {Check,ChevronDown} from 'lucide-react';
interface Option{id:string;title:string;availableForSale:boolean}
interface Props{label:string;value:string;options:Option[];disabled?:boolean;onChange:(id:string)=>void}
// A dropdown that always opens below the field; native selects on macOS open over it instead.
export default function CartFlavourSelect({label,value,options,disabled=false,onChange}:Props){
 const id=useId();
 const root=useRef<HTMLDivElement>(null);
 const button=useRef<HTMLButtonElement>(null);
 const [open,setOpen]=useState(false);
 const current=options.find(option=>option.id===value);
 useEffect(()=>{
  if(!open)return;
  const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false);};
  document.addEventListener('pointerdown',outside);
  root.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
  return()=>document.removeEventListener('pointerdown',outside);
 },[open]);
 function choose(option:Option){
  setOpen(false);button.current?.focus();
  if(option.id!==value)onChange(option.id);
 }
 function keys(event:KeyboardEvent<HTMLUListElement>){
  const items=[...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
  const index=items.indexOf(document.activeElement as HTMLButtonElement);
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setOpen(false);button.current?.focus();}
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();items[(index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();}
  if(event.key==='Tab')setOpen(false);
 }
 return <div ref={root} className={`cart-flavour-select${open?' is-open':''}`}>
  <span className="cart-flavour-select-label" id={`${id}-label`}>Smaak</span>
  <div className="cart-flavour-select-field">
  <button ref={button} type="button" className="cart-flavour-select-button" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`} aria-labelledby={`${id}-label ${id}-value`} onClick={()=>setOpen(value=>!value)}>
   <span id={`${id}-value`}>{current?.title||'Kies een smaak'}</span><ChevronDown size={16} aria-hidden="true"/>
  </button>
  {open&&<ul id={`${id}-list`} role="listbox" aria-label={label} className="cart-flavour-select-list" onKeyDown={keys}>
   {options.map(option=>{const active=option.id===value;const soldOut=!option.availableForSale&&!active;return <li key={option.id} role="presentation">
    <button type="button" role="option" aria-selected={active} disabled={soldOut} onClick={()=>choose(option)}><span>{option.title}{soldOut?' · Uitverkocht':''}</span>{active&&<Check size={15} aria-hidden="true"/>}</button>
   </li>;})}
  </ul>}
  </div>
 </div>;
}

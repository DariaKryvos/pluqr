'use client';
import {useEffect,useRef,useState} from 'react';
import {Clock} from 'lucide-react';
import {formatPickupDate,pickupDays} from '../lib/delivery/pickup';
import DateCalendar from './DateCalendar';
interface Props{value:string|null;onChange:(date:string|null)=>void;reveal?:boolean}
// Only a day is chosen: the order can be collected any time within that day's pickup hours.
export default function PickupDatePicker({value,onChange,reveal=false}:Props){
 const root=useRef<HTMLDivElement>(null);
 // Days depend on the current time, so they are worked out in the browser after mount.
 const [days,setDays]=useState<string[]|null>(null);
 useEffect(()=>{
  const next=pickupDays();setDays(next);
  if(value&&!next.includes(value))onChange(null);
 // Recalculate only when the picker opens; the server rechecks the day at checkout.
 },[]);
 // The calendar exists only once the days are known, so scroll to it from here.
 useEffect(()=>{
  if(reveal&&days?.length)root.current?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
 },[days]);
 if(!days)return null;
 if(!days.length)return <p className="dlv-slot-empty">Er zijn op dit moment geen afhaaldagen beschikbaar.</p>;
 return <div ref={root} className="dlv-slots">
  <p className="dlv-label">Kies een afhaaldag</p>
  <DateCalendar dates={days} value={value??undefined} onSelect={onChange}/>
  <p className={`dlv-slot-summary${value?' is-set':''}`} role="status" aria-live="polite"><Clock size={15} aria-hidden="true"/>{value?<span>Afhalen op <strong>{formatPickupDate(value)}</strong></span>:<span>Kies een afhaaldag in de kalender.</span>}</p>
 </div>;
}

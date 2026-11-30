'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {Clock} from 'lucide-react';
import {formatPickupSlot,pickupDays,type PickupDay} from '../lib/delivery/pickup';
import DateCalendar from './DateCalendar';
export interface PickupSlot{date:string;time:string}
interface Props{value:PickupSlot|null;onChange:(slot:PickupSlot|null)=>void;reveal?:boolean}
export default function PickupSlotPicker({value,onChange,reveal=false}:Props){
 const id=useId();
 const root=useRef<HTMLDivElement>(null);
 // Slots depend on the current time, so they are worked out in the browser after mount.
 const [days,setDays]=useState<PickupDay[]|null>(null);
 const [date,setDate]=useState(value?.date);
 useEffect(()=>{
  const next=pickupDays();setDays(next);
  if(value&&!next.some(day=>day.date===value.date&&day.slots.includes(value.time))){onChange(null);setDate(undefined);}
 // Recalculate only when the picker opens; the server rechecks the moment at checkout.
 },[]);
 // The calendar exists only once the days are known, so scroll to it from here.
 useEffect(()=>{
  if(reveal&&days?.length)root.current?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
 },[days]);
 if(!days)return null;
 if(!days.length)return <p className="dlv-slot-empty">Er zijn op dit moment geen afhaalmomenten beschikbaar.</p>;
 const day=date?days.find(item=>item.date===date):undefined;
 return <div ref={root} className="dlv-slots">
  <DateCalendar dates={days.map(item=>item.date)} value={date} onSelect={cell=>{setDate(cell);if(value?.date!==cell)onChange(null);}}/>
  {day?<fieldset>
   <legend className="dlv-label">Kies een tijd op {day.label}</legend>
   <div className="dlv-times">{day.slots.map(time=><label key={time} className={value?.date===day.date&&value.time===time?'is-active':''}><input type="radio" className="sr-only" name={`${id}-time`} checked={value?.date===day.date&&value.time===time} onChange={()=>onChange({date:day.date,time})}/>{time}</label>)}</div>
  </fieldset>:null}
  <p className={`dlv-slot-summary${value?' is-set':''}`} role="status" aria-live="polite"><Clock size={15} aria-hidden="true"/>{value?<span>Afhalen op <strong>{formatPickupSlot(value.date,value.time)}</strong></span>:<span>{day?'Kies een tijd om verder te gaan.':'Kies een afhaaldag in de kalender.'}</span>}</p>
 </div>;
}

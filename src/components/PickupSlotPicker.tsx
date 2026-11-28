'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Clock} from 'lucide-react';
import {dayLabel,formatPickupSlot,pickupDays,type PickupDay} from '../lib/delivery/pickup';
export interface PickupSlot{date:string;time:string}
interface Props{value:PickupSlot|null;onChange:(slot:PickupSlot|null)=>void;reveal?:boolean}
const weekdays=['ma','di','wo','do','vr','za','zo'];
export default function PickupSlotPicker({value,onChange,reveal=false}:Props){
 const id=useId();
 const root=useRef<HTMLDivElement>(null);
 // Slots depend on the current time, so they are worked out in the browser after mount.
 const [days,setDays]=useState<PickupDay[]|null>(null);
 const [date,setDate]=useState(value?.date);
 const [month,setMonth]=useState<string>();
 useEffect(()=>{
  const next=pickupDays();setDays(next);
  if(value&&!next.some(day=>day.date===value.date&&day.slots.includes(value.time))){onChange(null);setDate(undefined);}
  setMonth((next.find(day=>day.date===value?.date)??next[0])?.date.slice(0,7));
 // Recalculate only when the picker opens; the server rechecks the moment at checkout.
 },[]);
 // The calendar exists only once the days are known, so scroll to it from here.
 useEffect(()=>{
  if(reveal&&days?.length)root.current?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
 },[days]);
 if(!days)return null;
 if(!days.length||!month)return <p className="dlv-slot-empty">Er zijn op dit moment geen afhaalmomenten beschikbaar.</p>;
 const open=new Map(days.map(day=>[day.date,day]));
 const months=[...new Set(days.map(day=>day.date.slice(0,7)))];
 const monthIndex=months.indexOf(month);
 const [year,monthNumber]=month.split('-').map(Number);
 const lead=(new Date(Date.UTC(year,monthNumber-1,1)).getUTCDay()+6)%7;
 const length=new Date(Date.UTC(year,monthNumber,0)).getUTCDate();
 const cells=Array.from({length},(_,index)=>`${month}-${String(index+1).padStart(2,'0')}`);
 const day=date?open.get(date):undefined;
 return <div ref={root} className="dlv-slots">
  <div className="dlv-calendar" role="group" aria-labelledby={`${id}-month`}>
   <div className="dlv-calendar-head">
    <button type="button" aria-label="Vorige maand" disabled={monthIndex<=0} onClick={()=>setMonth(months[monthIndex-1])}><ChevronLeft size={16} aria-hidden="true"/></button>
    <strong id={`${id}-month`}>{dayLabel(`${month}-01`,{month:'long',year:'numeric'})}</strong>
    <button type="button" aria-label="Volgende maand" disabled={monthIndex>=months.length-1} onClick={()=>setMonth(months[monthIndex+1])}><ChevronRight size={16} aria-hidden="true"/></button>
   </div>
   <div className="dlv-calendar-grid">
    {weekdays.map(name=><span key={name} className="dlv-weekday" aria-hidden="true">{name}</span>)}
    {Array.from({length:lead},(_,index)=><span key={`blank-${index}`} aria-hidden="true"/>)}
    {cells.map(cell=>{const available=open.has(cell);const active=cell===date;return <button key={cell} type="button" className={`dlv-date${active?' is-active':''}`} disabled={!available} aria-pressed={active} aria-label={`${dayLabel(cell,{weekday:'long',day:'numeric',month:'long'})}${available?'':', niet beschikbaar'}`} onClick={()=>{setDate(cell);if(value?.date!==cell)onChange(null);}}>{Number(cell.slice(8))}</button>;})}
   </div>
  </div>
  {day?<fieldset>
   <legend className="dlv-label">Kies een tijd op {day.label}</legend>
   <div className="dlv-times">{day.slots.map(time=><label key={time} className={value?.date===day.date&&value.time===time?'is-active':''}><input type="radio" className="sr-only" name={`${id}-time`} checked={value?.date===day.date&&value.time===time} onChange={()=>onChange({date:day.date,time})}/>{time}</label>)}</div>
  </fieldset>:null}
  <p className={`dlv-slot-summary${value?' is-set':''}`} role="status" aria-live="polite"><Clock size={15} aria-hidden="true"/>{value?<span>Afhalen op <strong>{formatPickupSlot(value.date,value.time)}</strong></span>:<span>{day?'Kies een tijd om verder te gaan.':'Kies een afhaaldag in de kalender.'}</span>}</p>
 </div>;
}

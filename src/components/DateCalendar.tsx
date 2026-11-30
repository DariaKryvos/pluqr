'use client';
import {useId,useState} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {dayLabel} from '../lib/delivery/pickup';
interface Props{dates:string[];value?:string;onSelect:(date:string)=>void}
const weekdays=['ma','di','wo','do','vr','za','zo'];
// Month calendar where only the given YYYY-MM-DD dates can be chosen. Shared by pickup and delivery.
export default function DateCalendar({dates,value,onSelect}:Props){
 const id=useId();
 const months=[...new Set(dates.map(date=>date.slice(0,7)))];
 const [month,setMonth]=useState((value&&dates.includes(value)?value:dates[0]).slice(0,7));
 const open=new Set(dates);
 const monthIndex=months.indexOf(month);
 const [year,monthNumber]=month.split('-').map(Number);
 const lead=(new Date(Date.UTC(year,monthNumber-1,1)).getUTCDay()+6)%7;
 const length=new Date(Date.UTC(year,monthNumber,0)).getUTCDate();
 const cells=Array.from({length},(_,index)=>`${month}-${String(index+1).padStart(2,'0')}`);
 return <div className="dlv-calendar" role="group" aria-labelledby={`${id}-month`}>
  <div className="dlv-calendar-head">
   <button type="button" aria-label="Vorige maand" disabled={monthIndex<=0} onClick={()=>setMonth(months[monthIndex-1])}><ChevronLeft size={16} aria-hidden="true"/></button>
   <strong id={`${id}-month`}>{dayLabel(`${month}-01`,{month:'long',year:'numeric'})}</strong>
   <button type="button" aria-label="Volgende maand" disabled={monthIndex>=months.length-1} onClick={()=>setMonth(months[monthIndex+1])}><ChevronRight size={16} aria-hidden="true"/></button>
  </div>
  <div className="dlv-calendar-grid">
   {weekdays.map(name=><span key={name} className="dlv-weekday" aria-hidden="true">{name}</span>)}
   {Array.from({length:lead},(_,index)=><span key={`blank-${index}`} aria-hidden="true"/>)}
   {cells.map(cell=>{const available=open.has(cell);const active=cell===value;return <button key={cell} type="button" className={`dlv-date${active?' is-active':''}`} disabled={!available} aria-pressed={active} aria-label={`${dayLabel(cell,{weekday:'long',day:'numeric',month:'long'})}${available?'':', niet beschikbaar'}`} onClick={()=>onSelect(cell)}>{Number(cell.slice(8))}</button>;})}
  </div>
 </div>;
}

'use client';
import {useEffect,useState} from 'react';
import {Clock} from 'lucide-react';
import {deliveryDays,formatDeliveryDate} from '../lib/delivery/pickup';
import DateCalendar from './DateCalendar';
interface Props{value:string|null;onChange:(date:string|null)=>void}
// Only a day is chosen: delivery runs 13:00–19:00 and the courier calls ahead with the exact time.
export default function DeliveryDatePicker({value,onChange}:Props){
 // Days depend on the current time, so they are worked out in the browser after mount.
 const [days,setDays]=useState<string[]|null>(null);
 useEffect(()=>{
  const next=deliveryDays();setDays(next);
  if(value&&!next.includes(value))onChange(null);
 // Recalculate only when the picker opens; the server rechecks the day at checkout.
 },[]);
 if(!days)return null;
 if(!days.length)return <p className="dlv-slot-empty">Er zijn op dit moment geen bezorgdagen beschikbaar.</p>;
 return <div className="dlv-slots">
  <p className="dlv-label">Kies een bezorgdag</p>
  <DateCalendar dates={days} value={value??undefined} onSelect={onChange}/>
  <p className={`dlv-slot-summary${value?' is-set':''}`} role="status" aria-live="polite"><Clock size={15} aria-hidden="true"/>{value?<span>Bezorgen op <strong>{formatDeliveryDate(value)}</strong>. De bezorger belt je vooraf met het tijdstip.</span>:<span>Kies een bezorgdag in de kalender.</span>}</p>
 </div>;
}

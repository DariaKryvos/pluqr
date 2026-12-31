'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {AlertCircle,CheckCircle2,Clock,Loader2,MapPin,MapPinOff,Store,Truck} from 'lucide-react';
import type {DeliveryResult} from '../lib/delivery/check';
import PickupDatePicker from './PickupDatePicker';
import DeliveryDatePicker from './DeliveryDatePicker';
import SoldOutNotice from './SoldOutNotice';
import {deliveryDays} from '../lib/delivery/pickup';
interface Props{pickup:boolean;onPickup:(value:boolean)=>void;onVerified:(postcode:string|null)=>void;pickupDate:string|null;onPickupDate:(date:string|null)=>void;deliveryDate:string|null;onDeliveryDate:(date:string|null)=>void}
export default function CartDeliveryOptions({pickup,onPickup,onVerified,pickupDate,onPickupDate,deliveryDate,onDeliveryDate}:Props){
 const id=useId();
 const [postcode,setPostcode]=useState('');
 const [result,setResult]=useState<DeliveryResult|null>(null);
 const [checking,setChecking]=useState(false);
 const [blurred,setBlurred]=useState(false);
 // A postcode outside the zone leaves pickup as the only option until the customer changes it.
 const [outOfZone,setOutOfZone]=useState<string|null>(null);
 // Only a customer choosing pickup scrolls to the calendar, not a cart that opens with pickup already set.
 const [reveal,setReveal]=useState(false);
 // With no delivery day left there is nothing to check a postcode for; worked out after mount because it depends on the time.
 const [soldOut,setSoldOut]=useState(false);
 useEffect(()=>{setSoldOut(!deliveryDays().length);},[]);
 function choose(value:boolean){setReveal(value);onPickup(value);}
 // The parent recreates onPickup every render, so the check effect reads it through a ref.
 const choosePickup=useRef(onPickup);
 useEffect(()=>{choosePickup.current=onPickup;});
 useEffect(()=>{try{setPostcode(sessionStorage.getItem('pluqr-delivery-postcode')||'');}catch{}},[]);
 useEffect(()=>{
  onVerified(null);setResult(null);
  const normalized=postcode.replace(/\s/g,'').toUpperCase();
  if(pickup||!(/^[1-9][0-9]{3}[A-Z]{2}$/).test(normalized)){setChecking(false);return;}
  const controller=new AbortController();setChecking(true);
  const timer=setTimeout(async()=>{
   try{
    const response=await fetch('/api/delivery/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({postcode:normalized}),signal:controller.signal});
    if(!response.ok)throw new Error();
    const data:DeliveryResult=await response.json();
    if(controller.signal.aborted)return;
    setResult(data);onVerified(data.status==='available'?normalized:null);
    if(data.status==='unavailable'){setOutOfZone(normalized.replace(/^(\d{4})/,'$1 '));choosePickup.current(true);}
   }catch{if(!controller.signal.aborted)setResult({status:'error'});}
   finally{if(!controller.signal.aborted)setChecking(false);}
  },0);
  return()=>{clearTimeout(timer);controller.abort();};
 },[postcode,pickup,onVerified]);
 const normalized=postcode.replace(/\s/g,'').toUpperCase();
 const formatInvalid=!!normalized&&!/^[1-9][0-9]{3}[A-Z]{2}$/.test(normalized)&&(blurred||normalized.length>=6);
 const invalid=formatInvalid||result?.status==='invalid';
 const outside=result?.status==='unavailable';
 const failed=result?.status==='error'||result?.status==='unconfigured';
 const available=result?.status==='available';
 const warning=invalid||outside||failed;
 const pickupOnly=pickup&&!!outOfZone;
 const heading=checking?'Postcode controleren…':formatInvalid?'Ongeldige postcode':invalid?'Postcode niet gevonden':outside?'Buiten ons bezorggebied':failed?'Controle tijdelijk niet beschikbaar':available?'We bezorgen bij jou':'Bezorgen we bij jou?';
 const detail=checking?'Even geduld.':formatInvalid?'Vul 4 cijfers en 2 letters in, bijvoorbeeld 1106 AK.':invalid?'We vinden geen adres bij deze postcode. Controleer de cijfers en letters.':outside?'Op deze postcode bezorgen we niet. Je kunt wel gratis afhalen in Amsterdam.':failed?'Probeer het opnieuw of kies gratis afhalen.':available?'Je adres vul je in bij het afrekenen.':'Vul je postcode in, we checken het direct.';
 return <section className="dlv" aria-label="Bezorgen of afhalen">
  {pickupOnly?<p className="dlv-out-of-zone" role="status"><span className="dlv-out-of-zone-icon"><MapPinOff size={18} aria-hidden="true"/></span><span><strong className="dlv-out-of-zone-title">Geen bezorging op {outOfZone}</strong>Dit adres ligt buiten ons bezorggebied. Je kunt je bestelling wel gratis afhalen in Amsterdam. <button type="button" onClick={()=>{setOutOfZone(null);setPostcode('');try{sessionStorage.removeItem('pluqr-delivery-postcode');}catch{}choose(false);requestAnimationFrame(()=>document.getElementById(id)?.focus());}}>Andere postcode</button></span></p>:<fieldset className="dlv-methods">
   <legend>Hoe wil je het ontvangen?</legend>
   <label className="dlv-method"><input type="radio" name={`${id}-method`} checked={!pickup} onChange={()=>choose(false)}/><Truck size={20} strokeWidth={1.6} aria-hidden="true"/><span><strong>Bezorgen</strong><small>Op jouw adres</small></span></label>
   <label className="dlv-method"><input type="radio" name={`${id}-method`} checked={pickup} onChange={()=>choose(true)}/><Store size={20} strokeWidth={1.6} aria-hidden="true"/><span><strong>Afhalen</strong><small>Gratis</small></span></label>
  </fieldset>}
  {pickup?<div className="dlv-panel">
   <div className="dlv-pickup">
    <MapPin size={18} aria-hidden="true"/>
    <div><strong>{pickupOnly?'Gratis afhalen · ':''}Pretoriusstraat 35</strong><p>1092 EZ Amsterdam</p><small>Kies ook ‘Afhalen’ bij het afrekenen.</small></div>
   </div>
   <p className="dlv-delivery-time"><Clock size={15} aria-hidden="true"/><span>Afhalen kan tussen <strong>09:00 en 15:00</strong>. Kom langs wanneer het jou uitkomt.</span></p>
   <PickupDatePicker value={pickupDate} onChange={onPickupDate} reveal={reveal}/>
  </div>:soldOut?<div className="dlv-panel"><SoldOutNotice/></div>:<div className="dlv-panel">
   <label className="dlv-label" htmlFor={id}>Postcode</label>
   <div className={`dlv-field${available?' is-ok':''}${warning?' is-warning':''}`}>
    <input id={id} aria-invalid={invalid||outside} aria-describedby={`${id}-result`} autoComplete="postal-code" name="postal-code" placeholder="1234 AB" maxLength={7} value={postcode} onBlur={()=>setBlurred(true)} onChange={event=>{onVerified(null);setResult(null);setBlurred(false);setPostcode(event.target.value);try{sessionStorage.setItem('pluqr-delivery-postcode',event.target.value);}catch{}}}/>
    {checking?<Loader2 className="dlv-spin" size={18} aria-hidden="true"/>:available?<CheckCircle2 size={18} aria-hidden="true"/>:warning?<AlertCircle size={18} aria-hidden="true"/>:null}
   </div>
   <div id={`${id}-result`} className={`dlv-status${available?' is-ok':''}${warning?' is-warning':''}`} role="status" aria-live="polite" aria-atomic="true">
    <strong>{heading}</strong> <span>{detail}</span>
    {failed&&<button type="button" className="dlv-switch" onClick={()=>choose(true)}>Kies gratis afhalen →</button>}
   </div>
   <p className="dlv-delivery-time"><Clock size={15} aria-hidden="true"/><span>We bezorgen tussen <strong>13:00 en 19:00</strong>. De bezorger belt je vooraf om het tijdstip door te geven.</span></p>
   {available&&<DeliveryDatePicker value={deliveryDate} onChange={onDeliveryDate}/>}
  </div>}
 </section>;
}

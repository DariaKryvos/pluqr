'use client';
import {useState,type SubmitEvent} from 'react';
import {ArrowRight,CheckCircle2,Loader2} from 'lucide-react';
// The request is emailed to PLUQR, who replies by email; nothing is ordered or paid here.
export default function BusinessRequestForm(){
 const [state,setState]=useState<'idle'|'sending'|'sent'>('idle');
 const [error,setError]=useState<string|null>(null);
 async function submit(event:SubmitEvent<HTMLFormElement>){
  event.preventDefault();
  if(state==='sending')return;
  setState('sending');setError(null);
  const body=Object.fromEntries(new FormData(event.currentTarget));
  try{
   const response=await fetch('/api/business-request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
   const result=await response.json().catch(()=>null);
   if(!response.ok)throw new Error(result?.error?.message||'Je aanvraag kon niet worden verstuurd. Probeer het opnieuw.');
   setState('sent');
  }catch(failure){setError(failure instanceof Error?failure.message:'Je aanvraag kon niet worden verstuurd. Probeer het opnieuw.');setState('idle');}
 }
 if(state==='sent')return <div className="business-sent" role="status"><CheckCircle2 size={28} aria-hidden="true"/><h2>Bedankt voor je aanvraag!</h2><p>We hebben je bericht ontvangen en reageren binnen één werkdag per e-mail.</p></div>;
 return <form className="business-form" onSubmit={submit}>
  <div className="business-form-grid">
   <label><span>Naam *</span><input name="name" required maxLength={100} autoComplete="name"/></label>
   <label><span>Bedrijf</span><input name="company" maxLength={120} autoComplete="organization"/></label>
   <label><span>E-mail *</span><input name="email" type="email" required maxLength={200} autoComplete="email"/></label>
   <label><span>Telefoon</span><input name="phone" type="tel" maxLength={40} autoComplete="tel"/></label>
   <label><span>Gewenste datum</span><input name="date" type="date"/></label>
   <label><span>Bezorgen of afhalen</span><select name="method" defaultValue=""><option value="">Maak een keuze</option><option>Bezorgen</option><option>Afhalen</option><option>Weet ik nog niet</option></select></label>
   <label className="business-form-wide"><span>Aantal oliebollen of pakketten</span><input name="quantity" maxLength={200} placeholder="Bijvoorbeeld 200 oliebollen of 10 Party packs"/></label>
   <label className="business-form-wide"><span>Bericht</span><textarea name="message" rows={5} maxLength={2000} placeholder="Vertel ons over je gelegenheid, wensen of vragen."/></label>
   {/* Hidden from people; bots that fill it are ignored by the server. */}
   <label className="business-form-trap" aria-hidden="true"><span>Website</span><input name="website" tabIndex={-1} autoComplete="off"/></label>
  </div>
  {error&&<p className="shop-error" role="alert">{error}</p>}
  <button type="submit" className="business-form-submit" disabled={state==='sending'}>{state==='sending'?<><Loader2 className="dlv-spin" size={17} aria-hidden="true"/> Versturen…</>:<>Aanvraag versturen <ArrowRight size={17} aria-hidden="true"/></>}</button>
  <p className="business-form-note">We reageren binnen één werkdag. Je zit nergens aan vast.</p>
 </form>;
}

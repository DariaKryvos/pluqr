import 'server-only';
import {ShopifyError} from '../shopify/errors.ts';

export interface BusinessRequest {name:string; company:string; email:string; phone:string; date:string; quantity:string; method:string; message:string}
const limits:Record<keyof BusinessRequest,number>={name:100,company:120,email:200,phone:40,date:10,quantity:200,method:20,message:2000};
const invalid=(message:string)=>new ShopifyError('INVALID_REQUEST',message,422);

export function parseBusinessRequest(body:unknown):BusinessRequest|null{
  if(!body||typeof body!=='object')throw invalid('Vul het formulier opnieuw in.');
  const input=body as Record<string,unknown>;
  // Bots fill every field; people never see this one. A filled trap is accepted silently but not sent.
  if(typeof input.website==='string'&&input.website.trim())return null;
  const text=(key:keyof BusinessRequest)=>{
    const value=typeof input[key]==='string'?(input[key] as string).trim():'';
    if(value.length>limits[key])throw invalid('Een van de velden is te lang.');
    // Only the message may span lines; everything else ends up in the subject or a single line.
    return key==='message'?value:value.replace(/\s+/g,' ');
  };
  const request={name:text('name'),company:text('company'),email:text('email'),phone:text('phone'),date:text('date'),quantity:text('quantity'),method:text('method'),message:text('message')};
  if(!request.name)throw invalid('Vul je naam in.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(request.email))throw invalid('Vul een geldig e-mailadres in.');
  if(request.date&&!/^\d{4}-\d{2}-\d{2}$/.test(request.date))throw invalid('Kies een geldige datum.');
  if(request.method&&!['Bezorgen','Afhalen','Weet ik nog niet'].includes(request.method))throw invalid('Kies bezorgen of afhalen.');
  if(!request.quantity&&!request.message)throw invalid('Vertel ons wat je wilt bestellen.');
  return request;
}

export function formatBusinessRequest(request:BusinessRequest){
  const date=request.date?new Intl.DateTimeFormat('nl-NL',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${request.date}T00:00:00Z`)):'';
  const rows:[string,string][]=[['Naam',request.name],['Bedrijf',request.company],['E-mail',request.email],['Telefoon',request.phone],['Gewenste datum',date],['Aantal',request.quantity],['Bezorgen of afhalen',request.method]];
  const subject=`Zakelijke aanvraag: ${request.company||request.name}`;
  const details=rows.filter(([,value])=>value).map(([label,value])=>`${label}: ${value}`).join('\n');
  const text=[details,request.message&&`Bericht:\n${request.message}`,'Beantwoord deze e-mail om direct te reageren.'].filter(Boolean).join('\n\n');
  return {subject,text};
}

export async function sendBusinessRequest(request:BusinessRequest){
  const key=process.env.RESEND_API_KEY?.trim();
  if(!key)throw new ShopifyError('UNCONFIGURED','Het formulier werkt op dit moment niet. Mail ons via info@pluqr.nl.',503);
  const {subject,text}=formatBusinessRequest(request);
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000),body:JSON.stringify({
    from:process.env.BUSINESS_REQUEST_FROM?.trim()||'PLUQR website <zakelijk@pluqr.nl>',
    to:[process.env.BUSINESS_REQUEST_TO?.trim()||'info@pluqr.nl'],
    reply_to:request.email,subject,text,
  })}).catch(()=>null);
  if(!response?.ok)throw new ShopifyError('SEND_FAILED','Je aanvraag kon niet worden verstuurd. Probeer het opnieuw of mail ons via info@pluqr.nl.',502);
}

import 'server-only';
import {checkPostcodeDelivery} from './check.ts';
import {ShopifyError} from '../shopify/errors.ts';
import {formatDeliveryDate,formatPickupSlot,isDeliveryDate,isPickupSlot} from './pickup.ts';
// `slot` is the pickup moment {date,time} for pickup, or the YYYY-MM-DD delivery day for delivery.
export async function validateDeliveryChoice(method:unknown,input:unknown,slot?:unknown,now=new Date()){
 if(method!=='pickup'&&method!=='delivery')throw new ShopifyError('INVALID_REQUEST','Kies bezorgen of gratis afhalen.',400);
 if(method==='pickup'){
  const {date,time}=slot&&typeof slot==='object'?slot as {date?:unknown;time?:unknown}:{};
  if(!isPickupSlot(date,time,now))throw new ShopifyError('PICKUP_SLOT_INVALID','Kies een beschikbare afhaaldag en -tijd.',422);
  return {method,postcode:null,pickup:formatPickupSlot(date as string,time as string)};
 }
 const postcode=typeof input==='string'?input.replace(/\s/g,'').toUpperCase():'';
 const result=await checkPostcodeDelivery(postcode);
 if(result.status!=='available')throw new ShopifyError('DELIVERY_NOT_AVAILABLE',result.status==='unavailable'?'Dit adres valt buiten ons bezorggebied. Kies gratis afhalen.':result.status==='invalid'?'Vul een geldige bezorgpostcode in.':'Je bezorgpostcode kon niet worden gecontroleerd. Probeer opnieuw of kies afhalen.',422);
 if(!isDeliveryDate(slot,now))throw new ShopifyError('DELIVERY_DATE_INVALID','Kies een beschikbare bezorgdag.',422);
 return {method,postcode,delivery:formatDeliveryDate(slot as string)};
}

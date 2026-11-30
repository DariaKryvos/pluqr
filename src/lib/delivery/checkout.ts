import 'server-only';
import {checkPostcodeDelivery} from './check.ts';
import {ShopifyError} from '../shopify/errors.ts';
import {formatDeliveryDate,formatPickupDate,isDeliveryDate,isPickupDate} from './pickup.ts';
// `date` is the chosen YYYY-MM-DD pickup or delivery day.
export async function validateDeliveryChoice(method:unknown,input:unknown,date?:unknown,now=new Date()){
 if(method!=='pickup'&&method!=='delivery')throw new ShopifyError('INVALID_REQUEST','Kies bezorgen of gratis afhalen.',400);
 if(method==='pickup'){
  if(!isPickupDate(date,now))throw new ShopifyError('PICKUP_DATE_INVALID','Kies een beschikbare afhaaldag.',422);
  return {method,postcode:null,pickup:formatPickupDate(date as string)};
 }
 const postcode=typeof input==='string'?input.replace(/\s/g,'').toUpperCase():'';
 const result=await checkPostcodeDelivery(postcode);
 if(result.status!=='available')throw new ShopifyError('DELIVERY_NOT_AVAILABLE',result.status==='unavailable'?'Dit adres valt buiten ons bezorggebied. Kies gratis afhalen.':result.status==='invalid'?'Vul een geldige bezorgpostcode in.':'Je bezorgpostcode kon niet worden gecontroleerd. Probeer opnieuw of kies afhalen.',422);
 if(!isDeliveryDate(date,now))throw new ShopifyError('DELIVERY_DATE_INVALID','Kies een beschikbare bezorgdag.',422);
 return {method,postcode,delivery:formatDeliveryDate(date as string)};
}

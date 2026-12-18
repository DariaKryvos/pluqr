import 'server-only';

export type AddressResult =
  | {status:'found'; street:string; houseNumber:string; city:string}
  | {status:'invalid' | 'not-found' | 'error'}
  | {status:'needs-addition'; options:string[]};
interface PdokAddress {straatnaam:string; huis_nlt:string; woonplaatsnaam:string}

// "35-2", "35 h" and "35H" all compare as "352"/"35H", the way PDOK writes huis_nlt without separators.
const compact=(value:string)=>value.toUpperCase().replace(/[^0-9A-Z]/g,'');
export function parseHouseNumber(input:unknown){
  if(typeof input!=='string')return null;
  const match=input.trim().match(/^(\d{1,5})\s*[-\s]?\s*([a-zA-Z0-9]{1,4})?$/);
  return match?{number:match[1],full:compact(input)}:null;
}
// Looks the address up in the Dutch national address register (BAG) through PDOK, which needs no key.
export async function lookupAddress(postcodeInput:unknown,houseNumberInput:unknown):Promise<AddressResult>{
  const postcode=typeof postcodeInput==='string'?postcodeInput.replace(/\s/g,'').toUpperCase():'';
  const house=parseHouseNumber(houseNumberInput);
  if(!/^[1-9][0-9]{3}[A-Z]{2}$/.test(postcode)||!house)return {status:'invalid'};
  try{
    const url=new URL('https://api.pdok.nl/bzk/locatieserver/search/v3_1/free');
    url.search=new URLSearchParams({q:`postcode:${postcode} and huisnummer:${house.number}`,fq:'type:adres',fl:'straatnaam,huis_nlt,woonplaatsnaam',rows:'50'}).toString();
    const response=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
    if(!response.ok)return {status:'error'};
    const data:{response?:{docs?:PdokAddress[]}}=await response.json();
    const docs=data.response?.docs||[];
    if(!docs.length)return {status:'not-found'};
    const match=docs.find(doc=>compact(doc.huis_nlt)===house.full);
    if(match)return {status:'found',street:match.straatnaam,houseNumber:match.huis_nlt,city:match.woonplaatsnaam};
    // A building split into flats has no bare number, so the delivery needs the addition (35-1, 35-H …).
    if(house.full===house.number)return {status:'needs-addition',options:docs.map(doc=>doc.huis_nlt)};
    return {status:'not-found'};
  }catch{return {status:'error'};}
}

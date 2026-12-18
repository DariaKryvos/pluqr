import { lookupAddress } from '../../../../lib/delivery/address';
import { apiResponse, json, readMutation } from '../../../../lib/shopify/http';
export async function POST(request:Request){
  return apiResponse(async()=>{
    const body=await readMutation(request);
    const value=(key:string)=>body&&typeof body==='object'&&key in body?(body as Record<string,unknown>)[key]:null;
    return json(await lookupAddress(value('postcode'),value('houseNumber')));
  });
}

import { parseBusinessRequest, sendBusinessRequest } from '../../../lib/business/request';
import { apiResponse, json, readMutation } from '../../../lib/shopify/http';
export async function POST(request:Request){
  return apiResponse(async()=>{
    const business=parseBusinessRequest(await readMutation(request));
    if(business)await sendBusinessRequest(business);
    return json({sent:true});
  });
}

import { validateDeliveryChoice } from '../../../../lib/delivery/checkout';
import { storefrontQuery } from '../../../../lib/shopify/client';
import { getCheckoutUrl } from '../../../../lib/shopify/checkout';
import { ShopifyError } from '../../../../lib/shopify/errors';
import { apiResponse, json, readMutation } from '../../../../lib/shopify/http';
import { getCartSessionId } from '../../../../lib/shopify/session';

export async function POST(request: Request) {
  return apiResponse(async () => {
    const body=await readMutation(request);
    const method=body&&typeof body==='object'&&'deliveryMethod' in body?body.deliveryMethod:undefined;
    const postcode=body&&typeof body==='object'&&'postcode' in body?body.postcode:undefined;
    const id = await getCartSessionId();
    if (!id) throw new ShopifyError('CART_EMPTY', 'Je winkelmand is nog leeg.', 400);
    const slotKey=method==='pickup'?'pickupSlot':'deliveryDate';
    const slot=body&&typeof body==='object'&&slotKey in body?(body as Record<string,unknown>)[slotKey]:undefined;
    const choice=await validateDeliveryChoice(method,postcode,slot);
    if(method){
      const data=await storefrontQuery<{cartAttributesUpdate:{userErrors:{message:string}[]}}>(`mutation DeliveryPreference($id:ID!,$attributes:[AttributeInput!]!){cartAttributesUpdate(cartId:$id,attributes:$attributes){userErrors{message}}}`,{id,attributes:[{key:'Voorkeur ontvangst',value:method==='pickup'?'Gratis afhalen — Pretoriusstraat 35, 1092 EZ Amsterdam':'Bezorgen'},{key:'Afhaalmoment',value:'pickup' in choice?choice.pickup:'Niet van toepassing — bezorgen'},{key:'Bezorgdag',value:'delivery' in choice?`${choice.delivery} (de bezorger belt vooraf met het tijdstip)`:'Niet van toepassing — afhalen'},{key:'Gecontroleerde bezorgpostcode',value:choice.postcode||'Niet van toepassing — afhalen'}]});
      if(data.cartAttributesUpdate.userErrors.length)throw new ShopifyError('CART_REJECTED','Je bezorgvoorkeur kon niet worden opgeslagen. Probeer opnieuw.',422);
    }
    return json({checkoutUrl: await getCheckoutUrl(id)});
  });
}

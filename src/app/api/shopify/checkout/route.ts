import { validateDeliveryChoice } from '../../../../lib/delivery/checkout';
import { getCart } from '../../../../lib/shopify/cart';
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
    const dateKey=method==='pickup'?'pickupDate':'deliveryDate';
    const date=body&&typeof body==='object'&&dateKey in body?(body as Record<string,unknown>)[dateKey]:undefined;
    const choice=await validateDeliveryChoice(method,postcode,date);
    if(method){
      // Shopify's checkout cannot show cart attributes, but it does show line item properties. Putting the chosen day on
      // every line makes it visible in checkout, the standard emails, the order and the packing slip; the note repeats it.
      const cart=await getCart(id);
      const dayKey='pickup' in choice?'Afhaaldag':'Bezorgdag';
      const day='pickup' in choice?choice.pickup:choice.delivery;
      const lines=(cart?.lines.nodes||[]).map(line=>({id:line.id,quantity:line.quantity,attributes:[...(line.attributes||[]).filter(item=>item.key!=='Afhaaldag'&&item.key!=='Bezorgdag'),{key:dayKey,value:day}]}));
      const note='pickup' in choice?`Afhalen op ${choice.pickup} — Pretoriusstraat 35, 1092 EZ Amsterdam`:`Bezorgen op ${choice.delivery} — de bezorger belt vooraf met het tijdstip`;
      type Errors={userErrors:{message:string}[]};
      // The delivery preference makes Shopify's checkout open on the same tab (Verzenden or Afhalen) the buyer chose in the cart.
      const data=await storefrontQuery<{cartAttributesUpdate:Errors;cartBuyerIdentityUpdate:Errors;cartLinesUpdate:Errors;cartNoteUpdate:Errors}>(`mutation DeliveryPreference($id:ID!,$attributes:[AttributeInput!]!,$buyerIdentity:CartBuyerIdentityInput!,$lines:[CartLineUpdateInput!]!,$note:String!){cartAttributesUpdate(cartId:$id,attributes:$attributes){userErrors{message}} cartBuyerIdentityUpdate(cartId:$id,buyerIdentity:$buyerIdentity){userErrors{message}} cartLinesUpdate(cartId:$id,lines:$lines){userErrors{message}} cartNoteUpdate(cartId:$id,note:$note){userErrors{message}}}`,{id,lines,note,buyerIdentity:{countryCode:'NL',preferences:{delivery:{deliveryMethod:[method==='pickup'?'PICK_UP':'SHIPPING']}}},attributes:[{key:'Voorkeur ontvangst',value:method==='pickup'?'Gratis afhalen — Pretoriusstraat 35, 1092 EZ Amsterdam':'Bezorgen'},{key:'Afhaalmoment',value:'pickup' in choice?choice.pickup:'Niet van toepassing — bezorgen'},{key:'Bezorgdag',value:'delivery' in choice?`${choice.delivery} (de bezorger belt vooraf met het tijdstip)`:'Niet van toepassing — afhalen'},{key:'Gecontroleerde bezorgpostcode',value:choice.postcode||'Niet van toepassing — afhalen'}]});
      if([data.cartAttributesUpdate,data.cartBuyerIdentityUpdate,data.cartLinesUpdate,data.cartNoteUpdate].some(item=>item.userErrors.length))throw new ShopifyError('CART_REJECTED','Je bezorgvoorkeur kon niet worden opgeslagen. Probeer opnieuw.',422);
    }
    return json({checkoutUrl: await getCheckoutUrl(id)});
  });
}

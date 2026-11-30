'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Minus, Plus, ShoppingBag, ShoppingCart, Trash2, X, LockKeyhole, ArrowRight } from 'lucide-react';
import { useDeliveryPreference } from '../hooks/useDeliveryPreference';
import CartDeliveryOptions from './CartDeliveryOptions';
import CartFlavourSelect from './CartFlavourSelect';
import { useLiveRefresh } from '../hooks/useLiveRefresh';
import { shopifyApi } from '../lib/shopify/browser';
import { formatMoney } from '../lib/shopify/money';
import type { ShopifyCart } from '../lib/shopify/types';
type PublicCart = Omit<ShopifyCart,'id'>;
interface CartResponse { cart: PublicCart | null; warnings?: {code:string}[] }
interface CartContextValue { count: number; busy: boolean; error: string | null; add: (merchandiseId: string, quantity: number, variation?: string) => Promise<boolean>; open: () => void }
const CartContext = createContext<CartContextValue | null>(null);
export function useCart(){const value=useContext(CartContext);if(!value)throw new Error('CartProvider missing');return value;}
export default function CartProvider({children}:{children:ReactNode}) {
 const {pickup,choosePickup}=useDeliveryPreference();
 const [cartOpen,setCartOpen]=useState(false);
 const [deliveryPostcode,setDeliveryPostcode]=useState<string|null>(null);
 const [pickupSlot,setPickupSlot]=useState<{date:string;time:string}|null>(null);
 const [deliveryDate,setDeliveryDate]=useState<string|null>(null);
 const [cart,setCart]=useState<PublicCart|null>(null);
 const [busy,setBusy]=useState(false);
 const [pending,setPending]=useState(0);
 const [error,setError]=useState<string|null>(null);
 const [notice,setNotice]=useState('');
 const [checkingOut,setCheckingOut]=useState(false);
 const locked=useRef(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const readController=useRef<AbortController|null>(null);
 const mutationVersion=useRef(0);
 async function refreshCart(){
  if(locked.current||readController.current)return;
  const controller=new AbortController();readController.current=controller;
  const version=mutationVersion.current;
  try{
   const data=await shopifyApi<CartResponse>('cart','GET',undefined,controller.signal);
   if(!controller.signal.aborted&&version===mutationVersion.current){setCart(data.cart);setError(null);}
  }catch{
   if(!controller.signal.aborted&&version===mutationVersion.current)setError('Je winkelmand kon niet worden ververst. Probeer opnieuw.');
  }finally{if(readController.current===controller)readController.current=null;}
 }
 useLiveRefresh(()=>{if(cartOpen)void refreshCart();});
 useEffect(()=>()=>readController.current?.abort(),[]);
 useEffect(()=>{
  // Adds are allowed while this loads; a mutation that lands first wins over the stale read.
  let cancelled=false;
  const version=mutationVersion.current;
  shopifyApi<CartResponse>('cart').then(data=>{if(!cancelled&&version===mutationVersion.current)setCart(data.cart);}).catch(()=>{if(!cancelled&&version===mutationVersion.current)setError('De winkelmand kon niet worden geladen. Probeer opnieuw.');});
  return()=>{cancelled=true;};
 },[]);
 // `quiet` updates Shopify without the "bijwerken" note, for changes the cart already shows.
 const [quiet,setQuiet]=useState(false);
 // Quantity changes waiting to be sent, and the cart before them for rollback.
 const quantityTimers=useRef<Record<string,ReturnType<typeof setTimeout>>>({});
 const quantityBase=useRef<PublicCart|null>(null);
 useEffect(()=>()=>Object.values(quantityTimers.current).forEach(clearTimeout),[]);
 async function mutate(method:string,body:unknown,silent=false){
  if(locked.current)return false;
  mutationVersion.current++;readController.current?.abort();readController.current=null;
  locked.current=true;setBusy(true);setQuiet(silent);setError(null);setNotice('');
  try {
   const data=await shopifyApi<CartResponse>('cart',method,body);
   // A quantity still waiting to be sent keeps the cart as shown; that send brings the final cart.
   setPending(0);if(!Object.keys(quantityTimers.current).length)setCart(data.cart);
   if(data.warnings?.length)setNotice('Je winkelmand is aangepast aan de beschikbare voorraad. Controleer de aantallen.');
   return true;
  }catch(error){setPending(0);setError(error instanceof Error?error.message:'De winkelmand kon niet worden bijgewerkt.');return false;}
  finally{locked.current=false;setBusy(false);setQuiet(false);}
 }
 async function checkout(){
  if(locked.current||!cart?.totalQuantity)return;
  if(!pickup&&!deliveryPostcode){setError('Controleer je bezorgpostcode of kies gratis afhalen.');return;}
  if(pickup&&!pickupSlot){setError('Kies een afhaaldag en -tijd.');return;}
  if(!pickup&&!deliveryDate){setError('Kies een bezorgdag.');return;}
  mutationVersion.current++;readController.current?.abort();readController.current=null;
  locked.current=true;setBusy(true);setCheckingOut(true);setError(null);
  try{
   const data=await shopifyApi<{checkoutUrl:string}>('checkout','POST',{deliveryMethod:pickup?'pickup':'delivery',postcode:deliveryPostcode,...(pickup?{pickupSlot}:{deliveryDate})});
   window.location.assign(data.checkoutUrl);
  }catch(error){setError(error instanceof Error?error.message:'De betaalpagina kon niet worden geopend.');}
  finally{locked.current=false;setBusy(false);setCheckingOut(false);}
 }
 // Show the added quantity in the badge immediately; it settles to the server total on reply.
 const count=(cart?.totalQuantity||0)+pending;
 function add(merchandiseId:string,quantity:number,variation?:string){
  if(locked.current)return Promise.resolve(false);
  setPending(quantity);
  return mutate('POST',{lines:[{merchandiseId,quantity,...(variation?{variation}:{})}]});
 }
 // A new filling shows at once with its price; Shopify confirms in the background, and a rejection restores the cart.
 function changeVariant(lineId:string,merchandiseId:string){
  const line=cart?.lines.nodes.find(item=>item.id===lineId);
  const option=line?.merchandise.product.variants?.nodes.find(item=>item.id===merchandiseId);
  if(!cart||!line||!option||locked.current)return;
  const previous=cart;
  const lineTotal={...option.price,amount:(Number(option.price.amount)*line.quantity).toFixed(2)};
  const difference=Number(lineTotal.amount)-Number(line.cost.totalAmount.amount);
  const shift=(money:{amount:string;currencyCode:string})=>({...money,amount:(Number(money.amount)+difference).toFixed(2)});
  setCart({...cart,cost:{...cart.cost,subtotalAmount:shift(cart.cost.subtotalAmount),totalAmount:shift(cart.cost.totalAmount)},lines:{...cart.lines,nodes:cart.lines.nodes.map(item=>item.id!==lineId?item:{...item,merchandise:{...item.merchandise,id:option.id,title:option.title,availableForSale:option.availableForSale,price:option.price},cost:{subtotalAmount:lineTotal,totalAmount:lineTotal},discountAllocations:[]})}});
  void mutate('PATCH',{lines:[{id:lineId,quantity:line.quantity,merchandiseId}]},true).then(saved=>{if(!saved)setCart(previous);});
 }
 // + and − show at once; quick taps are combined and sent once, and a rejection restores the cart.
 function changeQuantity(lineId:string,quantity:number){
  const line=cart?.lines.nodes.find(item=>item.id===lineId);
  if(!cart||!line||quantity<0||quantity>99)return;
  quantityBase.current??=cart;
  const scale=(money:{amount:string;currencyCode:string})=>({...money,amount:(Number(money.amount)/line.quantity*quantity).toFixed(2)});
  const difference=Number(line.cost.totalAmount.amount)/line.quantity*(quantity-line.quantity);
  const shift=(money:{amount:string;currencyCode:string})=>({...money,amount:(Number(money.amount)+difference).toFixed(2)});
  setCart({...cart,totalQuantity:cart.totalQuantity+quantity-line.quantity,cost:{...cart.cost,subtotalAmount:shift(cart.cost.subtotalAmount),totalAmount:shift(cart.cost.totalAmount)},lines:{...cart.lines,nodes:quantity===0?cart.lines.nodes.filter(item=>item.id!==lineId):cart.lines.nodes.map(item=>item.id!==lineId?item:{...item,quantity,cost:{...item.cost,...(item.cost.subtotalAmount?{subtotalAmount:scale(item.cost.subtotalAmount)}:{}),totalAmount:scale(item.cost.totalAmount)}})}});
  clearTimeout(quantityTimers.current[lineId]);
  quantityTimers.current[lineId]=setTimeout(function send(){
   if(locked.current){quantityTimers.current[lineId]=setTimeout(send,150);return;}
   delete quantityTimers.current[lineId];
   const previous=quantityBase.current;
   if(!Object.keys(quantityTimers.current).length)quantityBase.current=null;
   void mutate('PATCH',{lines:[{id:lineId,quantity}]},true).then(saved=>{if(!saved&&previous)setCart(previous);});
  },350);
 }
 // Automatic Shopify discounts: product discounts sit on the lines, order discounts on the cart.
 const sum=(allocations:{discountedAmount:{amount:string}}[]|undefined)=>(allocations||[]).reduce((total,item)=>total+Number(item.discountedAmount.amount),0);
 const discount=cart?(cart.lines.nodes.reduce((total,line)=>total+sum(line.discountAllocations),0)+sum(cart.discountAllocations)):0;
 return <CartContext.Provider value={{count,busy,error,add,open:()=>{setCartOpen(true);if(!dialog.current?.open)dialog.current?.showModal();dialog.current?.querySelector('.dialog-scroll-body')?.scrollTo({top:0});void refreshCart();}}}>{children}<dialog ref={dialog} className="basket-dialog" onClose={()=>setCartOpen(false)} aria-labelledby="basket-title" lang="nl" onClick={event=>{if(event.target===event.currentTarget)dialog.current?.close();}}><button className="dialog-close-button" onClick={()=>dialog.current?.close()} aria-label="Winkelmand sluiten"><X/></button><div className="dialog-scroll-body"><header className="basket-header"><h2 id="basket-title">Je winkelmand</h2></header><div role="status" aria-live="polite">{busy&&!quiet&&<p className="basket-note">{checkingOut?'Betaalpagina openen…':'Winkelmand bijwerken…'}</p>}{error&&<p className="shop-error">{error}</p>}{notice&&<p className="basket-note">{notice}</p>}</div>{!cart?.totalQuantity?<p className="empty-basket">Je winkelmand is nog leeg.</p>:<><ul className="basket-lines">{cart.lines.nodes.map(line=><li key={line.id}><img className="basket-product-image" src={line.merchandise.product.featuredImage?.url||'/videos/oliebol-slicing-poster.webp'} alt="" width={88} height={88}/><div className="basket-line-copy"><h3>{line.merchandise.product.title}</h3>{line.merchandise.title!=='Default Title'?((line.merchandise.product.variants?.nodes.length||0)>1?<CartFlavourSelect label={`Smaak voor ${line.merchandise.product.title}`} value={line.merchandise.id} options={line.merchandise.product.variants!.nodes} disabled={busy&&!quiet} onChange={merchandiseId=>changeVariant(line.id,merchandiseId)}/>:<p>{line.merchandise.title}</p>):<label className="cart-flavour-choice"><span>Smaak</span><select aria-label={`Smaak voor ${line.merchandise.product.title}`} disabled={busy&&!quiet} value={line.attributes?.find(item=>item.key==='Variatie')?.value||'Naturel'} onChange={event=>void mutate('PATCH',{lines:[{id:line.id,quantity:line.quantity,variation:event.target.value}]})}><option>Naturel</option><option>Rozijnen</option><option>Mix van naturel &amp; rozijnen</option></select></label>}<div className="quantity-control"><button disabled={busy&&!quiet} onClick={()=>changeQuantity(line.id,line.quantity-1)} aria-label={`Eén ${line.merchandise.product.title} minder`}><Minus size={14}/></button><span>{line.quantity}</span><button disabled={(busy&&!quiet)||line.quantity>=99} onClick={()=>changeQuantity(line.id,line.quantity+1)} aria-label={`Eén ${line.merchandise.product.title} meer`}><Plus size={14}/></button></div></div><div className="basket-line-end"><span className="basket-line-price">{line.cost.subtotalAmount&&Number(line.cost.subtotalAmount.amount)>Number(line.cost.totalAmount.amount)&&<s>{formatMoney(line.cost.subtotalAmount)}</s>}{formatMoney(line.cost.totalAmount)}</span><button disabled={busy&&!quiet} className="detail-icon-button" aria-label={`${line.merchandise.product.title} verwijderen`} onClick={()=>void mutate('DELETE',{lineIds:[line.id]})}><Trash2 size={17}/></button></div></li>)}</ul>{cartOpen&&<CartDeliveryOptions pickup={pickup} onPickup={choosePickup} onVerified={setDeliveryPostcode} pickupSlot={pickupSlot} onPickupSlot={setPickupSlot} deliveryDate={deliveryDate} onDeliveryDate={setDeliveryDate}/>}{discount>0&&<div className="basket-discount"><span>Korting</span><span>−{formatMoney({amount:String(discount),currencyCode:cart.cost.totalAmount.currencyCode})}</span></div>}<div className="basket-total"><span>{cart.cost.totalAmountEstimated?'Geschat totaal':'Totaal'}</span><strong>{formatMoney(cart.cost.totalAmount)}</strong></div>{!pickup&&deliveryPostcode&&<p className="basket-note">Bezorgkosten volgen bij het afrekenen.</p>}{(pickup?pickupSlot:deliveryPostcode&&deliveryDate)&&<><button className="basket-checkout-button" disabled={busy&&!quiet} onClick={()=>void checkout()}>{checkingOut?'Betaalpagina openen…':'Verder naar betaling'} <ArrowRight size={18}/></button><p className="basket-secure-note"><LockKeyhole size={13} aria-hidden="true"/> {pickup?'Gratis afhalen · Veilig betalen via Shopify':'Adres invullen en veilig betalen via Shopify'}</p></>}</>}<button className="product-buy-button" onClick={()=>{dialog.current?.close();const products=document.getElementById('producten');if(products){products.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});}else{window.location.assign('/#producten');}}}>Verder winkelen <ShoppingBag size={17}/></button></div></dialog></CartContext.Provider>;
}
export function CartButton(){const {count,open}=useCart();return <button className="nav-cart-button" aria-label={`Winkelmand bekijken, ${count} producten`} onClick={open}><ShoppingCart size={21} strokeWidth={1.6} aria-hidden="true"/><span aria-hidden="true">{count}</span></button>;}

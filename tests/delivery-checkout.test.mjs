import test from 'node:test';
import assert from 'node:assert/strict';
import {validateDeliveryChoice} from '../src/lib/delivery/checkout.ts';
import {isPickupSlot,pickupDays} from '../src/lib/delivery/pickup.ts';
test('checkout requires a delivery method and never accepts an unchecked postcode',async()=>{
 await assert.rejects(validateDeliveryChoice(undefined,'1106AK'));
 await assert.rejects(validateDeliveryChoice('delivery',undefined));
 await assert.rejects(validateDeliveryChoice('delivery','not-a-postcode'));
 // Wednesday 2 December 2026, 12:00 in Amsterdam.
 const now=new Date('2026-12-02T11:00:00Z');
 const choice=await validateDeliveryChoice('pickup',null,{date:'2026-12-04',time:'10:00'},now);
 assert.deepEqual(choice,{method:'pickup',postcode:null,pickup:'vrijdag 4 december, 10:00–10:30'});
});
test('pickup needs a moment from the published schedule',async()=>{
 const now=new Date('2026-12-02T11:00:00Z');
 await assert.rejects(validateDeliveryChoice('pickup',null,undefined,now),error=>error.code==='PICKUP_SLOT_INVALID');
 // A Thursday, not a pickup day.
 await assert.rejects(validateDeliveryChoice('pickup',null,{date:'2026-12-03',time:'10:00'},now),error=>error.code==='PICKUP_SLOT_INVALID');
 await assert.rejects(validateDeliveryChoice('pickup',null,{date:'2026-12-01',time:'10:00'},now),error=>error.code==='PICKUP_SLOT_INVALID');
 await assert.rejects(validateDeliveryChoice('pickup',null,{date:'2026-12-04',time:'03:00'},now),error=>error.code==='PICKUP_SLOT_INVALID');
});
test('the schedule offers only the season dates, keeps lead time and respects Amsterdam time',()=>{
 const dates=pickupDays(new Date('2026-11-01T08:00:00Z')).map(day=>day.date);
 // Every pickup day runs 09:00–15:00, so the last half-hour slot starts at 14:30.
 const days=pickupDays(new Date('2026-11-01T08:00:00Z'));
 assert.ok(days.every(day=>day.slots[0]==='09:00'&&day.slots.at(-1)==='14:30'&&day.slots.length===12));
 assert.deepEqual(dates,['2026-11-06','2026-11-13','2026-11-20','2026-11-24','2026-11-27','2026-12-01','2026-12-04','2026-12-08','2026-12-11','2026-12-15','2026-12-18','2026-12-22','2026-12-26','2026-12-29','2026-12-30','2026-12-31']);
 // 31 December 2026, 15:00 in Amsterdam: the last slots are too soon and the season is over.
 assert.deepEqual(pickupDays(new Date('2026-12-31T14:00:00Z')),[]);
 // Tuesday morning at 09:00 Amsterdam: the first slot is two hours later.
 assert.equal(pickupDays(new Date('2026-12-08T08:00:00Z'))[0].slots[0],'11:00');
 assert.ok(isPickupSlot('2026-12-08','11:00',new Date('2026-12-08T08:00:00Z')));
 assert.ok(!isPickupSlot('2026-12-08','10:30',new Date('2026-12-08T08:00:00Z')));
});
test('checkout rechecks the submitted postcode against the actual delivery town',async()=>{
 const oldFetch=globalThis.fetch;
 const before={...process.env};
 process.env.GOOGLE_MAPS_API_KEY='test';process.env.DELIVERY_LOCALITIES='Amsterdam';
 let town='Almere';
 globalThis.fetch=async()=>new Response(JSON.stringify({status:'OK',results:[{address_components:[{long_name:'Nederland',short_name:'NL',types:['country']},{long_name:'1325 RC',short_name:'1325 RC',types:['postal_code']},{long_name:town,short_name:town,types:['locality']}],geometry:{location:{lat:52,lng:5}}}]}));
 try{
  await assert.rejects(validateDeliveryChoice('delivery','1325 RC'),error=>error.code==='DELIVERY_NOT_AVAILABLE');
  town='Amsterdam';
  assert.deepEqual(await validateDeliveryChoice('delivery','1325 rc'),{method:'delivery',postcode:'1325RC'});
 }finally{globalThis.fetch=oldFetch;for(const key of ['GOOGLE_MAPS_API_KEY','DELIVERY_LOCALITIES']){if(before[key]===undefined)delete process.env[key];else process.env[key]=before[key];}}
});

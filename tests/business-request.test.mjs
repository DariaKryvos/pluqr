import test from 'node:test';
import assert from 'node:assert/strict';
import {formatBusinessRequest,parseBusinessRequest,sendBusinessRequest} from '../src/lib/business/request.ts';

const valid={name:' Anna  de Vries ',company:'Studio\nNoord',email:'anna@example.nl',phone:'',date:'2026-12-30',quantity:'200 oliebollen',method:'Bezorgen',message:'Graag\nmet poedersuiker.'};
test('business requests need a name, a valid email and what to order',()=>{
 assert.throws(()=>parseBusinessRequest({...valid,name:''}),/naam/);
 assert.throws(()=>parseBusinessRequest({...valid,email:'anna@'}),/e-mailadres/);
 assert.throws(()=>parseBusinessRequest({...valid,quantity:'',message:''}),/bestellen/);
 assert.throws(()=>parseBusinessRequest({...valid,method:'Per post'}),/bezorgen/);
 assert.throws(()=>parseBusinessRequest({...valid,message:'x'.repeat(2001)}),/te lang/);
 const request=parseBusinessRequest(valid);
 // Line breaks are kept in the message only, so nothing else can add lines to the email.
 assert.equal(request.name,'Anna de Vries');
 assert.equal(request.company,'Studio Noord');
 assert.equal(request.message,'Graag\nmet poedersuiker.');
});
test('a filled spam trap is accepted but never sent',()=>{
 assert.equal(parseBusinessRequest({...valid,website:'https://spam.example'}),null);
});
test('the email lists only the filled-in fields and uses the company in the subject',()=>{
 const {subject,text}=formatBusinessRequest(parseBusinessRequest(valid));
 assert.equal(subject,'Zakelijke aanvraag: Studio Noord');
 assert.match(text,/Gewenste datum: woensdag 30 december 2026/);
 assert.doesNotMatch(text,/Telefoon/);
 assert.match(text,/Bericht:\nGraag\nmet poedersuiker\./);
});
test('sending goes to Resend with the customer as reply-to',async()=>{
 const oldFetch=globalThis.fetch;const before=process.env.RESEND_API_KEY;
 let sent;
 globalThis.fetch=async(url,init)=>{sent={url:String(url),body:JSON.parse(init.body)};return new Response('{}');};
 try{
  delete process.env.RESEND_API_KEY;
  await assert.rejects(sendBusinessRequest(parseBusinessRequest(valid)),error=>error.code==='UNCONFIGURED');
  process.env.RESEND_API_KEY='test';
  await sendBusinessRequest(parseBusinessRequest(valid));
  assert.equal(sent.url,'https://api.resend.com/emails');
  assert.deepEqual(sent.body.to,['info@pluqr.nl']);
  assert.equal(sent.body.reply_to,'anna@example.nl');
 }finally{globalThis.fetch=oldFetch;if(before===undefined)delete process.env.RESEND_API_KEY;else process.env.RESEND_API_KEY=before;}
});

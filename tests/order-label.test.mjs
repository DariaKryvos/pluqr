import test from 'node:test';
import assert from 'node:assert/strict';
import {orderLabels,orderLabelsPdf} from '../src/lib/labels/order-label.ts';
const order={name:'#1042',phone:null,customer:{first_name:'Anna',last_name:'de Vries',phone:'+31612345678'},
 line_items:[{title:'Family pack',variant_title:'Rozijnen',quantity:2},{title:'Oliebol',variant_title:'Default Title',quantity:1},{title:'Verwijderd',quantity:0}],
 shipping_address:{name:'Anna de Vries',address1:'Pretoriusstraat 1',address2:'2 hoog',zip:'1092 EZ',city:'Amsterdam',phone:null},
 note_attributes:[{name:'Voorkeur ontvangst',value:'Bezorgen'},{name:'Bezorgdag',value:'vrijdag 4 december, 13:00–19:00 (de bezorger belt vooraf met het tijdstip)'}]};
test('one delivery label per product line, with address, phone and day',()=>{
 const labels=orderLabels(order);
 assert.equal(labels.length,2);
 assert.deepEqual(labels[0],{order:'#1042',product:'2× Family pack – Rozijnen',customer:'Anna de Vries',method:'BEZORGEN',moment:'vrijdag 4 december, 13:00–19:00',address:['Pretoriusstraat 1, 2 hoog','1092 EZ Amsterdam'],phone:'+31612345678',count:'1/2'});
 assert.equal(labels[1].product,'1× Oliebol');
});
test('pickup labels show the pickup moment and no address',()=>{
 const [label]=orderLabels({...order,shipping_address:null,note_attributes:[{name:'Voorkeur ontvangst',value:'Gratis afhalen — Pretoriusstraat 35, 1092 EZ Amsterdam'},{name:'Afhaalmoment',value:'vrijdag 4 december, 10:00–10:30'}]});
 assert.equal(label.method,'AFHALEN');assert.equal(label.moment,'vrijdag 4 december, 10:00–10:30');
 assert.deepEqual(label.address,[]);assert.equal(label.phone,'');assert.equal(label.customer,'Anna de Vries');
});
test('the PDF has one page per label and no PDF for an empty order',()=>{
 const pdf=orderLabelsPdf(order).toString('latin1');
 assert.ok(pdf.startsWith('%PDF-1.4'));assert.match(pdf,/\/Count 2 /);assert.ok(pdf.trimEnd().endsWith('%%EOF'));
 const xref=Number(pdf.match(/startxref\n(\d+)/)[1]);assert.ok(pdf.slice(xref).startsWith('xref'));
 assert.equal(orderLabelsPdf({line_items:[]}),null);
});

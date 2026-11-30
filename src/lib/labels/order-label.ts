// Turns a Shopify order webhook payload into DYMO labels: one label per product line.
import { labelHeight, labelWidth, renderPdf, textWidth, wrap, type LabelItem } from './pdf.ts';

interface Address { name?: string | null; first_name?: string | null; last_name?: string | null; address1?: string | null; address2?: string | null; zip?: string | null; city?: string | null; phone?: string | null }
export interface ShopifyOrder {
  name?: string;
  phone?: string | null;
  line_items?: { title?: string; variant_title?: string | null; quantity?: number }[];
  note_attributes?: { name?: string; value?: string }[];
  shipping_address?: Address | null;
  billing_address?: Address | null;
  customer?: { first_name?: string | null; last_name?: string | null; phone?: string | null } | null;
  shipping_lines?: { title?: string }[];
}

const margin = 9;
const clean = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const fullName = (person?: { first_name?: string | null; last_name?: string | null } | null) => [clean(person?.first_name), clean(person?.last_name)].filter(Boolean).join(' ');

export function orderLabels(order: ShopifyOrder) {
  const attributes = Object.fromEntries((order.note_attributes || []).map(attribute => [clean(attribute.name), clean(attribute.value)]));
  const address = order.shipping_address || null;
  const pickup = attributes['Voorkeur ontvangst'] ? /afhalen/i.test(attributes['Voorkeur ontvangst']) : !address;
  // The cart stores "vrijdag 4 december, 13:00–19:00 (de bezorger belt vooraf …)"; the note is for the customer.
  const moment = (pickup ? attributes.Afhaalmoment : attributes.Bezorgdag?.replace(/\s*\(.*\)$/, '')) || clean(order.shipping_lines?.[0]?.title);
  const customer = clean(address?.name) || fullName(address) || fullName(order.customer) || clean(order.billing_address?.name) || fullName(order.billing_address);
  const phone = clean(address?.phone) || clean(order.phone) || clean(order.customer?.phone) || clean(order.billing_address?.phone);
  const products = (order.line_items || []).filter(item => (item.quantity ?? 0) > 0).map(item => {
    const variant = clean(item.variant_title);
    return `${item.quantity}× ${clean(item.title)}${variant && variant !== 'Default Title' ? ` – ${variant}` : ''}`;
  });
  return products.map((product, index) => ({
    order: clean(order.name),
    product,
    customer,
    method: pickup ? 'AFHALEN' : 'BEZORGEN',
    moment,
    address: pickup || !address ? [] : [[clean(address.address1), clean(address.address2)].filter(Boolean).join(', '), [clean(address.zip), clean(address.city)].filter(Boolean).join(' ')].filter(Boolean),
    phone: pickup ? '' : phone,
    count: `${index + 1}/${products.length}`,
  }));
}
export type OrderLabel = ReturnType<typeof orderLabels>[number];

function layout(label: OrderLabel): LabelItem[] {
  const width = labelWidth - margin * 2;
  const right = (text: string, y: number, size: number, font: 'regular' | 'bold') => ({ kind: 'text' as const, x: labelWidth - margin - textWidth(text, size, font), y, size, font, text });
  const items: LabelItem[] = [
    { kind: 'text', x: margin, y: labelHeight - 25, size: 17, font: 'bold', text: label.order },
    right('PLUQR', labelHeight - 23, 13, 'bold'),
    { kind: 'line', x1: margin, y1: labelHeight - 32, x2: labelWidth - margin, y2: labelHeight - 32, width: 1 },
  ];
  let y = labelHeight - 48;
  for (const line of wrap(label.product, width, 13, 'bold', 2)) { items.push({ kind: 'text', x: margin, y, size: 13, font: 'bold', text: line }); y -= 15; }
  y -= 2;
  if (label.customer) { items.push({ kind: 'text', x: margin, y, size: 10, font: 'bold', text: wrap(label.customer, width, 10, 'bold', 1)[0] }); y -= 12; }
  const method = `${label.method}  `;
  items.push({ kind: 'text', x: margin, y, size: 9, font: 'bold', text: method });
  if (label.moment) items.push({ kind: 'text', x: margin + textWidth(method, 9, 'bold'), y, size: 9, font: 'regular', text: wrap(label.moment, width - textWidth(method, 9, 'bold'), 9, 'regular', 1)[0] });
  y -= 11;
  for (const line of label.address) { if (y < 18) break; items.push({ kind: 'text', x: margin, y, size: 9, font: 'regular', text: wrap(line, width, 9, 'regular', 1)[0] }); y -= 10.5; }
  if (label.phone) items.push({ kind: 'text', x: margin, y: 8, size: 8, font: 'regular', text: `Tel. ${label.phone}` });
  items.push(right(`Label ${label.count}`, 8, 7, 'regular'));
  return items;
}

export function orderLabelsPdf(order: ShopifyOrder) {
  const labels = orderLabels(order);
  return labels.length ? renderPdf(labels.map(layout)) : null;
}

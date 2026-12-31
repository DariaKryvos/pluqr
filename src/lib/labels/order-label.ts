// Turns a Shopify order webhook payload into DYMO labels: one label per product line.
import { labelHeight, labelWidth, renderPdf, textWidth, wrap, type LabelItem } from './pdf.ts';
import { labelLogo, labelQr } from './logo.ts';

interface Address { name?: string | null; first_name?: string | null; last_name?: string | null; address1?: string | null; address2?: string | null; zip?: string | null; city?: string | null; phone?: string | null }
export interface ShopifyOrder {
  name?: string;
  created_at?: string;
  phone?: string | null;
  line_items?: { title?: string; variant_title?: string | null; quantity?: number; requires_shipping?: boolean }[];
  note_attributes?: { name?: string; value?: string }[];
  shipping_address?: Address | null;
  billing_address?: Address | null;
  customer?: { first_name?: string | null; last_name?: string | null; phone?: string | null } | null;
  shipping_lines?: { title?: string }[];
}

const margin = 12;
const clean = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const fullName = (person?: { first_name?: string | null; last_name?: string | null } | null) => [clean(person?.first_name), clean(person?.last_name)].filter(Boolean).join(' ');
const months = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

// The cart stores "dinsdag 22 december, 09:00–15:00"; the label shows "22.12.2026 09:00 - 15:00 (dinsdag)".
// The year comes from the order, since the season never runs past New Year.
function labelMoment(moment: string, createdAt?: string) {
  const match = moment.match(/^(\p{L}+) (\d{1,2}) (\p{L}+), (\d{2}:\d{2})\s*[–-]\s*(\d{2}:\d{2})$/u);
  const month = match ? months.indexOf(match[3].toLowerCase()) + 1 : 0;
  if (!match || !month) return moment;
  const year = new Date(createdAt || Date.now()).getFullYear();
  return `${match[2].padStart(2, '0')}.${String(month).padStart(2, '0')}.${year} ${match[4]} - ${match[5]} (${match[1]})`;
}

// "+31612345678" → "+31 6 12345678"; anything else is printed as entered.
const labelPhone = (phone: string) => phone.replace(/\s+/g, '').match(/^\+316(\d{8})$/) ? `+31 6 ${phone.replace(/\s+/g, '').slice(4)}` : phone;

// "Family pack" + "Mix van naturel & rozijnen" → "Family pack mix".
function labelProduct(item: { title?: string; variant_title?: string | null; quantity?: number }) {
  const variant = clean(item.variant_title);
  const flavour = !variant || variant === 'Default Title' ? '' : /^mix\b/i.test(variant) ? 'mix' : variant.charAt(0).toLowerCase() + variant.slice(1);
  return `${(item.quantity ?? 1) > 1 ? `${item.quantity}× ` : ''}${[clean(item.title), flavour].filter(Boolean).join(' ')}`;
}

export function orderLabels(order: ShopifyOrder) {
  const attributes = Object.fromEntries((order.note_attributes || []).map(attribute => [clean(attribute.name), clean(attribute.value)]));
  const address = order.shipping_address || null;
  const pickup = attributes['Voorkeur ontvangst'] ? /afhalen/i.test(attributes['Voorkeur ontvangst']) : !address;
  // Delivery days carry a note for the customer in brackets: "(de bezorger belt vooraf …)".
  const moment = (pickup ? attributes.Afhaalmoment : attributes.Bezorgdag?.replace(/\s*\(.*\)$/, '')) || clean(order.shipping_lines?.[0]?.title);
  const customer = clean(address?.name) || fullName(address) || fullName(order.customer) || clean(order.billing_address?.name) || fullName(order.billing_address);
  const phone = clean(address?.phone) || clean(order.phone) || clean(order.customer?.phone) || clean(order.billing_address?.phone);
  // A tip is an order line too, but nothing to pack: it never requires shipping.
  const products = (order.line_items || []).filter(item => (item.quantity ?? 0) > 0 && item.requires_shipping !== false && clean(item.title) !== 'Tip');
  return products.map(item => ({
    order: clean(order.name),
    customer,
    address: pickup || !address ? [] : [[clean(address.address1), clean(address.address2)].filter(Boolean).join(' '), [clean(address.zip), clean(address.city)].filter(Boolean).join(' ')].filter(Boolean),
    phone: phone ? labelPhone(phone) : '',
    product: labelProduct(item),
    moment: moment ? labelMoment(moment, order.created_at) : '',
  }));
}
export type OrderLabel = ReturnType<typeof orderLabels>[number];

// Same layout as the old shop's labels: logo and a QR code to pluqr.nl top right, then one line each
// for order, customer, address (delivery only), phone, product and day.
function layout(label: OrderLabel): LabelItem[] {
  const logoWidth = 68, logoHeight = logoWidth * labelLogo.height / labelLogo.width, qrSize = 40;
  const logoX = labelWidth - margin - logoWidth, logoY = labelHeight - margin - logoHeight;
  const qrY = logoY - 13 - qrSize;
  const items: LabelItem[] = [
    { kind: 'image', x: logoX, y: logoY, width: logoWidth, height: logoHeight, image: labelLogo },
    { kind: 'text', x: logoX + (logoWidth - textWidth('Glutenvrij & vegan', 6.5, 'regular')) / 2, y: logoY - 9, size: 6.5, font: 'regular', text: 'Glutenvrij & vegan' },
    { kind: 'image', x: logoX + (logoWidth - qrSize) / 2, y: qrY, width: qrSize, height: qrSize, image: labelQr },
  ];
  const lines = [label.order, label.customer, ...label.address, label.phone, label.product, label.moment].filter(Boolean);
  const size = 13, top = labelHeight - margin - size + 2;
  // Lines spread over the label height, so short pickup labels end below the QR code with room for the day.
  const step = Math.min(24, (top - margin - 4) / Math.max(lines.length - 1, 1));
  lines.forEach((text, index) => {
    const y = top - index * step;
    // Lines level with the logo or QR code stop short of them.
    const width = y > qrY - 4 ? logoX - margin - 8 : labelWidth - margin * 2;
    items.push({ kind: 'text', x: margin, y, size, font: 'regular', text: wrap(text, width, size, 'regular', 1)[0] });
  });
  return items;
}

export function orderLabelsPdf(order: ShopifyOrder) {
  const labels = orderLabels(order);
  return labels.length ? renderPdf(labels.map(layout)) : null;
}

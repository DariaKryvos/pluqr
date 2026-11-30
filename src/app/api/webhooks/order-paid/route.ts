import { createHmac, timingSafeEqual } from 'node:crypto';
import { orderLabelsPdf, type ShopifyOrder } from '../../../../lib/labels/order-label';
import { getPrintNodeConfig, printPdf } from '../../../../lib/labels/printnode';

// Shopify "Betaling van bestelling" webhook: prints the order's labels on the DYMO via PrintNode.
// A non-2xx answer makes Shopify retry, so failures to print return 5xx.
export async function POST(request: Request) {
  const secret = process.env.SHOPIFY_WEBHOOK_SECRET?.trim();
  if (!secret || !getPrintNodeConfig()) return Response.json({ error: 'Label printing is not configured' }, { status: 503 });
  const body = await request.text();
  const signature = Buffer.from(request.headers.get('x-shopify-hmac-sha256') || '', 'base64');
  const expected = createHmac('sha256', secret).update(body, 'utf8').digest();
  if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) return Response.json({ error: 'Invalid signature' }, { status: 401 });
  let order: ShopifyOrder & { id?: number };
  try { order = JSON.parse(body); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }
  const pdf = orderLabelsPdf(order);
  if (!pdf) return Response.json({ printed: 0 });
  const key = request.headers.get('x-shopify-event-id') || request.headers.get('x-shopify-webhook-id') || `order-${order.id}`;
  try {
    const result = await printPdf(pdf, `Bestelling ${order.name || order.id}`, key);
    return Response.json({ printed: result.duplicate ? 0 : 1, duplicate: result.duplicate });
  } catch (error) {
    console.error('Label printing failed', order.name, error);
    return Response.json({ error: 'Printing failed' }, { status: 502 });
  }
}

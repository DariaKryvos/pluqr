import 'server-only';

export function getPrintNodeConfig() {
  const apiKey = process.env.PRINTNODE_API_KEY?.trim();
  const printerId = Number(process.env.PRINTNODE_PRINTER_ID?.trim());
  return apiKey && Number.isInteger(printerId) && printerId > 0 ? { apiKey, printerId } : null;
}

// Sends one PDF to the DYMO through PrintNode. The idempotency key stops a Shopify retry
// from printing the same order twice; PrintNode answers 409 for a key it has already seen.
export async function printPdf(pdf: Buffer, title: string, idempotencyKey: string) {
  const config = getPrintNodeConfig();
  if (!config) throw new Error('PrintNode is not configured');
  const response = await fetch('https://api.printnode.com/printjobs', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${config.apiKey}:`).toString('base64')}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': idempotencyKey,
    },
    // Without a paper name the DYMO driver uses its default (a narrow address label) and shrinks the label onto it.
    body: JSON.stringify({ printerId: config.printerId, title, contentType: 'pdf_base64', content: pdf.toString('base64'), source: 'PLUQR webshop', options: { paper: '99014 Shipping', fit_to_page: true } }),
    signal: AbortSignal.timeout(4000),
  });
  if (response.status === 409) return { duplicate: true };
  if (!response.ok) throw new Error(`PrintNode answered ${response.status}`);
  return { duplicate: false, jobId: await response.json() as number };
}

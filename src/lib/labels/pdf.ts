// Minimal PDF writer for labels: built-in Helvetica fonts, text, lines and black-and-white images, one page per label.
// Built-in fonts mean no font files and no dependencies; text is limited to WinAnsi (Latin-1) characters.
export type Font = 'regular' | 'bold';
// 1 bit per pixel (0 = black), Flate-compressed, base64.
export interface PdfImage { width: number; height: number; data: string }
export type LabelItem =
  | { kind: 'text'; x: number; y: number; size: number; font: Font; text: string }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; width: number }
  | { kind: 'image'; x: number; y: number; width: number; height: number; image: PdfImage };

const mm = (value: number) => value * 72 / 25.4;
// DYMO 99014 shipping label, 54 × 101 mm. Content is laid out landscape and rotated onto the
// portrait page, because the label feeds through the printer short side first.
export const labelWidth = mm(101);
export const labelHeight = mm(54);

const special: Record<string, number> = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97 };
function winAnsiHex(text: string) {
  return [...text.normalize('NFC')].map(char => {
    const code = special[char] ?? char.codePointAt(0)!;
    return (code < 256 && (code >= 32 || code === 9) ? code : 63).toString(16).padStart(2, '0');
  }).join('');
}

// Approximate Helvetica advance widths, close enough to wrap and right-align label text.
export function textWidth(text: string, size: number, font: Font) {
  let em = 0;
  for (const char of text) {
    if (/[ilj.,:;'|!I]/.test(char)) em += .28;
    else if (/[ftr\s()-]/.test(char)) em += .34;
    else if (/[mwMW@]/.test(char)) em += .86;
    else if (/[A-ZÀ-ÞQ×]/.test(char)) em += .7;
    else em += .556;
  }
  return em * size * (font === 'bold' ? 1.05 : 1);
}

// Splits text into at most `maxLines` lines that fit `width`; the last line ends with … when cut.
export function wrap(text: string, width: number, size: number, font: Font, maxLines: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.trim().split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (!line || textWidth(next, size, font) <= width) line = next;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) lines.splice(maxLines - 1, Infinity, lines.slice(maxLines - 1).join(' '));
  return lines.map(text => ellipsis(text, width, size, font));
}

function ellipsis(text: string, width: number, size: number, font: Font) {
  if (textWidth(text, size, font) <= width) return text;
  let cut = text;
  while (cut && textWidth(`${cut}…`, size, font) > width) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

const n = (value: number) => Number(value.toFixed(2)).toString();
function pageStream(items: LabelItem[], imageName: (image: PdfImage) => string) {
  // Rotate the landscape layout 90° onto the portrait label.
  const ops = [`0 1 -1 0 ${n(labelHeight)} 0 cm`];
  for (const item of items) {
    if (item.kind === 'line') ops.push(`${n(item.width)} w ${n(item.x1)} ${n(item.y1)} m ${n(item.x2)} ${n(item.y2)} l S`);
    else if (item.kind === 'image') ops.push(`q ${n(item.width)} 0 0 ${n(item.height)} ${n(item.x)} ${n(item.y)} cm /${imageName(item.image)} Do Q`);
    else ops.push(`BT /${item.font === 'bold' ? 'F2' : 'F1'} ${n(item.size)} Tf ${n(item.x)} ${n(item.y)} Td <${winAnsiHex(item.text)}> Tj ET`);
  }
  return ops.join('\n');
}

export function renderPdf(pages: LabelItem[][]) {
  const objects: string[] = [];
  const pageIds = pages.map((_, index) => 5 + index * 2);
  const images = [...new Set(pages.flat().flatMap(item => item.kind === 'image' ? [item.image] : []))];
  const imageId = (image: PdfImage) => 5 + pages.length * 2 + images.indexOf(image);
  const imageName = (image: PdfImage) => `Im${images.indexOf(image)}`;
  const xObjects = images.length ? ` /XObject << ${images.map(image => `/${imageName(image)} ${imageId(image)} 0 R`).join(' ')} >>` : '';
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  pages.forEach((items, index) => {
    const stream = pageStream(items, imageName);
    objects[pageIds[index]] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(labelHeight)} ${n(labelWidth)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xObjects} >> /Contents ${pageIds[index] + 1} 0 R >>`;
    objects[pageIds[index] + 1] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });
  for (const image of images) {
    // Hex-encoded on top of Flate, so the file stays plain ASCII.
    const hex = `${Buffer.from(image.data, 'base64').toString('hex')}>`;
    objects[imageId(image)] = `<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceGray /BitsPerComponent 1 /Filter [/ASCIIHexDecode /FlateDecode] /Length ${hex.length} >>\nstream\n${hex}\nendstream`;
  }
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n${offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}`;
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // Every character above is ASCII (text is hex-encoded), so string length equals byte length.
  return Buffer.from(pdf, 'latin1');
}

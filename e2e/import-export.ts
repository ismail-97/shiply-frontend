import { crc32 } from "node:zlib";

/** A zip with stored (uncompressed) entries. */
function zipOf(files: [string, Buffer][]): Buffer {
  const locals: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, data] of files) {
    const path = Buffer.from(name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc32(data), 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(path.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    local.copy(entry, 16, 14, 26);
    entry.writeUInt16LE(path.length, 28);
    entry.writeUInt32LE(offset, 42);
    locals.push(local, path, data);
    central.push(entry, path);
    offset += 30 + path.length + data.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

/** A one-page PDF with a line of text per entry. */
function pdfOf(lines: string[]): Buffer {
  const text = lines.map((l) => `(${l.replace(/[()\\]/g, "\\$&")}) Tj T*`).join("\n");
  const stream = `BT /F1 10 Tf 14 TL 40 800 Td\n${text}\nET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R " +
      "/Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const at = body.length;
    body += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return String(at).padStart(10, "0");
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  body += offsets.map((o) => `${o} 00000 n \n`).join("");
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(body);
}

const CHAT = [
  "12/9/26, 00:37 - ali: ticket.pdf (file attached)",
  "12/11/26, 21:29 - ali: هتديها 2000 جنيه كاش",
  "12/14/26, 11:43 - ali: المصاريف:",
  "",
  "11000 جنيه تيكيت",
  "150 جنيه اكرامية عامل",
  "",
  "المجموع 11150 جنيه",
  "12/20/26, 02:33 - Sami: received",
].join("\n");

const ITINERARY = [
  "SALMA (First name) NOUR (Last name)",
  "Economy 077-1234567890 ABC123",
  "Departure 2:00 PM, December 13, 2026, Istanbul Airport",
  "Arrival 3:20 PM, December 13, 2026, Cairo International Airport T3",
  "Airline EgyptAir MS738",
  "SALMA NOUR (Adults)",
  "Checked baggage 2 pieces per person, 23 kg each",
];

/** A made-up export: nobody's real data. */
export const sampleExport = (extra: [string, Buffer][] = []) =>
  zipOf([
    ...extra,
    ["WhatsApp Chat.txt", Buffer.from(CHAT)],
    ["ticket.pdf", pdfOf(ITINERARY)],
    ["Mama.vcf", Buffer.from("BEGIN:VCARD\nFN:Mama\nTEL:+90 531 000 00 00\nEND:VCARD")],
  ]);

const GOODS_CHAT = [
  "12/9/26, 05:57 - ali: الوزن 2350 جرام",
  "12/9/26, 06:09 - ali: الوزن 6250 جرام",
  "12/9/26, 06:10 - Sami: IMG-1.jpg (file attached)",
  "12/9/26, 06:11 - Sami: IMG-2.jpg (file attached)",
  "12/9/26, 06:12 - Sami: IMG-3.jpg (file attached)",
  "12/14/26, 11:36 - ali: 20 قطعة * 50 جنيه عمولة",
  "6250 جرام * 550 جنيه",
  "12/14/26, 11:36 - ali: الحساب 4435 جنيه",
  "12/16/26, 05:48 - Sami: received",
].join("\n");

export const sampleGoodsExport = () =>
  zipOf([
    ["WhatsApp Chat.txt", Buffer.from(GOODS_CHAT)],
    // The bytes only have to be stored and listed, not shown.
    ["IMG-1.jpg", Buffer.from("not really a picture")],
    ["IMG-2.jpg", Buffer.from("another picture")],
    ["IMG-3.jpg", Buffer.from("a third picture")],
  ]);

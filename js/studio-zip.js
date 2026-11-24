/* ================================================================
   Mundo Doce Studio — escritor de ZIP (sem dependências)
   Método "store" (sem compressão): PNGs já vêm comprimidos.
   Gera um arquivo ZIP válido com nomes UTF-8.
   ================================================================ */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

const enc = new TextEncoder();

function dosTime(d) {
  return (((d.getHours() & 0x1F) << 11) | ((d.getMinutes() & 0x3F) << 5) | ((d.getSeconds() / 2) & 0x1F)) & 0xFFFF;
}
function dosDate(d) {
  return ((((d.getFullYear() - 1980) & 0x7F) << 9) | (((d.getMonth() + 1) & 0x0F) << 5) | (d.getDate() & 0x1F)) & 0xFFFF;
}

/**
 * @param {{name:string, data:Uint8Array}[]} files
 * @returns {Uint8Array} conteúdo do arquivo ZIP
 */
export function createZip(files, date = new Date()) {
  const entries = (files || []).map(f => {
    const data = f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data);
    const nameBytes = enc.encode(String(f.name || "arquivo"));
    return { nameBytes, data, crc: crc32(data) };
  });

  const time = dosTime(date);
  const day = dosDate(date);
  let offset = 0;
  const chunks = [];
  const central = [];

  for (const e of entries) {
    const local = new Uint8Array(30 + e.nameBytes.length);
    const v = new DataView(local.buffer);
    v.setUint32(0, 0x04034B50, true);
    v.setUint16(4, 20, true);            // versão necessária
    v.setUint16(6, 0x0800, true);        // nomes em UTF-8
    v.setUint16(8, 0, true);             // método: store
    v.setUint16(10, time, true);
    v.setUint16(12, day, true);
    v.setUint32(14, e.crc, true);
    v.setUint32(18, e.data.length, true);
    v.setUint32(22, e.data.length, true);
    v.setUint16(26, e.nameBytes.length, true);
    v.setUint16(28, 0, true);
    local.set(e.nameBytes, 30);
    chunks.push(local, e.data);

    const cd = new Uint8Array(46 + e.nameBytes.length);
    const c = new DataView(cd.buffer);
    c.setUint32(0, 0x02014B50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, 0x0800, true);
    c.setUint16(10, 0, true);
    c.setUint16(12, time, true);
    c.setUint16(14, day, true);
    c.setUint32(16, e.crc, true);
    c.setUint32(20, e.data.length, true);
    c.setUint32(24, e.data.length, true);
    c.setUint16(28, e.nameBytes.length, true);
    c.setUint16(30, 0, true);
    c.setUint16(32, 0, true);
    c.setUint16(34, 0, true);
    c.setUint16(36, 0, true);
    c.setUint32(38, 0, true);
    c.setUint32(42, offset, true);
    cd.set(e.nameBytes, 46);
    central.push(cd);

    offset += local.length + e.data.length;
  }

  const centralSize = central.reduce((s, c) => s + c.length, 0);
  const end = new Uint8Array(22);
  const e = new DataView(end.buffer);
  e.setUint32(0, 0x06054B50, true);
  e.setUint16(4, 0, true);
  e.setUint16(6, 0, true);
  e.setUint16(8, entries.length, true);
  e.setUint16(10, entries.length, true);
  e.setUint32(12, centralSize, true);
  e.setUint32(16, offset, true);
  e.setUint16(20, 0, true);

  const total = chunks.reduce((s, c) => s + c.length, 0) + centralSize + end.length;
  const out = new Uint8Array(total);
  let p = 0;
  for (const c of chunks) { out.set(c, p); p += c.length; }
  for (const c of central) { out.set(c, p); p += c.length; }
  out.set(end, p);
  return out;
}

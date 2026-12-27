// Deterministic offline QR Code generator (Byte mode, Version 3-L: 29x29, 55 data + 15 EC bytes)
function buildQrSvg(text) {
  const bytes = Array.from(Buffer.from(text, 'utf8'));
  if (bytes.length > 53) throw new Error('QR payload exceeds Version 3-L byte capacity');
  const bits = [];
  const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  pushBits(0, Math.min(4, 440 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const pad = [0xec, 0x11];
  let pi = 0;
  while (bits.length < 440) { pushBits(pad[pi++ % 2], 8); }
  const data = [];
  for (let i = 0; i < 440; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    data.push(v);
  }
  const exp = new Uint8Array(512), log = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
  const gfMul = (a, b) => (a === 0 || b === 0) ? 0 : exp[log[a] + log[b]];
  let gen = [1];
  for (let i = 0; i < 15; i++) {
    const next = new Array(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], exp[i]);
    }
    gen = next;
  }
  const msg = data.concat(new Array(15).fill(0));
  for (let i = 0; i < data.length; i++) {
    const factor = msg[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) msg[i + j] ^= gfMul(gen[j], factor);
    }
  }
  const codewords = data.concat(msg.slice(data.length));
  const size = 29;
  const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  const placeFinder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const rr = r0 + r, cc = c0 + c;
      if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
      if (r === -1 || r === 7 || c === -1 || c === 7) grid[rr][cc] = 0;
      else if (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) grid[rr][cc] = 1;
      else grid[rr][cc] = 0;
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);
  for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) {
    grid[22 + r][22 + c] = (Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0)) ? 1 : 0;
  }
  for (let i = 8; i < size - 8; i++) {
    if (grid[6][i] === -1) grid[6][i] = i % 2 === 0 ? 1 : 0;
    if (grid[i][6] === -1) grid[i][6] = i % 2 === 0 ? 1 : 0;
  }
  grid[size - 8][8] = 1;
  // Reserve format info slots
  for (let i = 0; i < 9; i++) {
    if (grid[8][i] === -1) grid[8][i] = 0;
    if (grid[i][8] === -1) grid[i][8] = 0;
  }
  for (let i = 0; i < 8; i++) {
    if (grid[8][size - 1 - i] === -1) grid[8][size - 1 - i] = 0;
    if (grid[size - 1 - i][8] === -1) grid[size - 1 - i][8] = 0;
  }
  // Place data bits with mask 0: (r + c) % 2 === 0
  let bitIdx = 0;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    const upward = ((size - 1 - col) >> 1) % 2 === 0;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (const c of [col, col - 1]) {
        if (grid[r][c] !== -1) continue;
        const cw = codewords[bitIdx >> 3] || 0;
        let b = (cw >> (7 - (bitIdx & 7))) & 1;
        bitIdx++;
        if ((r + c) % 2 === 0) b ^= 1;
        grid[r][c] = b;
      }
    }
  }
  // Format string for ECC L (01) + Mask 0 (000) -> 111011111000100
  const fmt = '111011111000100';
  for (let i = 0; i < 6; i++) { grid[8][i] = Number(fmt[i]); grid[size - 1 - i][8] = Number(fmt[i]); }
  grid[8][7] = Number(fmt[6]); grid[size - 7][8] = Number(fmt[6]);
  grid[8][8] = Number(fmt[7]); grid[8][size - 8] = Number(fmt[7]);
  grid[7][8] = Number(fmt[8]); grid[8][size - 7] = Number(fmt[8]);
  for (let i = 9; i < 15; i++) { grid[14 - i][8] = Number(fmt[i]); grid[8][size - 15 + i] = Number(fmt[i]); }
  let d = '';
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    if (grid[r][c] === 1) d += `M${c + 4},${r + 4}h1v1h-1z`;
  }
  return `<svg id="parish-qr-svg" viewBox="0 0 37 37" width="188" height="188" shape-rendering="crispEdges" role="img" aria-label="QR Code para abrir o Exame de Consciência" style="background: #FFFDF9; border-radius: 14px; border: 1px solid var(--border-subtle); display: block; margin: 0 auto;"><path fill="#2A0E15" d="${d}"/></svg>`;
}

module.exports = { buildQrSvg };

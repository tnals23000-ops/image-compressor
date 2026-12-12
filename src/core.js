export const MAX_BYTES = 10000000;
export const MAX_PIXELS = 20000000;
const HEIC_BRANDS = ['heic','heix','heim','heis','hevc','hevx','hevm','hevs','mif1','msf1'];

// File extensions and MIME types are not trusted: the header decides the decoder path.
const ascii = (bytes, start, end) => String.fromCharCode(...bytes.slice(start, end));
export function detectFormat(bytes) {
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'jpeg';
  if (bytes.length >= 8 && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10) return 'png';
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') return 'webp';
  if (bytes.length >= 12 && ascii(bytes, 4, 8) === 'ftyp' && HEIC_BRANDS.includes(ascii(bytes, 8, 12).toLowerCase())) return 'heic';
  return 'unknown';
}

// PNG stores width and height as big-endian uint32 inside the IHDR chunk.
export function pngDimensions(bytes) {
  if (bytes.length < 24 || ascii(bytes, 12, 16) !== 'IHDR') throw new Error('corrupt');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16), height = view.getUint32(20);
  if (!width || !height) throw new Error('corrupt');
  if (width * height > MAX_PIXELS) throw new Error('pixels');
  return {width, height};
}

// Read SOF before asking the browser to allocate decoded pixels.
export function jpegDimensions(bytes) {
  if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) throw new Error('unsupported');
  let offset = 2;
  while (offset + 3 < bytes.length) {
    if (bytes[offset++] !== 255) throw new Error('corrupt');
    while (bytes[offset] === 255) offset++;
    const marker = bytes[offset++];
    if (marker === 217 || marker === 218) break;
    const length = (bytes[offset] << 8) | bytes[offset + 1];
    if (length < 2 || offset + length > bytes.length) throw new Error('corrupt');
    if ([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)) {
      if (length < 8) throw new Error('corrupt');
      const height = (bytes[offset+3]<<8)|bytes[offset+4];
      const width = (bytes[offset+5]<<8)|bytes[offset+6];
      if (!width || !height) throw new Error('corrupt');
      if (width * height > MAX_PIXELS) throw new Error('pixels');
      return {width,height};
    }
    offset += length;
  }
  throw new Error('corrupt');
}

export async function encodeJPEG(canvas, quality) {
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(result => result ? resolve(result) : reject(new Error('memory')), 'image/jpeg', quality);
  });
  if (blob.type !== 'image/jpeg') throw new Error('unsupported');
  return blob;
}

// Conservative quality floor; never hide an oversized result as success.
export async function searchQuality(canvas, limit) {
  const minimum = await encodeJPEG(canvas, .35);
  if (minimum.size > limit) return {blob:null, minimumBytes:minimum.size};
  let best = minimum, low = .35, high = .95;
  const maximum = await encodeJPEG(canvas, high);
  if (maximum.size <= limit) return {blob:maximum, minimumBytes:minimum.size};
  for (let i=0;i<8;i++) {
    const quality=(low+high)/2;
    const candidate=await encodeJPEG(canvas, quality);
    if (candidate.size<=limit) {best=candidate;low=quality;} else high=quality;
  }
  return {blob:best, minimumBytes:minimum.size};
}

// A re-encode is only a compression when it is smaller than the source. A small
// or already-optimised PNG/WebP can grow when it becomes JPEG, so the caller keeps
// the untouched source in that case instead of handing back a bigger file.
export function pickSmaller(candidateBytes, originalBytes) {
  if (!Number.isFinite(candidateBytes) || candidateBytes <= 0) return 'original';
  return candidateBytes < originalBytes ? 'candidate' : 'original';
}

// Savings as a percentage with one decimal; never negative for the files this
// tool hands back (the source is the floor). Rounded to 0.1% to match display.
export function savingsPercent(originalBytes, resultBytes) {
  if (!originalBytes || !Number.isFinite(resultBytes)) return 0;
  return Math.round(1000 * (originalBytes - resultBytes) / originalBytes) / 10;
}

export function targetBytes(value) {
  if (!/^\d+$/.test(String(value))) throw new Error('target');
  const kb = Number(value);
  if (!Number.isInteger(kb) || kb < 10 || kb > 1000) throw new Error('target');
  return kb * 1000;
}

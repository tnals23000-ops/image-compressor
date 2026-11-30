export const MAX_BYTES = 10000000;
export const MAX_PIXELS = 20000000;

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

export function targetBytes(value) {
  if (!/^\d+$/.test(String(value))) throw new Error('target');
  const kb = Number(value);
  if (!Number.isInteger(kb) || kb < 10 || kb > 1000) throw new Error('target');
  return kb * 1000;
}

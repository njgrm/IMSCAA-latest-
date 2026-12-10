const MAX_UPLOAD_BYTES = 3 * 1024 * 1024; // upload_payment_proof.php rejects anything larger
const MAX_DIMENSION = 1600;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function loadImageSource(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file);
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('The selected image could not be read. Try another photo.'));
    };
    img.src = url;
  });
}

function decodedBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  return Math.floor((base64.length * 3) / 4);
}

/**
 * Reads a receipt photo from the browser, downsizes it and re-encodes it as a
 * JPEG data URL that fits the 3 MB server limit. Mirrors the quality trimming
 * the Expo app does through expo-image-picker.
 */
export async function fileToReceiptDataUrl(file: File): Promise<string> {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new Error('Only JPEG, PNG, or WebP images are accepted.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('That photo is too large. Choose one under 15 MB.');
  }

  const source = await loadImageSource(file);
  const sourceWidth = 'naturalWidth' in source ? source.naturalWidth : source.width;
  const sourceHeight = 'naturalHeight' in source ? source.naturalHeight : source.height;
  if (!sourceWidth || !sourceHeight) {
    throw new Error('The selected image could not be read. Try another photo.');
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(sourceWidth, sourceHeight));
  let width = Math.max(1, Math.round(sourceWidth * scale));
  let height = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Your browser could not process this image.');
  }

  const draw = () => {
    canvas.width = width;
    canvas.height = height;
    // White backdrop: transparent PNGs would otherwise become black in JPEG.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(source as CanvasImageSource, 0, 0, width, height);
  };

  draw();
  let quality = 0.85;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);

  while (decodedBytes(dataUrl) > MAX_UPLOAD_BYTES && quality > 0.4) {
    quality = Math.round((quality - 0.1) * 100) / 100;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  while (decodedBytes(dataUrl) > MAX_UPLOAD_BYTES && width > 480 && height > 480) {
    width = Math.round(width * 0.8);
    height = Math.round(height * 0.8);
    draw();
    dataUrl = canvas.toDataURL('image/jpeg', 0.7);
  }
  if (decodedBytes(dataUrl) > MAX_UPLOAD_BYTES) {
    throw new Error('The photo could not be compressed below 3 MB. Try a smaller image.');
  }

  if (source instanceof ImageBitmap) source.close();
  return dataUrl;
}

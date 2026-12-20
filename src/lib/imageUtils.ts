export interface PreparedUploadFile {
  base64: string;
  mimeType: string;
  isPdf: boolean;
}

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|heic|heif|bmp|gif)$/i;
const PDF_EXT_RE = /\.pdf$/i;

export function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || PDF_EXT_RE.test(file.name);
}

export function isImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) return true;
  if (!file.type && IMAGE_EXT_RE.test(file.name)) return true;
  return IMAGE_EXT_RE.test(file.name);
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image'));
    img.src = src;
  });
}

/**
 * Prepares a mobile camera photo, gallery image, or PDF for upload to the server proxy.
 * Large photos are resized (max 1600px longest side) and re-encoded as JPEG so mobile
 * uploads stay small, fast, and in a universally supported MIME type.
 */
export async function prepareFileForScan(
  file: File,
  allowPdf: boolean,
): Promise<PreparedUploadFile> {
  const pdf = isPdfFile(file);
  const image = isImageFile(file);

  if (pdf) {
    if (!allowPdf) {
      throw new Error('Please take or select a photo of the medicine or prescription.');
    }
    if (file.size > 3.2 * 1024 * 1024) {
      throw new Error('PDF file must be 3.2 MB or smaller for cloud scanning. Take a photo of the lab page or paste values as text.');
    }
    const dataUrl = await readAsDataUrl(file);
    const base64 = dataUrl.split(',')[1] ?? '';
    if (!base64) throw new Error('Could not read PDF content.');
    return {base64, mimeType: 'application/pdf', isPdf: true};
  }

  if (!image) {
    throw new Error(
      allowPdf
        ? 'Please capture or choose a photo (JPG, PNG, WebP) or PDF lab report.'
        : 'Please capture or choose a photo (JPG, PNG, WebP) of the medicine or prescription.',
    );
  }

  if (file.size > 25 * 1024 * 1024) {
    throw new Error('Image file is too large (max 25 MB).');
  }

  const rawDataUrl = await readAsDataUrl(file);
  try {
    const img = await loadImage(rawDataUrl);
    const attempts = [
      {maxDim: 1600, quality: 0.85},
      {maxDim: 1280, quality: 0.72},
      {maxDim: 1024, quality: 0.6},
    ];
    for (const attempt of attempts) {
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;

      if (width > attempt.maxDim || height > attempt.maxDim) {
        const scale = attempt.maxDim / Math.max(width, height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', attempt.quality);
        const base64 = compressed.split(',')[1] ?? '';
        // Keep base64 comfortably under Vercel's 4.5 MB request body limit
        if (base64 && base64.length <= 3_800_000) {
          return {base64, mimeType: 'image/jpeg', isPdf: false};
        }
      }
    }
  } catch {
    // Fallback to raw bytes if the browser cannot decode onto canvas
  }

  const fallbackMime =
    file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/jpeg'
      ? file.type
      : file.type === 'image/jpg'
        ? 'image/jpeg'
        : 'image/jpeg';
  const base64 = rawDataUrl.split(',')[1] ?? '';
  if (!base64) throw new Error('Could not read image data.');
  if (base64.length > 4_000_000) {
    throw new Error('Photo is too large to upload. Try taking a closer shot or lowering camera resolution.');
  }
  return {base64, mimeType: fallbackMime, isPdf: false};
}

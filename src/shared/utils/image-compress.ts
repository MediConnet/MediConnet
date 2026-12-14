import { isAxiosError } from 'axios';

export const IMAGES_TOO_HEAVY_MESSAGE =
  'Las imágenes son demasiado pesadas. Usa fotos más livianas o menos fotos en la galería.';

export const MAX_ORIGINAL_IMAGE_BYTES = 15 * 1024 * 1024;

export const isPayloadTooLargeError = (error: unknown): boolean => {
  if (!isAxiosError(error)) return false;
  if (error.response?.status === 413) return true;
  return !error.response && error.code === 'ERR_NETWORK';
};

export const isRemoteImageUrl = (value?: string | null): boolean =>
  !!value && /^https?:\/\//i.test(value);

const loadImage = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen'));
    };
    img.src = url;
  });

const hasTransparency = (ctx: CanvasRenderingContext2D, w: number, h: number): boolean => {
  const data = ctx.getImageData(0, 0, w, h).data;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) return true;
  }
  return false;
};

export const compressImageToDataUrl = async (
  file: File,
  maxSize = 1600,
  quality = 0.8,
): Promise<string> => {
  const img = await loadImage(file);
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo procesar la imagen');

  const canTransparent = file.type === 'image/png' || file.type === 'image/webp';
  ctx.drawImage(img, 0, 0, width, height);

  if (canTransparent && hasTransparency(ctx, width, height)) {
    return canvas.toDataURL('image/webp', quality);
  }

  const flat = document.createElement('canvas');
  flat.width = width;
  flat.height = height;
  const flatCtx = flat.getContext('2d');
  if (!flatCtx) throw new Error('No se pudo procesar la imagen');
  flatCtx.fillStyle = '#ffffff';
  flatCtx.fillRect(0, 0, width, height);
  flatCtx.drawImage(img, 0, 0, width, height);
  return flat.toDataURL('image/jpeg', quality);
};

const MAX_IMAGE_EDGE = 1600;
const TARGET_IMAGE_BYTES = 900 * 1024;

const loadImage = (file: File) => new Promise<HTMLImageElement>((resolve, reject) => {
  const source = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => { URL.revokeObjectURL(source); resolve(image); };
  image.onerror = () => { URL.revokeObjectURL(source); reject(new Error('อ่านรูปภาพไม่สำเร็จ')); };
  image.src = source;
});

const canvasBlob = (canvas: HTMLCanvasElement, quality: number) => new Promise<Blob | null>((resolve) => {
  canvas.toBlob(resolve, 'image/webp', quality);
});

export async function optimizeImageFile(file: File) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') return file;

  try {
    const image = await loadImage(file);
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    let quality = 0.84;
    let blob = await canvasBlob(canvas, quality);
    while (blob && blob.size > TARGET_IMAGE_BYTES && quality > 0.58) {
      quality -= 0.08;
      blob = await canvasBlob(canvas, quality);
    }
    if (!blob || blob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'profile';
    return new File([blob], `${baseName}.webp`, { type: 'image/webp', lastModified: Date.now() });
  } catch {
    return file;
  }
}

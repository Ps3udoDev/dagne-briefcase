const MAX_WIDTH = 1920;
const QUALITY = 0.82;

/**
 * Re-encodes a photo as WebP (max 1920px wide) in the browser before uploading.
 * Returns the original file when it can't help (SVG/GIF, unsupported browser, or a
 * result that isn't smaller), so uploads never break because of compression.
 */
export async function compressImage(file: File): Promise<File> {
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_WIDTH / bitmap.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', QUALITY)
    );
    // Safari < 16 silently returns PNG for unsupported types: keep the original then.
    if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) return file;

    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', {
      type: 'image/webp',
    });
  } catch {
    return file;
  }
}

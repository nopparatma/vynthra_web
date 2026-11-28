/** Downloads the image through a temporary link. */
export async function saveImage(blob: Blob, filename: string): Promise<void> {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // some browsers start the download after the click returns
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Hands the image to the share sheet when the browser can share files, otherwise saves it.
 * Cancelling the sheet is not an error and saves nothing (it counts as 'shared': the person decided).
 * Any other failure of the sheet falls back to saving, so the person still gets the picture.
 */
export async function shareImage(blob: Blob, filename: string): Promise<'shared' | 'saved'> {
  const file = new File([blob], filename, { type: blob.type || 'image/png' });
  const data = { files: [file] };
  if (typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare(data)) {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (e) {
      if ((e as { name?: string } | null)?.name === 'AbortError') return 'shared';
    }
  }
  await saveImage(blob, filename);
  return 'saved';
}

// Saves a PNG through the browser's download, e.g. fogvision-2026-12-19-21-04-05.png.
// Nothing is uploaded: the file goes straight from memory to this device's downloads.
export function downloadPng(blob) {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()].map(pad).join('-');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `fogvision-${stamp}.png`;
  link.click();
  // The download has started from the URL by now; free the memory it points to soon after.
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

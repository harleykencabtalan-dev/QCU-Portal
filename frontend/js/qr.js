/**
 * Deterministic client-side SVG QR matrix & 1D Barcode renderer (zero external assets).
 */
window.QcuQr = (() => {
  function hashPayload(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function isFinderCell(r, c, size) {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= size - 7;
    const inBottomLeft = r >= size - 7 && c < 7;
    if (!inTopLeft && !inTopRight && !inBottomLeft) return null;

    const lr = r >= size - 7 ? r - (size - 7) : r;
    const lc = c >= size - 7 ? c - (size - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  }

  function renderQrSvg(payload, px = 148, color = "#0a2558") {
    const grid = 21;
    let seed = hashPayload(String(payload || "QCU-PORTAL"));
    const rects = [];

    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const finder = isFinderCell(r, c, grid);
        let filled = false;
        if (finder !== null) {
          filled = finder;
        } else if ((r === 6 || c === 6) && r >= 8 && r <= 12 && c >= 8 && c <= 12) {
          filled = (r + c) % 2 === 0;
        } else {
          seed = (Math.imul(seed, 1664525) + 1013904223 + r * 31 + c * 17) >>> 0;
          filled = (seed & 7) < 4;
        }
        if (filled) {
          rects.push(`<rect x="${c}" y="${r}" width="1" height="1" rx="0.18"/>`);
        }
      }
    }

    return `<svg width="${px}" height="${px}" viewBox="0 0 ${grid} ${grid}" fill="${color}" role="img" aria-label="QR Code for ${String(payload).replace(/"/g, "&quot;")}">${rects.join("")}</svg>`;
  }

  function renderBarcodeSvg(code, width = 180, height = 38, color = "#1e293b") {
    const str = String(code || "23-0108");
    let seed = hashPayload(str);
    const bars = [];
    let x = 2;
    while (x < width - 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const w = (seed % 3) + 1;
      const gap = ((seed >> 4) % 2) + 1.4;
      bars.push(`<rect x="${x.toFixed(1)}" y="0" width="${w}" height="${height}"/>`);
      x += w + gap;
    }
    return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="${color}" role="img" aria-label="Barcode ${str.replace(/"/g, "&quot;")}">${bars.join("")}</svg>`;
  }

  return { renderQrSvg, renderBarcodeSvg };
})();

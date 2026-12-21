import { getFontEmbedCSS, toCanvas } from 'html-to-image';
import { jsPDF } from 'jspdf';

/**
 * Renders each [data-pdf-section] of `root` to an image (the browser lays out the Arabic text itself,
 * so shaping and RTL stay correct) and flows the images onto A4 pages without cutting a section in two
 * unless it's taller than a page.
 */
export async function exportPdf(root: HTMLElement, filename: string) {
  const prevWidth = root.style.width;
  root.style.width = '820px';
  root.classList.add('exporting');
  try {
    await document.fonts.ready;
    const filter = (n: HTMLElement) => !(n instanceof HTMLElement && n.dataset?.noexport !== undefined);
    const fontEmbedCSS = await getFontEmbedCSS(root);
    const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-pdf-section]'));
    // note: no `backgroundColor` option, since html-to-image applies it to the cloned root and hides its own background
    const opts = { pixelRatio: 2, filter, fontEmbedCSS, cacheBust: false };
    const onCream = (c: HTMLCanvasElement) => {
      const out = document.createElement('canvas');
      out.width = c.width;
      out.height = c.height;
      const ctx = out.getContext('2d')!;
      ctx.fillStyle = '#F8F6F1';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(c, 0, 0);
      return out;
    };
    // warm-up: the first render can come back blank while embedded fonts/images decode
    if (sections[0]) {
      await toCanvas(sections[0], opts);
      await new Promise((r) => setTimeout(r, 150));
    }

    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    const pageW = 210;
    const pageH = 297;
    const margin = 12;
    const contentW = pageW - margin * 2;
    const contentH = pageH - margin * 2;
    let y = margin;
    let first = true;

    const paintBg = () => {
      pdf.setFillColor(248, 246, 241);
      pdf.rect(0, 0, pageW, pageH, 'F');
    };
    paintBg();

    for (const s of sections) {
      const canvas = onCream(await toCanvas(s, opts));
      const mmPerPx = contentW / canvas.width;
      const hMm = canvas.height * mmPerPx;
      const forceBreak = s.dataset.pdfBreak !== undefined;

      if (!first && (forceBreak || y + hMm > pageH - margin) && hMm <= contentH) {
        pdf.addPage();
        paintBg();
        y = margin;
      }

      if (hMm <= contentH) {
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', margin, y, contentW, hMm);
        y += hMm + 6;
      } else {
        // slice tall sections across pages
        if (!first && y > margin) {
          pdf.addPage();
          paintBg();
          y = margin;
        }
        const slicePx = Math.floor(contentH / mmPerPx);
        for (let top = 0; top < canvas.height; top += slicePx) {
          const h = Math.min(slicePx, canvas.height - top);
          const part = document.createElement('canvas');
          part.width = canvas.width;
          part.height = h;
          part.getContext('2d')!.drawImage(canvas, 0, top, canvas.width, h, 0, 0, canvas.width, h);
          if (top > 0) {
            pdf.addPage();
            paintBg();
          }
          pdf.addImage(part.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, contentW, h * mmPerPx);
          y = margin + h * mmPerPx + 6;
        }
      }
      first = false;
    }
    const url = URL.createObjectURL(pdf.output('blob'));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } finally {
    root.style.width = prevWidth;
    root.classList.remove('exporting');
  }
}

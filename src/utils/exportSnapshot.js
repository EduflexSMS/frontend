import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

/**
 * Captures a DOM element at high (Retina) resolution using html2canvas.
 */
export const captureElementToCanvas = async (element, backgroundColor = '#f8fafc') => {
    if (!element) {
        throw new Error('Export template element not found.');
    }

    // Ensure images inside the element are decoded before capture
    const imgs = Array.from(element.querySelectorAll('img'));
    await Promise.all(
        imgs.map((img) => {
            if (img.complete && img.naturalWidth > 0) return Promise.resolve();
            return new Promise((res) => {
                img.onload = res;
                img.onerror = res;
            });
        })
    );

    if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
    }

    // Give browser one paint frame to settle layout
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    return html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor,
        windowWidth: element.scrollWidth,
        windowHeight: element.scrollHeight
    });
};

/**
 * Downloads the exact rendered snapshot element as a high-res PNG image.
 */
export const downloadElementAsImage = async (element, filename = 'report.png', backgroundColor = '#f8fafc') => {
    const canvas = await captureElementToCanvas(element, backgroundColor);
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

/**
 * Downloads the exact rendered snapshot element as a crisp PDF preserving its exact visual design.
 */
export const downloadElementAsPDF = async (element, filename = 'report.pdf', backgroundColor = '#f8fafc') => {
    const canvas = await captureElementToCanvas(element, backgroundColor);
    const imgData = canvas.toDataURL('image/png', 1.0);

    // Choose orientation based on snapshot aspect ratio so it fits nicely with zero distortion
    const imgRatio = canvas.width / canvas.height;
    const orientation = imgRatio >= 1 ? 'landscape' : 'portrait';

    const doc = new jsPDF({
        orientation,
        unit: 'mm',
        format: 'a4',
        compress: true
    });

    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 8;
    const maxW = pageW - margin * 2;
    const maxH = pageH - margin * 2;

    // Seamless background matching the card canvas
    doc.setFillColor(backgroundColor);
    doc.rect(0, 0, pageW, pageH, 'F');

    let renderW = maxW;
    let renderH = renderW / imgRatio;

    if (renderH > maxH) {
        // If single page can fit with reasonable scale, scale to fit height nicely
        if (maxH / renderH >= 0.72) {
            renderH = maxH;
            renderW = renderH * imgRatio;
            const offsetX = (pageW - renderW) / 2;
            const offsetY = (pageH - renderH) / 2;
            doc.addImage(imgData, 'PNG', offsetX, offsetY, renderW, renderH, undefined, 'FAST');
        } else {
            // Very tall report: paginate cleanly across multiple A4 pages
            const pageCanvasHeightPx = (maxH / maxW) * canvas.width;
            let srcY = 0;
            let pageIndex = 0;

            while (srcY < canvas.height) {
                if (pageIndex > 0) {
                    doc.addPage();
                    doc.setFillColor(backgroundColor);
                    doc.rect(0, 0, pageW, pageH, 'F');
                }
                const sliceHeightPx = Math.min(pageCanvasHeightPx, canvas.height - srcY);
                const sliceCanvas = document.createElement('canvas');
                sliceCanvas.width = canvas.width;
                sliceCanvas.height = sliceHeightPx;
                const sctx = sliceCanvas.getContext('2d');
                sctx.fillStyle = backgroundColor;
                sctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
                sctx.drawImage(canvas, 0, srcY, canvas.width, sliceHeightPx, 0, 0, canvas.width, sliceHeightPx);

                const sliceH = (sliceHeightPx / canvas.width) * maxW;
                doc.addImage(sliceCanvas.toDataURL('image/png', 1.0), 'PNG', margin, margin, maxW, sliceH, undefined, 'FAST');

                srcY += sliceHeightPx;
                pageIndex++;
            }
        }
    } else {
        const offsetX = (pageW - renderW) / 2;
        const offsetY = (pageH - renderH) / 2;
        doc.addImage(imgData, 'PNG', offsetX, offsetY, renderW, renderH, undefined, 'FAST');
    }

    doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
};

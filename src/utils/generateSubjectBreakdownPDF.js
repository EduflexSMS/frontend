import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { setupPdfFont, getTranslatedMonth, formatDate } from './pdfUtils';
import subjectModalBg from '../assets/subject-modal-bg.png';

const hexToRgb = (hex, fallback = [59, 130, 246]) => {
    if (!hex || typeof hex !== 'string') return fallback;
    const clean = hex.replace('#', '').trim();
    if (clean.length === 3) {
        const r = parseInt(clean[0] + clean[0], 16);
        const g = parseInt(clean[1] + clean[1], 16);
        const b = parseInt(clean[2] + clean[2], 16);
        return [r, g, b].every(n => !isNaN(n)) ? [r, g, b] : fallback;
    }
    if (clean.length !== 6) return fallback;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return [r, g, b].every(n => !isNaN(n)) ? [r, g, b] : fallback;
};

const mixWithWhite = (rgb, ratio = 0.88) => [
    Math.round(rgb[0] + (255 - rgb[0]) * ratio),
    Math.round(rgb[1] + (255 - rgb[1]) * ratio),
    Math.round(rgb[2] + (255 - rgb[2]) * ratio)
];

const loadBannerDataUrl = (src, accentRgb) =>
    new Promise((resolve) => {
        try {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                try {
                    const width = 1200;
                    const height = 280;
                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');

                    // Cover-crop the decorative background PNG
                    const imgRatio = img.width / img.height;
                    const boxRatio = width / height;
                    let drawW, drawH, offsetX, offsetY;
                    if (imgRatio > boxRatio) {
                        drawH = height;
                        drawW = height * imgRatio;
                        offsetX = (width - drawW) / 2;
                        offsetY = 0;
                    } else {
                        drawW = width;
                        drawH = width / imgRatio;
                        offsetX = 0;
                        offsetY = height - drawH; // favor fluid waves at bottom
                    }
                    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

                    // Soft glassmorphism readability scrim matching the modal header
                    const grad = ctx.createLinearGradient(0, 0, width, height);
                    grad.addColorStop(0, 'rgba(255, 255, 255, 0.86)');
                    grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.68)');
                    grad.addColorStop(1, `rgba(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]}, 0.16)`);
                    ctx.fillStyle = grad;
                    ctx.fillRect(0, 0, width, height);

                    resolve(canvas.toDataURL('image/jpeg', 0.92));
                } catch {
                    resolve(null);
                }
            };
            img.onerror = () => resolve(null);
            img.src = src;
        } catch {
            resolve(null);
        }
    });

const getStatusRgb = (pct) => {
    if (pct >= 80) return [34, 197, 139];   // Emerald #22C58B
    if (pct >= 45) return [240, 165, 52];   // Amber #F0A534
    return [239, 68, 68];                   // Coral Red #EF4444
};

export const generateSubjectBreakdownPDF = async ({
    subjectName,
    teacherName,
    subjectFee = 0,
    subjectFeeType = 'monthly',
    subjectClassDaysCount = 5,
    accentColor = '#3b82f6',
    selectedMonth,
    details = [],
    totalStudents = 0,
    totalPaid = 0,
    totalCollected = 0,
    teacherShare = 0,
    instituteShare = 0,
    collectionPct = 0,
    currentLang = 'en',
    t
}) => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    setupPdfFont(doc, currentLang);

    const fontFamily = currentLang === 'si' ? 'NotoSansSinhala' : 'helvetica';
    const isSinhala = currentLang === 'si';
    const setFont = (style = 'normal', size = 10) => {
        doc.setFont(fontFamily, isSinhala ? 'normal' : style);
        doc.setFontSize(size);
    };

    const PAGE_W = 210;
    const PAGE_H = 297;
    const MARGIN = 14;
    const CONTENT_W = PAGE_W - MARGIN * 2; // 182mm

    const accentRgb = hexToRgb(accentColor, [59, 130, 246]);
    const accentLightRgb = mixWithWhite(accentRgb, 0.88);
    const emeraldRgb = [34, 197, 139];
    const emeraldLightRgb = [236, 253, 245];
    const slate900 = [15, 23, 42];
    const slate700 = [51, 65, 85];
    const slate500 = [100, 116, 139];
    const slate400 = [148, 163, 184];
    const borderRgb = [226, 232, 240];
    const bgCanvas = [248, 250, 252];

    const dateStr = formatDate(new Date(), currentLang);
    const monthStr = getTranslatedMonth(selectedMonth, t);
    const safeFee = Number(subjectFee) || 0;
    const feeTypeLabel = subjectFeeType === 'daily'
        ? `Day Fee (${subjectClassDaysCount} days)`
        : 'Monthly Fee';
    const subjectInitials = (subjectName || 'S')
        .split(/\s+/)
        .slice(0, 2)
        .map(w => w[0] || '')
        .join('')
        .toUpperCase();

    // Soft page canvas background
    doc.setFillColor(...bgCanvas);
    doc.rect(0, 0, PAGE_W, PAGE_H, 'F');

    // ── 1. HERO BANNER WITH DECORATIVE PNG ────────────────────────────────────
    const bannerY = 10;
    const bannerH = 44;

    // Subtle card shadow
    doc.setFillColor(226, 232, 240);
    doc.roundedRect(MARGIN, bannerY + 1, CONTENT_W, bannerH, 5, 5, 'F');

    // Banner base
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(MARGIN, bannerY, CONTENT_W, bannerH, 5, 5, 'F');

    const bannerDataUrl = await loadBannerDataUrl(subjectModalBg, accentRgb);
    if (bannerDataUrl) {
        doc.saveGraphicsState();
        doc.roundedRect(MARGIN, bannerY, CONTENT_W, bannerH, 5, 5, null);
        doc.clip();
        doc.addImage(bannerDataUrl, 'JPEG', MARGIN, bannerY, CONTENT_W, bannerH, undefined, 'FAST');
        doc.restoreGraphicsState();
    }

    // Crisp left accent stripe inside banner
    doc.setFillColor(...accentRgb);
    doc.roundedRect(MARGIN, bannerY, CONTENT_W, 2.2, 1.1, 1.1, 'F');
    doc.rect(MARGIN, bannerY + 1.1, CONTENT_W, 1.2, 'F');

    // Banner border
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, bannerY, CONTENT_W, bannerH, 5, 5, 'S');

    // Emblem badge
    const emblemSize = 16;
    const emblemX = MARGIN + 7;
    const emblemY = bannerY + 13;
    doc.setFillColor(...accentRgb);
    doc.roundedRect(emblemX, emblemY, emblemSize, emblemSize, 4, 4, 'F');
    setFont('bold', 14);
    doc.setTextColor(255, 255, 255);
    doc.text(subjectInitials, emblemX + emblemSize / 2, emblemY + 10.2, { align: 'center' });

    // Eyebrow & Title
    const textX = emblemX + emblemSize + 5.5;
    setFont('bold', 7);
    doc.setTextColor(...accentRgb);
    doc.text('EDUFLEX INSTITUTE OS  •  GRADE BREAKDOWN REPORT', textX, bannerY + 13.5);

    setFont('bold', 18);
    doc.setTextColor(...slate900);
    const maxTitleW = 92;
    const titleLines = doc.splitTextToSize(subjectName || 'Subject', maxTitleW);
    const displayTitle = titleLines[0] + (titleLines.length > 1 ? '…' : '');
    doc.text(displayTitle, textX, bannerY + 22);

    // Teacher & Fee pills row
    let pillX = textX;
    const pillY = bannerY + 26.5;

    if (teacherName) {
        setFont('bold', 7.5);
        const tw = doc.getTextWidth(teacherName) + 6;
        doc.setFillColor(...accentLightRgb);
        doc.roundedRect(pillX, pillY, tw, 6.5, 2, 2, 'F');
        doc.setTextColor(...accentRgb);
        doc.text(teacherName, pillX + 3, pillY + 4.4);
        pillX += tw + 2.5;
    }

    const feeText = `LKR ${safeFee.toLocaleString()}  •  ${feeTypeLabel}`;
    setFont('bold', 7.5);
    const fw = doc.getTextWidth(feeText) + 6;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.25);
    doc.roundedRect(pillX, pillY, fw, 6.5, 2, 2, 'FD');
    doc.setTextColor(...slate700);
    doc.text(feeText, pillX + 3, pillY + 4.4);

    // Right metadata glass card inside hero banner
    const metaW = 46;
    const metaH = 26;
    const metaX = MARGIN + CONTENT_W - metaW - 6;
    const metaY = bannerY + 10;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.25);
    doc.roundedRect(metaX, metaY, metaW, metaH, 3.5, 3.5, 'FD');

    setFont('bold', 6.5);
    doc.setTextColor(...slate500);
    doc.text(String(t('month') || 'MONTH').toUpperCase(), metaX + 4, metaY + 6.5);
    setFont('bold', 11.5);
    doc.setTextColor(...slate900);
    doc.text(monthStr, metaX + 4, metaY + 12.2);

    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.2);
    doc.line(metaX + 4, metaY + 15.2, metaX + metaW - 4, metaY + 15.2);

    setFont('normal', 6.8);
    doc.setTextColor(...slate500);
    doc.text(`${t('generated_on')}:`, metaX + 4, metaY + 20.5);
    setFont('bold', 7.2);
    doc.setTextColor(...slate700);
    doc.text(dateStr, metaX + metaW - 4, metaY + 20.5, { align: 'right' });

    // ── 2. 4 KPI SUMMARY CARDS ────────────────────────────────────────────────
    const kpiY = bannerY + bannerH + 6;
    const kpiGap = 3.6;
    const kpiW = (CONTENT_W - kpiGap * 3) / 4;
    const kpiH = 26;

    const kpis = [
        {
            label: t('total_students'),
            value: totalStudents.toLocaleString(),
            sub: `Across ${details.length} ${details.length === 1 ? 'grade' : 'grades'}`,
            color: [59, 130, 246]
        },
        {
            label: `${t('paid_count')} (${monthStr})`,
            value: `${totalPaid}`,
            sub: `${collectionPct}% collection rate`,
            color: [34, 197, 139],
            progress: collectionPct
        },
        {
            label: t('collected_amount'),
            value: `LKR ${totalCollected.toLocaleString()}`,
            sub: `Gross for ${monthStr}`,
            color: [124, 140, 248]
        },
        {
            label: 'Teacher Share (80%)',
            value: `LKR ${teacherShare.toLocaleString()}`,
            sub: `Institute: LKR ${instituteShare.toLocaleString()}`,
            color: [240, 165, 52]
        }
    ];

    kpis.forEach((kpi, idx) => {
        const x = MARGIN + idx * (kpiW + kpiGap);

        // Card container
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...borderRgb);
        doc.setLineWidth(0.25);
        doc.roundedRect(x, kpiY, kpiW, kpiH, 3.5, 3.5, 'FD');

        // Soft colored dot indicator
        const tint = mixWithWhite(kpi.color, 0.85);
        doc.setFillColor(...tint);
        doc.roundedRect(x + kpiW - 9.5, kpiY + 3.8, 6.2, 6.2, 1.8, 1.8, 'F');
        doc.setFillColor(...kpi.color);
        doc.circle(x + kpiW - 6.4, kpiY + 6.9, 1.4, 'F');

        // Label
        setFont('bold', 6);
        doc.setTextColor(...slate500);
        const labelStr = String(kpi.label || '').toUpperCase();
        const truncatedLabel = doc.splitTextToSize(labelStr, kpiW - 14)[0];
        doc.text(truncatedLabel, x + 3.8, kpiY + 7.2);

        // Value
        setFont('bold', 12.2);
        doc.setTextColor(...slate900);
        doc.text(kpi.value, x + 3.8, kpiY + 15.2);

        // Optional progress bar inside KPI card
        if (kpi.progress !== undefined) {
            const barX = x + 3.8;
            const barY = kpiY + 18.2;
            const barW = kpiW - 7.6;
            const barH = 1.9;
            doc.setFillColor(...mixWithWhite(kpi.color, 0.84));
            doc.roundedRect(barX, barY, barW, barH, 0.95, 0.95, 'F');
            const fillW = (Math.min(Math.max(kpi.progress, 0), 100) / 100) * barW;
            if (fillW > 0) {
                doc.setFillColor(...kpi.color);
                doc.roundedRect(barX, barY, fillW, barH, 0.95, 0.95, 'F');
            }
            setFont('normal', 6.4);
            doc.setTextColor(...slate500);
            doc.text(kpi.sub, x + 3.8, kpiY + 23.6);
        } else {
            setFont('normal', 6.5);
            doc.setTextColor(...slate500);
            doc.text(kpi.sub, x + 3.8, kpiY + 22.2);
        }
    });

    // ── 3. GRADE BREAKDOWN TABLE CARD ─────────────────────────────────────────
    const tableCardY = kpiY + kpiH + 7;

    // Section heading
    setFont('bold', 11.5);
    doc.setTextColor(...slate900);
    doc.text(t('grade_breakdown'), MARGIN + 1, tableCardY + 4.5);

    setFont('normal', 7.8);
    doc.setTextColor(...slate500);
    doc.text(`Student enrollment, collection progress & fee totals for ${monthStr}`, MARGIN + 1, tableCardY + 9);

    const rowMeta = details.map(row => {
        const rowCollected = row.collectedAmount !== undefined ? row.collectedAmount : (row.paidStudents * safeFee);
        const rowPct = subjectFeeType === 'daily'
            ? (row.totalStudents * subjectClassDaysCount > 0 ? Math.round((row.paidStudents / (row.totalStudents * subjectClassDaysCount)) * 100) : 0)
            : (row.totalStudents > 0 ? Math.round((row.paidStudents / row.totalStudents) * 100) : 0);
        return {
            ...row,
            rowCollected,
            rowPct,
            statusRgb: getStatusRgb(rowPct)
        };
    });

    const tableBody = rowMeta.map(row => [
        row.grade,
        String(row.totalStudents),
        '', // Progress bar drawn in didDrawCell
        subjectFeeType === 'daily' ? `${row.paidStudents} days` : `${row.paidStudents} / ${row.totalStudents}`,
        `LKR ${row.rowCollected.toLocaleString()}`
    ]);

    autoTable(doc, {
        startY: tableCardY + 12.5,
        margin: { left: MARGIN, right: MARGIN },
        head: [[
            String(t('grade') || 'GRADE').toUpperCase(),
            String(t('total_students') || 'TOTAL STUDENTS').toUpperCase(),
            'PROGRESS',
            String(`${t('paid_count')} (${monthStr})`).toUpperCase(),
            String(t('collected_amount') || 'COLLECTED AMOUNT').toUpperCase()
        ]],
        body: tableBody,
        foot: [[
            t('total'),
            String(totalStudents),
            '', // Total progress bar drawn in didDrawCell
            String(totalPaid),
            `LKR ${totalCollected.toLocaleString()}`
        ]],
        theme: 'plain',
        styles: {
            font: fontFamily,
            fontSize: 9,
            cellPadding: { top: 3.8, bottom: 3.8, left: 4, right: 4 },
            valign: 'middle',
            textColor: slate700,
            lineColor: borderRgb,
            lineWidth: 0
        },
        headStyles: {
            fillColor: [241, 245, 249],
            textColor: slate500,
            fontStyle: isSinhala ? 'normal' : 'bold',
            fontSize: 7.1,
            cellPadding: { top: 3.6, bottom: 3.6, left: 4, right: 4 }
        },
        bodyStyles: {
            fillColor: [255, 255, 255],
            minCellHeight: 11.2
        },
        alternateRowStyles: {
            fillColor: [252, 253, 255]
        },
        footStyles: {
            fillColor: emeraldLightRgb,
            textColor: [21, 128, 61],
            fontStyle: isSinhala ? 'normal' : 'bold',
            fontSize: 9.5,
            minCellHeight: 12.5
        },
        columnStyles: {
            0: { cellWidth: 46, fontStyle: isSinhala ? 'normal' : 'bold', textColor: slate900 },
            1: { cellWidth: 26, halign: 'center', fontStyle: isSinhala ? 'normal' : 'bold' },
            2: { cellWidth: 44, halign: 'center' },
            3: { cellWidth: 32, halign: 'center' },
            4: { cellWidth: 34, halign: 'right', fontStyle: isSinhala ? 'normal' : 'bold', textColor: accentRgb }
        },
        didParseCell: (data) => {
            if (data.section === 'body' && data.column.index === 3) {
                data.cell.text = ['']; // Drawn as colored rounded pill
            }
            if (data.section === 'foot' && data.column.index === 4) {
                data.cell.styles.textColor = [21, 128, 61];
            }
            if (data.section === 'foot' && data.column.index === 0) {
                data.cell.styles.textColor = slate900;
            }
            if (data.section === 'foot' && data.column.index === 1) {
                data.cell.styles.textColor = slate900;
            }
        },
        didDrawCell: (data) => {
            const { cell, section, column, row } = data;

            // Subtle bottom divider on body rows
            if (section === 'body' && column.index === 0) {
                doc.setDrawColor(...borderRgb);
                doc.setLineWidth(0.2);
                doc.line(MARGIN, cell.y + cell.height, PAGE_W - MARGIN, cell.y + cell.height);
            }

            // Progress bar inside body col 2
            if (section === 'body' && column.index === 2) {
                const info = rowMeta[row.index];
                if (!info) return;
                const barW = cell.width - 17;
                const barH = 2.4;
                const barX = cell.x + 3.5;
                const barY = cell.y + (cell.height - barH) / 2;

                doc.setFillColor(...mixWithWhite(info.statusRgb, 0.85));
                doc.roundedRect(barX, barY, barW, barH, 1.2, 1.2, 'F');

                const fillW = (Math.min(Math.max(info.rowPct, 0), 100) / 100) * barW;
                if (fillW > 0) {
                    doc.setFillColor(...info.statusRgb);
                    doc.roundedRect(barX, barY, fillW, barH, 1.2, 1.2, 'F');
                }

                setFont('bold', 7.6);
                doc.setTextColor(...info.statusRgb);
                doc.text(`${info.rowPct}%`, cell.x + cell.width - 3, barY + 2.1, { align: 'right' });
            }

            // Paid pill badge inside body col 3
            if (section === 'body' && column.index === 3) {
                const info = rowMeta[row.index];
                if (!info) return;
                const pillLabel = subjectFeeType === 'daily'
                    ? `${info.paidStudents} days`
                    : `${info.paidStudents} / ${info.totalStudents}`;
                const badgeRgb = info.paidStudents > 0 ? info.statusRgb : slate400;
                const badgeBg = mixWithWhite(badgeRgb, 0.86);

                setFont('bold', 7.6);
                const tw = doc.getTextWidth(pillLabel);
                const pW = Math.max(tw + 6, 15);
                const pH = 5.6;
                const pX = cell.x + (cell.width - pW) / 2;
                const pY = cell.y + (cell.height - pH) / 2;

                doc.setFillColor(...badgeBg);
                doc.setDrawColor(...mixWithWhite(badgeRgb, 0.65));
                doc.setLineWidth(0.2);
                doc.roundedRect(pX, pY, pW, pH, 2.8, 2.8, 'FD');

                doc.setTextColor(...badgeRgb);
                doc.text(pillLabel, pX + pW / 2, pY + 3.9, { align: 'center' });
            }

            // Total progress bar inside foot col 2
            if (section === 'foot' && column.index === 2) {
                const barW = cell.width - 17;
                const barH = 2.6;
                const barX = cell.x + 3.5;
                const barY = cell.y + (cell.height - barH) / 2;

                doc.setFillColor(209, 250, 229);
                doc.roundedRect(barX, barY, barW, barH, 1.3, 1.3, 'F');

                const fillW = (Math.min(Math.max(collectionPct, 0), 100) / 100) * barW;
                if (fillW > 0) {
                    doc.setFillColor(...emeraldRgb);
                    doc.roundedRect(barX, barY, fillW, barH, 1.3, 1.3, 'F');
                }

                setFont('bold', 7.8);
                doc.setTextColor(21, 128, 61);
                doc.text(`${collectionPct}%`, cell.x + cell.width - 3, barY + 2.2, { align: 'right' });
            }
        }
    });

    // Outer subtle border around table
    const tableEndY = doc.lastAutoTable.finalY || tableCardY + 40;
    const tableStartY = tableCardY + 12.5;
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, tableStartY, CONTENT_W, tableEndY - tableStartY, 3, 3, 'S');

    // ── 4. PAYMENT SUMMARY CARD ───────────────────────────────────────────────
    let summaryY = tableEndY + 10;
    const summaryH = 54;
    if (summaryY + summaryH + 18 > PAGE_H) {
        doc.addPage();
        doc.setFillColor(...bgCanvas);
        doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
        summaryY = 18;
    }

    // Soft shadow
    doc.setFillColor(226, 232, 240);
    doc.roundedRect(MARGIN, summaryY + 0.8, CONTENT_W, summaryH, 4.5, 4.5, 'F');

    // Main white card
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, summaryY, CONTENT_W, summaryH, 4.5, 4.5, 'FD');

    // Header row inside card
    setFont('bold', 12);
    doc.setTextColor(...slate900);
    doc.text(t('payment_summary'), MARGIN + 7, summaryY + 10.5);

    const splitLabel = '80 / 20 SPLIT';
    setFont('bold', 6.8);
    const spW = doc.getTextWidth(splitLabel) + 6;
    doc.setFillColor(...accentLightRgb);
    doc.roundedRect(MARGIN + CONTENT_W - spW - 7, summaryY + 5.6, spW, 5.8, 2.5, 2.5, 'F');
    doc.setTextColor(...accentRgb);
    doc.text(splitLabel, MARGIN + CONTENT_W - 7 - spW / 2, summaryY + 9.5, { align: 'center' });

    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.2);
    doc.line(MARGIN + 7, summaryY + 14.5, MARGIN + CONTENT_W - 7, summaryY + 14.5);

    // Left column: itemized breakdown + split bar
    const leftW = 102;
    const leftX = MARGIN + 7;

    setFont('normal', 9.2);
    doc.setTextColor(...slate500);
    doc.text(t('total_collected'), leftX, summaryY + 23.5);
    setFont('bold', 9.8);
    doc.setTextColor(...slate900);
    doc.text(`LKR ${totalCollected.toLocaleString()}`, leftX + leftW, summaryY + 23.5, { align: 'right' });

    setFont('normal', 9.2);
    doc.setTextColor(...slate500);
    doc.text(t('institute_share'), leftX, summaryY + 31.5);
    setFont('bold', 9.8);
    doc.setTextColor(220, 38, 38);
    doc.text(`- LKR ${instituteShare.toLocaleString()}`, leftX + leftW, summaryY + 31.5, { align: 'right' });

    // Visual 80/20 split bar
    const sBarY = summaryY + 39;
    const sBarH = 4;
    const teacherBarW = leftW * 0.8;
    const instBarW = leftW * 0.2;

    doc.setFillColor(...emeraldRgb);
    doc.roundedRect(leftX, sBarY, teacherBarW - 1, sBarH, 2, 2, 'F');
    doc.setFillColor(124, 140, 248);
    doc.roundedRect(leftX + teacherBarW + 1, sBarY, instBarW - 1, sBarH, 2, 2, 'F');

    setFont('bold', 6.8);
    doc.setTextColor(21, 128, 61);
    doc.text('Teacher 80%', leftX, sBarY + 8);
    doc.setTextColor(99, 102, 241);
    doc.text('Institute 20%', leftX + leftW, sBarY + 8, { align: 'right' });

    // Right column: highlighted Net Payable emerald box
    const boxX = leftX + leftW + 8;
    const boxW = CONTENT_W - 14 - leftW - 8;
    const boxY = summaryY + 19;
    const boxH = 29;

    doc.setFillColor(...emeraldLightRgb);
    doc.setDrawColor(...mixWithWhite(emeraldRgb, 0.45));
    doc.setLineWidth(0.35);
    doc.roundedRect(boxX, boxY, boxW, boxH, 3.5, 3.5, 'FD');

    setFont('bold', 7.2);
    doc.setTextColor(21, 128, 61);
    const payLabel = String(t('amount_to_pay') || 'AMOUNT TO PAY (80%)').toUpperCase();
    doc.text(doc.splitTextToSize(payLabel, boxW - 6)[0], boxX + boxW / 2, boxY + 9, { align: 'center' });

    setFont('bold', 14.5);
    doc.setTextColor(21, 128, 61);
    doc.text(`LKR ${teacherShare.toLocaleString()}`, boxX + boxW / 2, boxY + 19.5, { align: 'center' });

    setFont('normal', 6.8);
    doc.setTextColor(22, 163, 74);
    doc.text(`${monthStr} Net Payout`, boxX + boxW / 2, boxY + 25, { align: 'center' });

    // ── 5. CLEAN FOOTER ON EVERY PAGE ─────────────────────────────────────────
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        const fy = PAGE_H - 12;
        doc.setDrawColor(...borderRgb);
        doc.setLineWidth(0.25);
        doc.line(MARGIN, fy - 4, PAGE_W - MARGIN, fy - 4);

        setFont('normal', 7.5);
        doc.setTextColor(...slate400);
        doc.text(`EduFlex Institute OS  •  ${subjectName}  •  ${monthStr}  •  Generated on ${dateStr}`, MARGIN, fy);
        doc.text(`Page ${i} of ${totalPages}`, PAGE_W - MARGIN, fy, { align: 'right' });
    }

    const safeName = `${subjectName}${teacherName ? `_${teacherName}` : ''}_${t('grade_breakdown')}.pdf`;
    doc.save(safeName);
};

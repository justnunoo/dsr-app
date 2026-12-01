import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AVANGARDE_LOGO } from './logo';

// ─── Colour palette (matched to Word template) ────────────────────────────────
const NAVY       = [31,  78, 120] as [number, number, number]; // #1F4E78
const TITLE_NAVY = [31,  78, 121] as [number, number, number]; // #1F4E79
const WHITE      = [255, 255, 255] as [number, number, number];
const LGREY      = [240, 245, 251] as [number, number, number];
const BLACK      = [30,   30,  30] as [number, number, number];
const MGREY      = [120, 120, 120] as [number, number, number];
const DGREY      = [60,   60,  60] as [number, number, number];
const GREEN      = [0,  128,   0] as [number, number, number];
const AMBER      = [170,  90,   0] as [number, number, number];
const RED2       = [180,  30,  30] as [number, number, number];
const BORDER     = [183, 201, 214] as [number, number, number]; // #B7C9D6

type DocWithTable = jsPDF & { lastAutoTable: { finalY: number } };
function lastY(doc: jsPDF): number {
  return (doc as DocWithTable).lastAutoTable.finalY;
}

function formatDate(dateStr: string) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

function statusColor(s: string): [number, number, number] {
  if (s === 'G') return GREEN;
  if (s === 'A') return AMBER;
  if (s === 'R') return RED2;
  return DGREY;
}

// ─── Page furniture ───────────────────────────────────────────────────────────
function pageHeader(doc: jsPDF, reportRef: string) {
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, W, 30, 'F');

  // Logo (left column)
  try {
    doc.addImage(AVANGARDE_LOGO, 'PNG', 10, 3, 36, 22, undefined, 'FAST');
  } catch {
    doc.setFont('times', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(210, 90, 0);
    doc.text('Avangarde Design Services', 10, 14);
  }

  // Vertical divider
  doc.setDrawColor(...MGREY);
  doc.setLineWidth(0.3);
  doc.line(50, 3, 50, 27);

  // Title block (right column)
  doc.setFont('times', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...TITLE_NAVY);
  doc.text('MSCP - T3  |  DAILY SITE REPORT', 54, 11);

  doc.setFont('times', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...BLACK);
  doc.text('MULTI STOREY CAR PARK AND HOTELS', 54, 18);

  doc.setFont('times', 'bolditalic');
  doc.setFontSize(8.5);
  doc.setTextColor(...BLACK);
  doc.text('PROJECT SITE: TERMINAL 3, Accra International Airport, Accra, Ghana', 54, 24);

  // Report ref (top-right)
  doc.setFont('times', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...NAVY);
  doc.text(reportRef, W - 11, 6, { align: 'right' });

  // Navy rule under header
  doc.setFillColor(...NAVY);
  doc.rect(0, 29, W, 1.2, 'F');
}

function pageFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  doc.setFont('times', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MGREY);
  doc.text(`Page ${pageNum} of ${totalPages}`, W - 11, H - 5, { align: 'right' });
}

function sectionBanner(doc: jsPDF, text: string, y: number): number {
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(...NAVY);
  doc.rect(10, y, W - 20, 7, 'F');
  doc.setFont('times', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...WHITE);
  doc.text(text, 13, y + 5);
  return y + 7;
}

function ensureSpace(doc: jsPDF, y: number, needed: number, reportRef: string): number {
  const H = doc.internal.pageSize.getHeight();
  if (y + needed > H - 15) {
    doc.addPage();
    pageHeader(doc, reportRef);
    return 33;
  }
  return y;
}

// ─── Shared table style ───────────────────────────────────────────────────────
const tblStyles = {
  fontSize: 10,
  cellPadding: 2.5,
  lineColor: BORDER,
  lineWidth: 0.2,
  overflow: 'linebreak' as const,
  font: 'times' as const,
};
const headStyles = {
  fillColor: NAVY,
  textColor: WHITE,
  fontStyle: 'bold' as const,
  fontSize: 10,
  font: 'times' as const,
};
const altRow = { fillColor: LGREY };

// ─── Types ────────────────────────────────────────────────────────────────────

export interface WorkItem {
  area: string;
  planned: string;
  completed: string;
  labour: string;
  plant: string;
}

export interface ProgressItem {
  activity: string;
  unit: string;
  todayQty: string;
  cumQty: string;
  baseline: string;
  status: string; // G / A / R / ''
}

export interface WorkProgressItem {
  activity: string;
  progress: string;
  priority: string;
}

export interface PhotoEvidence {
  dataUrl: string;
  timestamp: string;
  caption: string;
}

export interface DSRData {
  reportNum: string;
  date: string;
  shift: string;
  weather: string;
  preparedBy: string;
  reviewedBy: string;
  workItems: WorkItem[];
  progressItems: ProgressItem[];
  qaqcInspections: string;
  testsResults: string;
  ncrs: string;
  hseNotes: string;
  permitsChecked: string;
  delays: string;
  constraints: string;
  instructions: string;
  priorityNextShift: string;
  workProgress: WorkProgressItem[];
  supervisor: string;
  siteManager: string;
  images: PhotoEvidence[];
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export async function generateDSR(data: DSRData) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();

  const paddedNum = data.reportNum.padStart(3, '0');
  const year = data.date ? data.date.split('-')[0] : new Date().getFullYear().toString();
  const reportRef = `DSR-${year}-${paddedNum}`;
  const [fy, fm, fd] = (data.date || new Date().toISOString().slice(0, 10)).split('-');
  const fileName = `MSCP_T3_Daily_Report_${fd}-${fm}-${fy}.pdf`;

  pageHeader(doc, reportRef);
  let y = 33;

  // ── Cover Row: date / shift / weather / prepared by / reviewed by ──────────
  autoTable(doc, {
    startY: y,
    margin: { left: 10, right: 10 },
    tableWidth: W - 20,
    styles: tblStyles,
    alternateRowStyles: altRow,
    body: [
      [
        { content: 'Report Date', styles: { fontStyle: 'bold', fillColor: NAVY, textColor: WHITE, cellWidth: 28 } },
        { content: formatDate(data.date), styles: { cellWidth: 28 } },
        { content: 'Shift', styles: { fontStyle: 'bold', fillColor: NAVY, textColor: WHITE, cellWidth: 16 } },
        { content: data.shift || 'Day', styles: { cellWidth: 20 } },
        { content: 'Weather', styles: { fontStyle: 'bold', fillColor: NAVY, textColor: WHITE, cellWidth: 20 } },
        { content: data.weather || '', styles: { cellWidth: 'auto' as const } },
      ],
      [
        { content: 'Prepared By', styles: { fontStyle: 'bold', fillColor: NAVY, textColor: WHITE } },
        { content: data.preparedBy || '', colSpan: 2 },
        { content: 'Reviewed By', styles: { fontStyle: 'bold', fillColor: NAVY, textColor: WHITE } },
        { content: data.reviewedBy || '', colSpan: 2 },
      ],
      [
        { content: 'Report No.', styles: { fontStyle: 'bold', fillColor: NAVY, textColor: WHITE } },
        { content: reportRef, styles: { fontStyle: 'bold' }, colSpan: 5 },
      ],
    ],
  });

  y = lastY(doc) + 4;

  // ── Section 1: Works & Resources ──────────────────────────────────────────
  y = ensureSpace(doc, y, 25, reportRef);
  y = sectionBanner(doc, '1.  WORKS AND RESOURCES', y) + 2;

  const workBody = data.workItems
    .filter(w => w.area || w.planned || w.completed)
    .map(w => [w.area || '', w.planned || '', w.completed || '', w.labour || '', w.plant || '']);

  if (workBody.length === 0) workBody.push(['—', 'No activities recorded', '', '', '']);

  autoTable(doc, {
    startY: y,
    margin: { left: 10, right: 10 },
    tableWidth: W - 20,
    head: [['Work Area / Level / Grid', 'Planned Activity', 'Work Completed Today / Qty', 'Labour (Trade / No.)', 'Plant / Equipment']],
    body: workBody,
    styles: tblStyles,
    headStyles,
    alternateRowStyles: altRow,
    columnStyles: {
      0: { cellWidth: 35 },
      1: { cellWidth: 38 },
      2: { cellWidth: 48 },
      3: { cellWidth: 32 },
      4: { cellWidth: 'auto' },
    },
  });

  y = lastY(doc) + 4;

  // ── Section 2: Progress Snapshot ──────────────────────────────────────────
  y = ensureSpace(doc, y, 25, reportRef);
  y = sectionBanner(doc, '2.  PROGRESS SNAPSHOT', y) + 2;

  const progressBody = data.progressItems.map(p => [
    p.activity || '',
    p.unit || '',
    p.todayQty || '—',
    p.cumQty || '—',
    p.baseline || '—',
    {
      content: p.status || '—',
      styles: {
        textColor: statusColor(p.status),
        fontStyle: 'bold' as const,
        halign: 'center' as const,
      },
    },
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: 10, right: 10 },
    tableWidth: W - 20,
    head: [['Key Activity / WBS', 'Unit', "Today's Qty", 'Cumulative Qty', 'Baseline / Target to Date', 'Status (G/A/R)']],
    body: progressBody,
    styles: tblStyles,
    headStyles,
    alternateRowStyles: altRow,
    columnStyles: {
      0: { cellWidth: 55 },
      1: { cellWidth: 20 },
      2: { cellWidth: 22 },
      3: { cellWidth: 22 },
      4: { cellWidth: 32 },
      5: { cellWidth: 'auto', halign: 'center' },
    },
  });

  y = lastY(doc) + 4;

  // ── Section 3: QA/QC, Inspections & HSE ──────────────────────────────────
  y = ensureSpace(doc, y, 25, reportRef);
  y = sectionBanner(doc, '3.  QA/QC, INSPECTIONS AND HSE', y) + 2;

  autoTable(doc, {
    startY: y,
    margin: { left: 10, right: 10 },
    tableWidth: W - 20,
    head: [['QA/QC: Inspections Requested', 'Tests & Results (Pass/Fail)', 'NCRs / Defects Raised or Closed', 'HSE: Toolbox Talks, Hazards, Near-Misses', 'Permits / High-Risk Work Controls']],
    body: [[
      data.qaqcInspections || 'N/A',
      data.testsResults   || 'N/A',
      data.ncrs           || 'N/A',
      data.hseNotes       || 'N/A',
      data.permitsChecked || 'N/A',
    ]],
    styles: { ...tblStyles, minCellHeight: 14 },
    headStyles,
    alternateRowStyles: altRow,
  });

  y = lastY(doc) + 4;

  // ── Section 4: Constraints, Instructions & Next Shift ────────────────────
  y = ensureSpace(doc, y, 25, reportRef);
  y = sectionBanner(doc, '4.  CONSTRAINTS, INSTRUCTIONS AND NEXT SHIFT', y) + 2;

  autoTable(doc, {
    startY: y,
    margin: { left: 10, right: 10 },
    tableWidth: W - 20,
    head: [['Delays / Lost Time & Cause', 'Design / RFI / Material / Access Constraints', 'Instructions / Decisions Required (Owner + Due Date)', 'Priority Works – Next Shift']],
    body: [[
      data.delays          || 'N/A',
      data.constraints     || 'N/A',
      data.instructions    || 'N/A',
      data.priorityNextShift || 'N/A',
    ]],
    styles: { ...tblStyles, minCellHeight: 14 },
    headStyles,
    alternateRowStyles: altRow,
  });

  y = lastY(doc) + 4;

  // ── Section 5: Work Progress ───────────────────────────────────────────────
  y = ensureSpace(doc, y, 25, reportRef);
  y = sectionBanner(doc, '5.  WORK PROGRESS', y) + 2;

  const wpBody = data.workProgress
    .filter(w => w.activity || w.progress)
    .map(w => [w.activity || '', w.progress || '', w.priority || '']);

  if (wpBody.length === 0) wpBody.push(['—', 'No activities recorded', '']);

  autoTable(doc, {
    startY: y,
    margin: { left: 10, right: 10 },
    tableWidth: W - 20,
    head: [['Activity', 'Progress / Status', 'Priority – Next Shift']],
    body: wpBody,
    styles: { ...tblStyles, minCellHeight: 10 },
    headStyles,
    alternateRowStyles: altRow,
    columnStyles: {
      0: { cellWidth: 65 },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 55 },
    },
  });

  y = lastY(doc) + 4;

  // ── Section 6: Sign-Off (plain text, matching template) ───────────────────
  y = ensureSpace(doc, y, 35, reportRef);
  y = sectionBanner(doc, '6.  SIGN-OFF', y) + 5;

  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(...BLACK);
  doc.text(`Supervisor:  ${data.supervisor || '_________________________________'}`, 12, y);
  y += 6;
  doc.text(`Date:  ${formatDate(data.date)}`, 12, y);
  y += 10;
  doc.text(`Site Manager / Engineer:  ${data.reviewedBy || data.siteManager || '_________________________________'}`, 12, y);
  y += 6;
  doc.text(`Date:  ${formatDate(data.date)}`, 12, y);
  y += 10;

  // ── Section 7: Photo Evidence ─────────────────────────────────────────────
  if (data.images.length > 0) {
    y = ensureSpace(doc, y, 30, reportRef);
    y = sectionBanner(doc, '7.  PHOTO EVIDENCE / ATTACHMENTS', y) + 4;

    const H_PAGE = doc.internal.pageSize.getHeight();
    const imgW = (W - 20 - 6) / 2;
    const imgH = imgW * 0.65;
    const tsBarH = 6;
    const capH = 10;
    const rowH = imgH + tsBarH + capH;

    let rowStartY = y;

    for (let i = 0; i < data.images.length; i++) {
      const col = i % 2;

      if (col === 0 && i > 0) {
        rowStartY = rowStartY + rowH + 4;
        if (rowStartY + rowH > H_PAGE - 15) {
          doc.addPage();
          pageHeader(doc, reportRef);
          rowStartY = 33;
          rowStartY = sectionBanner(doc, '7.  PHOTO EVIDENCE (continued)', rowStartY) + 4;
        }
      }

      const imgX = 10 + col * (imgW + 6);
      const imgY = rowStartY;

      doc.setDrawColor(...NAVY);
      doc.setLineWidth(0.3);
      doc.rect(imgX, imgY, imgW, imgH);

      const imgDataUrl = data.images[i].dataUrl;
      const imgType = imgDataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
      try {
        doc.addImage(imgDataUrl, imgType, imgX, imgY, imgW, imgH, undefined, 'FAST');
      } catch {
        doc.setFillColor(220, 220, 220);
        doc.rect(imgX, imgY, imgW, imgH, 'F');
        doc.setFont('times', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(...MGREY);
        doc.text('Image unavailable', imgX + imgW / 2, imgY + imgH / 2, { align: 'center' });
      }

      doc.setFillColor(...NAVY);
      doc.rect(imgX, imgY + imgH, imgW, tsBarH, 'F');
      doc.setFont('times', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(...WHITE);
      doc.text(`Photo ${i + 1}  |  ${formatDate(data.date)}`, imgX + 2, imgY + imgH + 4.3);

      if (data.images[i].caption) {
        doc.setFont('times', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...BLACK);
        doc.text(data.images[i].caption, imgX + 1, imgY + imgH + tsBarH + 4, { maxWidth: imgW - 2 });
      }
    }
  }

  // ── Page numbers ───────────────────────────────────────────────────────────
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    pageFooter(doc, p, totalPages);
  }

  doc.save(fileName);
}

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AVANGARDE_LOGO } from './logo';

// ─── Colour palette ───────────────────────────────────────────────────────────
const NAVY   = [0,   51, 102] as [number, number, number];
const WHITE  = [255, 255, 255] as [number, number, number];
const LGREY  = [240, 245, 251] as [number, number, number];
const BLACK  = [30,   30,  30] as [number, number, number];
const MGREY  = [120, 120, 120] as [number, number, number];
const DGREY  = [60,   60,  60] as [number, number, number];
const GREEN  = [0,  128,   0] as [number, number, number];
const AMBER  = [170,  90,   0] as [number, number, number];
const RED2   = [180,  30,  30] as [number, number, number];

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
  doc.rect(0, 0, W, 24, 'F');

  // Logo
  try {
    doc.addImage(AVANGARDE_LOGO, 'PNG', 10, 2, 38, 18, undefined, 'FAST');
  } catch {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(210, 90, 0);
    doc.text('Avangarde Design Services', 10, 13);
  }

  // Divider
  doc.setDrawColor(...MGREY);
  doc.setLineWidth(0.3);
  doc.line(52, 3, 52, 21);

  // Title block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text('MSCP - T3  |  DAILY SITE REPORT', 55, 10);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('MULTI STOREY CAR PARK AND HOTELS', 55, 15.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...MGREY);
  doc.text('PROJECT SITE: TERMINAL 3, Accra International Airport, Accra, Ghana', 55, 20.5);

  // Report ref
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...NAVY);
  doc.text(reportRef, W - 11, 6, { align: 'right' });

  // Navy rule
  doc.setFillColor(...NAVY);
  doc.rect(0, 24, W, 1.2, 'F');
}

function pageFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6);
  doc.setTextColor(...MGREY);
  doc.text(
    'This sheet is a daily progress record for the MSCP – T3 project. Ref: ADS-DSR  |  Avangarde Design Services',
    W / 2, H - 5, { align: 'center' }
  );
  doc.setFont('helvetica', 'normal');
  doc.text(`Page ${pageNum} of ${totalPages}`, W - 11, H - 5, { align: 'right' });
}

function sectionBanner(doc: jsPDF, text: string, y: number): number {
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(...NAVY);
  doc.rect(10, y, W - 20, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...WHITE);
  doc.text(text, 13, y + 5);
  return y + 7;
}

// Adds a new page (with header) if fewer than `needed` mm remain before the footer.
function ensureSpace(doc: jsPDF, y: number, needed: number, reportRef: string): number {
  const H = doc.internal.pageSize.getHeight();
  if (y + needed > H - 15) {
    doc.addPage();
    pageHeader(doc, reportRef);
    return 28;
  }
  return y;
}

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
  // Section 1 – Works
  workItems: WorkItem[];
  // Section 2 – Progress Snapshot
  progressItems: ProgressItem[];
  // Section 3 – QA/QC & HSE
  qaqcInspections: string;
  testsResults: string;
  ncrs: string;
  hseNotes: string;
  permitsChecked: string;
  // Section 4 – Constraints
  delays: string;
  constraints: string;
  instructions: string;
  priorityNextShift: string;
  // Section 5 – Work Progress
  workProgress: WorkProgressItem[];
  // Sign-off
  supervisor: string;
  siteManager: string;
  // Photos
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
  let y = 28;

  // ── Cover Row: date / shift / weather / prepared by / reviewed by ──────────
  autoTable(doc, {
    startY: y,
    margin: { left: 10, right: 10 },
    tableWidth: W - 20,
    styles: { fontSize: 8, cellPadding: 2, lineColor: [180, 180, 180], lineWidth: 0.2 },
    alternateRowStyles: { fillColor: LGREY },
    body: [
      [
        { content: 'Report Date', styles: { fontStyle: 'bold', fillColor: NAVY, textColor: WHITE, cellWidth: 25 } },
        { content: formatDate(data.date), styles: { cellWidth: 28 } },
        { content: 'Shift', styles: { fontStyle: 'bold', fillColor: NAVY, textColor: WHITE, cellWidth: 14 } },
        { content: data.shift || 'Day', styles: { cellWidth: 20 } },
        { content: 'Weather', styles: { fontStyle: 'bold', fillColor: NAVY, textColor: WHITE, cellWidth: 18 } },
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
    styles: { fontSize: 7.5, cellPadding: 2, lineColor: [180, 180, 180], lineWidth: 0.2, overflow: 'linebreak' },
    headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 7 },
    alternateRowStyles: { fillColor: LGREY },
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
    styles: { fontSize: 7.5, cellPadding: 2, lineColor: [180, 180, 180], lineWidth: 0.2, overflow: 'linebreak' },
    headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 7 },
    alternateRowStyles: { fillColor: LGREY },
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
    styles: { fontSize: 7.5, cellPadding: 2, lineColor: [180, 180, 180], lineWidth: 0.2, overflow: 'linebreak', minCellHeight: 12 },
    headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 7 },
    alternateRowStyles: { fillColor: LGREY },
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
    styles: { fontSize: 7.5, cellPadding: 2, lineColor: [180, 180, 180], lineWidth: 0.2, overflow: 'linebreak', minCellHeight: 12 },
    headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 7 },
    alternateRowStyles: { fillColor: LGREY },
  });

  y = lastY(doc) + 4;

  // ── Section 5: Work Progress (activity-level detail) ──────────────────────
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
    styles: { fontSize: 7.5, cellPadding: 2, lineColor: [180, 180, 180], lineWidth: 0.2, overflow: 'linebreak', minCellHeight: 10 },
    headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 7 },
    alternateRowStyles: { fillColor: LGREY },
    columnStyles: {
      0: { cellWidth: 65 },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 55 },
    },
  });

  y = lastY(doc) + 4;

  // ── Sign-off ───────────────────────────────────────────────────────────────
  y = ensureSpace(doc, y, 25, reportRef);
  y = sectionBanner(doc, '6.  SIGN-OFF', y) + 2;

  autoTable(doc, {
    startY: y,
    margin: { left: 10, right: 10 },
    tableWidth: W - 20,
    head: [['', 'Site Supervisor', 'Site Manager / Engineer']],
    body: [
      [
        { content: 'Name', styles: { fontStyle: 'bold', fillColor: NAVY, textColor: WHITE, cellWidth: 30 } },
        data.supervisor || '',
        data.reviewedBy || data.siteManager || '',
      ],
      [
        { content: 'Date', styles: { fontStyle: 'bold', fillColor: NAVY, textColor: WHITE } },
        formatDate(data.date),
        formatDate(data.date),
      ],
    ],
    styles: { fontSize: 8, cellPadding: 3, lineColor: [180, 180, 180], lineWidth: 0.2 },
    headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 7, halign: 'center' },
    alternateRowStyles: { fillColor: LGREY },
  });

  y = lastY(doc) + 4;

  // ── Photo Evidence ─────────────────────────────────────────────────────────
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
          rowStartY = 28;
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
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(...MGREY);
        doc.text('Image unavailable', imgX + imgW / 2, imgY + imgH / 2, { align: 'center' });
      }

      doc.setFillColor(...NAVY);
      doc.rect(imgX, imgY + imgH, imgW, tsBarH, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...WHITE);
      doc.text(`Photo ${i + 1}  |  ${formatDate(data.date)}`, imgX + 2, imgY + imgH + 4.3);

      if (data.images[i].caption) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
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

'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { generateDSR, type DSRData, type WorkItem, type ProgressItem, type WorkProgressItem, type PhotoEvidence } from '../lib/generateDSR';

// ─── Defaults ────────────────────────────────────────────────────────────────

const DEFAULT_PROGRESS_ITEMS: ProgressItem[] = [
  { activity: 'Excavation',                  unit: 'm³',       todayQty: '', cumQty: '', baseline: '', status: '' },
  { activity: 'Structure / Concrete',        unit: 'm³ / %',   todayQty: '', cumQty: '', baseline: '', status: '' },
  { activity: 'Rebar / Formwork',            unit: 't / m² / %',todayQty: '', cumQty: '', baseline: '', status: '' },
  { activity: 'MEP / Fire / Electrical',     unit: '% / units',todayQty: '', cumQty: '', baseline: '', status: '' },
  { activity: 'Architectural / Finishes',    unit: '% / m²',   todayQty: '', cumQty: '', baseline: '', status: '' },
  { activity: 'External Works / Services',   unit: '% / m',    todayQty: '', cumQty: '', baseline: '', status: '' },
];

const emptyWork    = (): WorkItem         => ({ area:'', planned:'', completed:'', labour:'', plant:'' });
const emptyWP      = (): WorkProgressItem => ({ activity:'', progress:'', priority:'' });

// ─── Status badge ─────────────────────────────────────────────────────────────
function StatusToggle({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const opts = [
    { v: 'G', label: 'G', cls: 'bg-green-600 text-white' },
    { v: 'A', label: 'A', cls: 'bg-amber-500 text-white' },
    { v: 'R', label: 'R', cls: 'bg-red-600 text-white' },
    { v: '',  label: '—', cls: 'bg-gray-200 text-gray-500' },
  ];
  return (
    <div className="flex gap-1">
      {opts.map(o => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={`w-7 h-7 rounded text-xs font-bold border transition-all ${
            value === o.v ? o.cls + ' ring-2 ring-offset-1 ring-blue-400' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ─── Field helpers ────────────────────────────────────────────────────────────
function Label({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-semibold text-slate-600 mb-1">{children}</label>;
}
function Input({ ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full border border-slate-300 rounded px-2 py-1.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${props.className ?? ''}`}
    />
  );
}
function Textarea({ ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      rows={2}
      {...props}
      className={`w-full border border-slate-300 rounded px-2 py-1.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none ${props.className ?? ''}`}
    />
  );
}
function SectionHead({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-[#003366] text-white font-bold text-sm px-4 py-2 rounded-t-md mt-6">
      {children}
    </div>
  );
}
function Card({ children }: { children: React.ReactNode }) {
  return <div className="border border-slate-200 rounded-b-md p-4 bg-white shadow-sm">{children}</div>;
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function DSRPage() {
  const [reportNum,   setReportNum]   = useState('');
  const [date,        setDate]        = useState('');
  const [shift,       setShift]       = useState('Day');

  // Set today's date after mount (avoids Next.js prerender warning)
  useEffect(() => {
    setDate(new Date().toISOString().slice(0, 10));
  }, []);
  const [weather,     setWeather]     = useState('');
  const [preparedBy,  setPreparedBy]  = useState('');
  const [reviewedBy,  setReviewedBy]  = useState('Ing. Franklin Twumasi');

  // Section 1
  const [workItems, setWorkItems] = useState<WorkItem[]>([emptyWork(), emptyWork(), emptyWork()]);

  // Section 2
  const [progressItems, setProgressItems] = useState<ProgressItem[]>(DEFAULT_PROGRESS_ITEMS);

  // Section 3
  const [qaqcInspections, setQaqcInspections] = useState('');
  const [testsResults,    setTestsResults]    = useState('');
  const [ncrs,            setNcrs]            = useState('');
  const [hseNotes,        setHseNotes]        = useState('');
  const [permitsChecked,  setPermitsChecked]  = useState('');

  // Section 4
  const [delays,           setDelays]           = useState('');
  const [constraints,      setConstraints]      = useState('');
  const [instructions,     setInstructions]     = useState('');
  const [priorityNextShift,setPriorityNextShift]= useState('');

  // Section 5
  const [workProgress, setWorkProgress] = useState<WorkProgressItem[]>([emptyWP(), emptyWP()]);

  // Sign-off
  const [supervisor,  setSupervisor]  = useState('');
  const [siteManager, setSiteManager] = useState('');

  // Photos
  const [images, setImages] = useState<PhotoEvidence[]>([]);
  const photoRef  = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const [generating, setGenerating] = useState(false);
  const [error,      setError]      = useState('');

  // ─── Work items ─────────────────────────────────────────────────────────────
  const updateWork = useCallback((i: number, field: keyof WorkItem, val: string) =>
    setWorkItems(prev => prev.map((w, idx) => idx === i ? { ...w, [field]: val } : w)), []);

  // ─── Progress items ──────────────────────────────────────────────────────────
  const updateProgress = useCallback((i: number, field: keyof ProgressItem, val: string) =>
    setProgressItems(prev => prev.map((p, idx) => idx === i ? { ...p, [field]: val } : p)), []);

  // ─── Work progress ───────────────────────────────────────────────────────────
  const updateWP = useCallback((i: number, field: keyof WorkProgressItem, val: string) =>
    setWorkProgress(prev => prev.map((w, idx) => idx === i ? { ...w, [field]: val } : w)), []);

  // ─── Photo upload ────────────────────────────────────────────────────────────
  const handlePhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = ev => {
        const dataUrl = ev.target?.result as string;
        const ts = new Date(file.lastModified).toLocaleString('en-GB', {
          day: '2-digit', month: 'short', year: 'numeric',
          hour: '2-digit', minute: '2-digit', hour12: false,
        });
        setImages(prev => [...prev, { dataUrl, timestamp: ts, caption: file.name.replace(/\.[^.]+$/, '') }]);
      };
      reader.readAsDataURL(file);
    });
    if (photoRef.current) photoRef.current.value = '';
  };

  const removePhoto = (i: number) => setImages(prev => prev.filter((_, idx) => idx !== i));
  const updateCaption = (i: number, v: string) =>
    setImages(prev => prev.map((img, idx) => idx === i ? { ...img, caption: v } : img));

  // ─── Shared payload ──────────────────────────────────────────────────────────
  const buildPayload = (): DSRData => ({
    reportNum, date, shift, weather, preparedBy, reviewedBy,
    workItems, progressItems,
    qaqcInspections, testsResults, ncrs, hseNotes, permitsChecked,
    delays, constraints, instructions, priorityNextShift,
    workProgress, supervisor, siteManager,
    images,
  });

  // ─── Save draft ──────────────────────────────────────────────────────────────
  const handleSaveDraft = () => {
    const [y, m, d] = (date || new Date().toISOString().slice(0, 10)).split('-');
    const blob = new Blob([JSON.stringify(buildPayload(), null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `MSCP_T3_Daily_Report_${d}-${m}-${y}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ─── Load draft ──────────────────────────────────────────────────────────────
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const d: DSRData = JSON.parse(ev.target?.result as string);
        setReportNum(d.reportNum);
        setDate(d.date);
        setShift(d.shift);
        setWeather(d.weather);
        setPreparedBy(d.preparedBy);
        setReviewedBy(d.reviewedBy);
        setWorkItems(d.workItems);
        setProgressItems(d.progressItems);
        setQaqcInspections(d.qaqcInspections);
        setTestsResults(d.testsResults);
        setNcrs(d.ncrs);
        setHseNotes(d.hseNotes);
        setPermitsChecked(d.permitsChecked);
        setDelays(d.delays);
        setConstraints(d.constraints);
        setInstructions(d.instructions);
        setPriorityNextShift(d.priorityNextShift);
        setWorkProgress(d.workProgress);
        setSupervisor(d.supervisor);
        setSiteManager(d.siteManager);
        setImages(d.images ?? []);
        setError('');
      } catch {
        setError('Could not load draft — file may be corrupted or wrong format.');
      }
    };
    reader.readAsText(file);
    if (importRef.current) importRef.current.value = '';
  };

  // ─── Generate ────────────────────────────────────────────────────────────────
  const handleGenerate = async () => {
    if (!reportNum) { setError('Please enter a Report Number.'); return; }
    if (!date)      { setError('Please enter the report date.');  return; }
    setError('');
    setGenerating(true);
    try {
      await generateDSR(buildPayload());
    } catch (err) {
      console.error(err);
      setError('PDF generation failed. Check the console for details.');
    } finally {
      setGenerating(false);
    }
  };

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <main className="min-h-screen bg-slate-50 pb-16">
      {/* Top bar */}
      <div className="bg-[#003366] text-white px-6 py-4 shadow-md">
        <p className="text-xs text-blue-200 font-medium tracking-widest uppercase">Avangarde Design Services</p>
        <h1 className="text-xl font-bold mt-0.5">MSCP – T3 · Daily Site Report</h1>
        <p className="text-xs text-blue-300 mt-0.5">Multi Storey Car Park and Hotels · Terminal 3, KIA</p>
      </div>

      <div className="max-w-4xl mx-auto px-4 pt-6 space-y-2">

        {/* ── Header fields ──────────────────────────────────────────────────── */}
        <SectionHead>REPORT HEADER</SectionHead>
        <Card>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div>
              <Label>Report Number *</Label>
              <Input
                type="number" min={1} placeholder="e.g. 46"
                value={reportNum}
                onChange={e => setReportNum(e.target.value)}
              />
              <p className="text-xs text-slate-400 mt-0.5">Generates ref: DSR-{date.split('-')[0] || 'YYYY'}-{reportNum.padStart(3,'0') || '___'}</p>
            </div>
            <div>
              <Label>Report Date *</Label>
              <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <div>
              <Label>Shift</Label>
              <select
                value={shift}
                onChange={e => setShift(e.target.value)}
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option>Day</option>
                <option>Night</option>
              </select>
            </div>
            <div className="col-span-2 md:col-span-3">
              <Label>Weather</Label>
              <Input placeholder="e.g. Sunny and clear" value={weather} onChange={e => setWeather(e.target.value)} />
            </div>
            <div className="col-span-2">
              <Label>Prepared By</Label>
              <Input placeholder="Full name" value={preparedBy} onChange={e => setPreparedBy(e.target.value)} />
            </div>
            <div>
              <Label>Reviewed By</Label>
              <Input value={reviewedBy} onChange={e => setReviewedBy(e.target.value)} />
            </div>
          </div>
        </Card>

        {/* ── Section 1: Works & Resources ───────────────────────────────────── */}
        <SectionHead>1.  WORKS AND RESOURCES</SectionHead>
        <Card>
          <div className="space-y-3">
            {workItems.map((w, i) => (
              <div key={i} className="border border-slate-200 rounded p-3 bg-slate-50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-500">ACTIVITY {i + 1}</span>
                  {workItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setWorkItems(prev => prev.filter((_, idx) => idx !== i))}
                      className="text-xs text-red-400 hover:text-red-600"
                    >✕ Remove</button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div>
                    <Label>Work Area / Level / Grid</Label>
                    <Input placeholder="e.g. B2 Excavation / Grid A1-C4" value={w.area} onChange={e => updateWork(i,'area',e.target.value)} />
                  </div>
                  <div>
                    <Label>Planned Activity</Label>
                    <Input placeholder="What was planned" value={w.planned} onChange={e => updateWork(i,'planned',e.target.value)} />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Work Completed Today / Measurable Quantity</Label>
                    <Textarea placeholder="Describe what was done and any quantities" value={w.completed} onChange={e => updateWork(i,'completed',e.target.value)} />
                  </div>
                  <div>
                    <Label>Labour (by trade / number)</Label>
                    <Input placeholder="e.g. 5 carpenters, 8 labourers" value={w.labour} onChange={e => updateWork(i,'labour',e.target.value)} />
                  </div>
                  <div>
                    <Label>Plant / Equipment</Label>
                    <Input placeholder="e.g. 1× excavator, 2× dumpers" value={w.plant} onChange={e => updateWork(i,'plant',e.target.value)} />
                  </div>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setWorkItems(prev => [...prev, emptyWork()])}
              className="w-full border-2 border-dashed border-blue-300 text-blue-500 hover:bg-blue-50 rounded py-2 text-sm font-medium transition"
            >
              + Add Activity
            </button>
          </div>
        </Card>

        {/* ── Section 2: Progress Snapshot ───────────────────────────────────── */}
        <SectionHead>2.  PROGRESS SNAPSHOT</SectionHead>
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#003366] text-white text-xs">
                  <th className="p-2 text-left">Key Activity / WBS</th>
                  <th className="p-2 text-left">Unit</th>
                  <th className="p-2 text-left">Today's Qty</th>
                  <th className="p-2 text-left">Cumulative Qty</th>
                  <th className="p-2 text-left">Baseline / Target</th>
                  <th className="p-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {progressItems.map((p, i) => (
                  <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                    <td className="p-1.5">
                      <Input value={p.activity} onChange={e => updateProgress(i,'activity',e.target.value)} className="border-0 bg-transparent p-0 text-sm" />
                    </td>
                    <td className="p-1.5">
                      <Input value={p.unit} onChange={e => updateProgress(i,'unit',e.target.value)} className="border-0 bg-transparent p-0 text-sm w-24" />
                    </td>
                    <td className="p-1.5">
                      <Input value={p.todayQty} onChange={e => updateProgress(i,'todayQty',e.target.value)} placeholder="—" className="w-20" />
                    </td>
                    <td className="p-1.5">
                      <Input value={p.cumQty} onChange={e => updateProgress(i,'cumQty',e.target.value)} placeholder="—" className="w-20" />
                    </td>
                    <td className="p-1.5">
                      <Input value={p.baseline} onChange={e => updateProgress(i,'baseline',e.target.value)} placeholder="—" className="w-24" />
                    </td>
                    <td className="p-1.5 text-center">
                      <StatusToggle value={p.status} onChange={v => updateProgress(i,'status',v)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={() => setProgressItems(prev => [...prev, { activity:'', unit:'', todayQty:'', cumQty:'', baseline:'', status:'' }])}
            className="mt-2 border-2 border-dashed border-blue-300 text-blue-500 hover:bg-blue-50 rounded py-1.5 text-sm font-medium w-full transition"
          >+ Add Row</button>
          <p className="text-xs text-slate-400 mt-1">Status: <span className="text-green-600 font-bold">G</span> = On Track · <span className="text-amber-500 font-bold">A</span> = At Risk · <span className="text-red-500 font-bold">R</span> = Behind</p>
        </Card>

        {/* ── Section 3: QA/QC & HSE ─────────────────────────────────────────── */}
        <SectionHead>3.  QA/QC, INSPECTIONS AND HSE</SectionHead>
        <Card>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>QA/QC: Inspections Requested</Label>
              <Textarea placeholder="N/A" value={qaqcInspections} onChange={e => setQaqcInspections(e.target.value)} />
            </div>
            <div>
              <Label>Tests Taken and Results (Pass / Fail)</Label>
              <Textarea placeholder="N/A" value={testsResults} onChange={e => setTestsResults(e.target.value)} />
            </div>
            <div>
              <Label>NCRs / Defects Raised or Closed; Corrective Action</Label>
              <Textarea placeholder="N/A" value={ncrs} onChange={e => setNcrs(e.target.value)} />
            </div>
            <div>
              <Label>HSE: Toolbox Talks, Inspections, Hazards, Near Misses / Incidents</Label>
              <Textarea placeholder="N/A" value={hseNotes} onChange={e => setHseNotes(e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <Label>Permits / High-Risk Work Controls Checked</Label>
              <Textarea placeholder="N/A" value={permitsChecked} onChange={e => setPermitsChecked(e.target.value)} />
            </div>
          </div>
        </Card>

        {/* ── Section 4: Constraints ──────────────────────────────────────────── */}
        <SectionHead>4.  CONSTRAINTS, INSTRUCTIONS AND NEXT SHIFT</SectionHead>
        <Card>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>Delays / Lost Time and Cause</Label>
              <Textarea placeholder="N/A" value={delays} onChange={e => setDelays(e.target.value)} />
            </div>
            <div>
              <Label>Design / RFI / Material / Access Constraints</Label>
              <Textarea placeholder="N/A" value={constraints} onChange={e => setConstraints(e.target.value)} />
            </div>
            <div>
              <Label>Instructions / Decisions Required (Owner + Due Date)</Label>
              <Textarea placeholder="N/A" value={instructions} onChange={e => setInstructions(e.target.value)} />
            </div>
            <div>
              <Label>Priority Works — Next Shift</Label>
              <Textarea placeholder="N/A" value={priorityNextShift} onChange={e => setPriorityNextShift(e.target.value)} />
            </div>
          </div>
        </Card>

        {/* ── Section 5: Work Progress ────────────────────────────────────────── */}
        <SectionHead>5.  WORK PROGRESS (Activity-Level Detail)</SectionHead>
        <Card>
          <div className="space-y-3">
            {workProgress.map((w, i) => (
              <div key={i} className="border border-slate-200 rounded p-3 bg-slate-50">
                <div className="flex justify-between mb-2">
                  <span className="text-xs font-bold text-slate-500">ENTRY {i + 1}</span>
                  {workProgress.length > 1 && (
                    <button type="button" onClick={() => setWorkProgress(prev => prev.filter((_, idx) => idx !== i))} className="text-xs text-red-400 hover:text-red-600">✕ Remove</button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <div>
                    <Label>Activity</Label>
                    <Input placeholder="Activity name" value={w.activity} onChange={e => updateWP(i,'activity',e.target.value)} />
                  </div>
                  <div>
                    <Label>Progress / Status</Label>
                    <Input placeholder="e.g. ongoing / 70% complete" value={w.progress} onChange={e => updateWP(i,'progress',e.target.value)} />
                  </div>
                  <div>
                    <Label>Priority — Next Shift</Label>
                    <Input placeholder="N/A" value={w.priority} onChange={e => updateWP(i,'priority',e.target.value)} />
                  </div>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setWorkProgress(prev => [...prev, emptyWP()])}
              className="w-full border-2 border-dashed border-blue-300 text-blue-500 hover:bg-blue-50 rounded py-2 text-sm font-medium transition"
            >
              + Add Entry
            </button>
          </div>
        </Card>

        {/* ── Sign-off ────────────────────────────────────────────────────────── */}
        <SectionHead>6.  SIGN-OFF</SectionHead>
        <Card>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>Site Supervisor</Label>
              <Input placeholder="Supervisor name" value={supervisor} onChange={e => setSupervisor(e.target.value)} />
            </div>
            <div>
              <Label>Site Manager / Engineer (Reviewer)</Label>
              <Input value={siteManager || reviewedBy} onChange={e => { setSiteManager(e.target.value); setReviewedBy(e.target.value); }} />
            </div>
          </div>
        </Card>

        {/* ── Photo Evidence ──────────────────────────────────────────────────── */}
        <SectionHead>7.  PHOTO EVIDENCE / ATTACHMENTS</SectionHead>
        <Card>
          <div
            className="border-2 border-dashed border-blue-300 rounded-lg p-6 text-center cursor-pointer hover:bg-blue-50 transition"
            onClick={() => photoRef.current?.click()}
          >
            <p className="text-blue-500 font-semibold">Click to upload photos</p>
            <p className="text-xs text-slate-400 mt-1">JPG, PNG · Multiple files supported · Timestamp auto-detected from file date</p>
          </div>
          <input ref={photoRef} type="file" accept="image/*" multiple className="hidden" onChange={handlePhotos} />

          {images.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-4">
              {images.map((img, i) => (
                <div key={i} className="border border-slate-200 rounded overflow-hidden shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.dataUrl} alt={img.caption} className="w-full h-28 object-cover" />
                  <div className="bg-[#003366] text-white text-xs px-2 py-1 font-mono truncate">
                    {img.timestamp}
                  </div>
                  <div className="p-2 space-y-1">
                    <input
                      value={img.caption}
                      onChange={e => updateCaption(i, e.target.value)}
                      className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-blue-400"
                      placeholder="Caption / description"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      className="text-xs text-red-400 hover:text-red-600 w-full text-left"
                    >✕ Remove</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* ── Error + Generate ────────────────────────────────────────────────── */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <div className="flex gap-3 mt-4">
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="flex-1 border-2 border-[#003366] text-[#003366] hover:bg-blue-50 font-semibold text-sm py-2.5 rounded-lg transition"
          >
            📂 Load Draft
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="flex-1 border-2 border-[#003366] text-[#003366] hover:bg-blue-50 font-semibold text-sm py-2.5 rounded-lg transition"
          >
            💾 Save Draft
          </button>
        </div>
        <input ref={importRef} type="file" accept=".json" className="hidden" onChange={handleImport} />

        <button
          type="button"
          disabled={generating}
          onClick={handleGenerate}
          className="w-full bg-[#003366] hover:bg-[#004080] disabled:bg-slate-400 text-white font-bold text-base py-3 rounded-lg shadow-md transition mt-3"
        >
          {generating ? 'Generating PDF…' : '📄 Generate Daily Site Report PDF'}
        </button>

        <p className="text-center text-xs text-slate-400 pb-4">
          PDF downloads automatically · File name: MSCP_T3_Daily_Report_{date ? `${date.split('-')[2]}-${date.split('-')[1]}-${date.split('-')[0]}` : 'DD-MM-YYYY'}.pdf
        </p>
      </div>
    </main>
  );
}

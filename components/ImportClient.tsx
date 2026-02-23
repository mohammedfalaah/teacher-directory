'use client';
import { useState, useRef } from 'react';

interface ImportResult {
  row: number;
  name: string;
  status: 'success' | 'error';
  message?: string;
}

export default function ImportClient() {
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [results, setResults] = useState<ImportResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<{ success: number; errors: number } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file?.name.endsWith('.csv')) setCsvFile(file);
  };

  const handleImport = async () => {
    if (!csvFile) return;
    setLoading(true);
    setResults([]);
    setSummary(null);

    const fd = new FormData();
    fd.append('csv', csvFile);

    const res = await fetch('/api/import', { method: 'POST', body: fd });
    const data = await res.json();

    setResults(data.results || []);
    setSummary({ success: data.success || 0, errors: data.errors || 0 });
    setLoading(false);
  };

  return (
    <>
      <div
        className={`drop-zone ${dragOver ? 'drag-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          style={{ display: 'none' }}
          onChange={e => setCsvFile(e.target.files?.[0] || null)}
        />
        <div className="drop-zone-icon">📄</div>
        <div className="drop-zone-text">
          {csvFile ? (
            <><strong style={{ color: 'var(--green)' }}>✓ {csvFile.name}</strong><br />Click to change</>
          ) : (
            <><strong>Click to upload</strong> or drag and drop<br />CSV files only</>
          )}
        </div>
      </div>

      {csvFile && (
        <div style={{ marginTop: 20, display: 'flex', gap: 12 }}>
          <button className="btn btn-primary" onClick={handleImport} disabled={loading}>
            {loading ? '⏳ Importing...' : '⬆️ Run Import'}
          </button>
          <button className="btn btn-outline" onClick={() => { setCsvFile(null); setResults([]); setSummary(null); }}>
            Clear
          </button>
        </div>
      )}

      {summary && (
        <div style={{ marginTop: 20 }} className={`alert ${summary.errors === 0 ? 'alert-success' : 'alert-error'}`}>
          Import complete: <strong>{summary.success} successful</strong>, {summary.errors} errors
        </div>
      )}

      {results.length > 0 && (
        <div className="import-results">
          {results.map((r, i) => (
            <div key={i} className={`import-row ${r.status}`}>
              <span>Row {r.row}: {r.name}</span>
              <span>{r.status === 'success' ? '✓ Imported' : `✗ ${r.message}`}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

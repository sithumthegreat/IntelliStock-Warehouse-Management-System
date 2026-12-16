import { useCallback, useEffect, useRef, useState } from 'react'
import Badge from '../components/Badge'
import Card from '../components/Card'
import StatCard from '../components/StatCard'
import Table from '../components/Table'
import { useForecast } from '../context/ForecastContext'
import { TEMPLATE_CSV, exampleRows } from '../data/importData'
import { getSalesSummary, importSales, listImports, listProducts } from '../services/forecastApi'
import { parseSalesCsv } from '../utils/salesCsv'

const templateHref = 'data:text/csv;charset=utf-8,' + encodeURIComponent(TEMPLATE_CSV)
const money = (n) => `Rs. ${Number(n).toLocaleString()}`
const dateText = (value) =>
  new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
const statusLabel = (s) => s.charAt(0) + s.slice(1).toLowerCase().replaceAll('_', ' ')
const statusTone = { COMPLETED: 'green', COMPLETED_WITH_ERRORS: 'amber', FAILED: 'red' }

const formatSize = (bytes) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`

// One badge that sums up the state of the chosen file
const fileStatus = (f) => {
  if (f.reading) return { tone: 'blue', text: 'Reading…' }
  if (f.rows.length === 0) return { tone: 'red', text: 'Cannot import' }
  if (f.errors.length > 0) return { tone: 'amber', text: 'Ready, with errors' }
  return { tone: 'green', text: 'Ready to import' }
}

const primaryBtn =
  'cursor-pointer rounded-lg bg-[#1677ff] px-4 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40'
const altBtn =
  'cursor-pointer rounded-lg border border-[#e5eaf2] bg-white px-4 py-2.5 text-xs font-bold hover:bg-[#f3f6fb] disabled:cursor-not-allowed disabled:opacity-40'

export default function ImportCenter() {
  const { run: runForecast } = useForecast()
  const [products, setProducts] = useState([])
  const [summary, setSummary] = useState(null)
  const [history, setHistory] = useState([])
  const [loadError, setLoadError] = useState('')
  const [file, setFile] = useState(null) // { name, size, content, rows, errors, warnings, total }
  const [excluded, setExcluded] = useState([]) // line numbers the user chose to leave out
  const [dragging, setDragging] = useState(false)
  const [importing, setImporting] = useState(false)
  const [forecastAfter, setForecastAfter] = useState(true)
  const [notice, setNotice] = useState(null) // { tone: 'success' | 'error', text }
  const inputRef = useRef(null)

  const knownIds = products.map((p) => p.product_id)
  const nameOf = (id) => products.find((p) => p.product_id === id)?.product_name ?? id

  const refresh = useCallback(async () => {
    try {
      const [productList, salesSummary, imports] = await Promise.all([listProducts(), getSalesSummary(), listImports()])
      setProducts(productList)
      setSummary(salesSummary)
      setHistory(imports)
      setLoadError('')
    } catch (problem) {
      setLoadError(problem.message)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const clearFile = () => {
    setFile(null)
    setExcluded([])
  }

  const readFile = async (f) => {
    if (!f) return
    setNotice(null)
    setExcluded([])
    if (products.length === 0) {
      setNotice({ tone: 'error', text: 'Cannot check product IDs because the forecasting service is not reachable.' })
      return
    }
    const info = { name: f.name, size: f.size, content: '', rows: [], errors: [], warnings: [], total: 0 }
    setFile({ ...info, reading: true }) // show the file card straight away

    if (!/\.csv$/i.test(f.name)) {
      setFile({
        ...info,
        errors: [{ line: '–', field: 'file', issue: 'Only .csv files are supported here. In Excel, use Save As > CSV.' }],
      })
      return
    }
    const content = await f.text()
    setFile({ ...info, content, ...parseSalesCsv(content, knownIds) })
  }

  const importable = file ? file.rows.filter((r) => !excluded.includes(r.line)) : []

  const setExclusion = (line, exclude) =>
    setExcluded(exclude ? [...new Set([...excluded, line])] : excluded.filter((l) => l !== line))

  const commit = async () => {
    setImporting(true)
    setNotice(null)
    try {
      const done = await importSales({ fileName: file.name, content: file.content, excludeLines: excluded })
      const skipped = done.partial_week_skipped ? ` The unfinished week of ${dateText(done.partial_week_skipped)} was left out.` : ''
      const already = done.weeks_already_there ? ` ${done.weeks_already_there} product-weeks were already in the database.` : ''
      setNotice({
        tone: 'success',
        text: `Added ${done.rows_added} weekly records (${dateText(done.first_week)} to ${dateText(done.last_week)}).${already}${skipped}${forecastAfter ? ' A new forecast is running.' : ''}`,
      })
      clearFile()
      await refresh()
      if (forecastAfter) runForecast(3) // keeps running even if you move to another page
    } catch (problem) {
      setNotice({ tone: 'error', text: problem.message })
    } finally {
      setImporting(false)
    }
  }

  const rowColumns = [
    { header: 'Date', cell: (r) => r.date },
    { header: 'Product', cell: (r) => `${r.product} · ${nameOf(r.product)}` },
    { header: 'Quantity', cell: (r) => r.quantity },
    { header: 'Unit price', cell: (r) => money(r.price) },
    { header: 'Validation', cell: () => <Badge tone="green">Valid</Badge> },
  ]

  const errorColumns = [
    { header: 'Row', cell: (e) => e.line },
    { header: 'Field', cell: (e) => e.field },
    {
      header: 'Issue',
      cell: (e) => (
        <span className="flex items-center gap-2">
          <Badge tone="red">Error</Badge> {e.issue}
        </span>
      ),
    },
  ]

  const rowOf = (line) => file.rows.find((r) => r.line === line)
  const warningColumns = [
    { header: 'Row', cell: (w) => w.line },
    { header: 'Date', cell: (w) => rowOf(w.line)?.date },
    { header: 'Product', cell: (w) => rowOf(w.line)?.product },
    { header: 'Qty', cell: (w) => rowOf(w.line)?.quantity },
    {
      header: 'Issue',
      cell: (w) => (
        <span className="flex items-center gap-2">
          <Badge tone="amber">Review</Badge> {w.issue}
        </span>
      ),
    },
    {
      header: 'Action',
      cell: (w) => (
        <select
          value={excluded.includes(w.line) ? 'Exclude' : 'Keep'}
          onChange={(e) => setExclusion(w.line, e.target.value === 'Exclude')}
          className="rounded-lg border border-[#e5eaf2] bg-white px-2 py-1.5 text-xs"
        >
          <option>Keep</option>
          <option>Exclude</option>
        </select>
      ),
    },
  ]

  const historyColumns = [
    { header: 'File name', cell: (h) => <b>{h.file_name}</b> },
    { header: 'Date', cell: (h) => dateText(h.uploaded_at) },
    { header: 'Rows saved', cell: (h) => `${h.successful_records} of ${h.total_records}` },
    {
      header: 'Status',
      cell: (h) => <Badge tone={statusTone[h.import_status] ?? 'blue'}>{statusLabel(h.import_status)}</Badge>,
    },
  ]

  const previewRows = file ? importable : exampleRows

  return (
    <div className="space-y-4">
      {loadError && (
        <p role="alert" className="rounded-lg bg-[#fdecec] p-3 text-xs font-semibold text-[#c53030]">
          {loadError}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          label="Records in system"
          value={summary ? summary.records.toLocaleString() : '…'}
          note={summary ? `Weekly records · ${summary.products} products` : 'Loading'}
        />
        <StatCard
          label="Validation errors"
          value={file?.errors.length ?? 0}
          note={file?.name ?? 'No file selected'}
        />
        <StatCard
          label="Last import"
          value={history[0] ? dateText(history[0].uploaded_at) : '—'}
          note={history[0]?.file_name ?? 'No imports yet'}
        />
      </div>

      <Card
        title="Import historical sales"
        subtitle="Upload a CSV file (columns: date, product_id, quantity, price). One row per product per week, or daily rows, which are added up into weeks."
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current.click()}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            readFile(e.dataTransfer.files[0])
          }}
          className={`cursor-pointer rounded-xl border border-dashed px-4 py-8 text-center ${
            dragging ? 'border-[#1677ff] bg-[#f1f7ff]' : 'border-[#bcd1ef] bg-[#fafdff]'
          }`}
        >
          <div className="text-3xl text-[#1677ff]">⇧</div>
          <b>Choose a sales file or drop it here</b>
          <p className="mt-1 text-[#718096]">
            CSV is checked in your browser and again on the server ·{' '}
            <a
              href={templateHref}
              download="sales_template.csv"
              onClick={(e) => e.stopPropagation()}
              className="font-semibold text-[#1677ff]"
            >
              Download template
            </a>
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              readFile(e.target.files[0])
              e.target.value = '' // lets you pick the same file again
            }}
          />
        </div>

        {file && (
          <div className="mt-4 flex items-center gap-3 rounded-[10px] border border-[#e5eaf2] bg-[#fafbfd] p-3.5">
            <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#eaf2ff] text-lg">📄</div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{file.name}</p>
              <p className="mt-0.5 text-[11px] text-[#718096]">
                {formatSize(file.size)} ·{' '}
                {file.reading
                  ? 'Reading file…'
                  : `${file.total} rows read · ${file.rows.length} valid · ${new Set(file.errors.map((e) => e.line)).size} with errors · ${file.warnings.length} warnings`}
              </p>
            </div>
            <Badge tone={fileStatus(file).tone}>{fileStatus(file).text}</Badge>
            <button
              onClick={clearFile}
              aria-label="Remove file"
              className="cursor-pointer rounded-md px-2 py-1 text-lg leading-none text-[#718096] hover:bg-[#eef2f7]"
            >
              ×
            </button>
          </div>
        )}

        {notice && (
          <p
            role={notice.tone === 'error' ? 'alert' : 'status'}
            className={`mt-4 rounded-lg p-3 text-xs font-semibold ${
              notice.tone === 'error' ? 'bg-[#fdecec] text-[#c53030]' : 'bg-[#e9f8f1] text-[#13865d]'
            }`}
          >
            {notice.text}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
            <input type="checkbox" checked={forecastAfter} onChange={(e) => setForecastAfter(e.target.checked)} />
            Run a new forecast after importing
          </label>
          <div className="flex gap-2">
            <button className={altBtn} disabled={!file || importing} onClick={clearFile}>
              Clear
            </button>
            <button className={primaryBtn} disabled={!importable.length || importing} onClick={commit}>
              {importing ? 'Importing…' : `Import ${importable.length} valid rows`}
            </button>
          </div>
        </div>
      </Card>

      {file?.errors.length > 0 && (
        <Card
          title="Validation errors"
          subtitle={`Fix these rows before importing them${file.errors.length > 15 ? ` (showing 15 of ${file.errors.length})` : ''}`}
        >
          <Table columns={errorColumns} rows={file.errors.slice(0, 15)} />
        </Card>
      )}

      {file?.warnings.length > 0 && (
        <Card title="Data quality warnings" subtitle="Unusual rows found. Choose what to do before importing">
          <Table columns={warningColumns} rows={file.warnings} />
        </Card>
      )}

      <Card title="Data preview" subtitle={file ? `First rows of ${file.name}` : 'Example of the expected format'}>
        {previewRows.length === 0 ? (
          <p className="py-6 text-center text-[#718096]">No valid rows to show.</p>
        ) : (
          <Table columns={rowColumns} rows={previewRows.slice(0, 6)} />
        )}
      </Card>

      <Card title="Import history" subtitle="Recent imports, read from the database">
        {history.length === 0 ? (
          <p className="py-6 text-center text-[#718096]">No imports yet.</p>
        ) : (
          <Table columns={historyColumns} rows={history} />
        )}
      </Card>
    </div>
  )
}
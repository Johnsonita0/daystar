import { useEffect, useMemo, useState } from 'react'
import {
  createFinanceEntry,
  fetchFinanceEntries,
  sendFinanceReport,
} from '../services/api.js'
import { parishBrand } from '../data/parishBrand.js'
import useToastMessages from '../hooks/useToastMessages.js'
import '../styles/inventory-finance.css'

function formatMoney(value) {
  return `₦${Number(value || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function excelXmlEscape(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function excelCell(value, style = '', type = 'String', mergeAcross = 0) {
  const styleAttribute = style ? ` ss:StyleID="${style}"` : ''
  const mergeAttribute = mergeAcross ? ` ss:MergeAcross="${mergeAcross}"` : ''
  return `<Cell${styleAttribute}${mergeAttribute}><Data ss:Type="${type}">${excelXmlEscape(value)}</Data></Cell>`
}

function monthStart() {
  const date = new Date()
  return new Date(date.getFullYear(), date.getMonth(), 1).toISOString().slice(0, 10)
}

export default function FinancePage({ accessToken }) {
  const [entries, setEntries] = useState([])
  const [startDate, setStartDate] = useState(monthStart)
  const [endDate, setEndDate] = useState(today)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  useToastMessages([
    { key: 'finance-error', message: error },
    { key: 'finance-notice', message: notice, type: 'success' },
  ])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetchFinanceEntries(accessToken, { signal: controller.signal })
      .then(setEntries)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, reloadToken])

  const reportEntries = useMemo(
    () => entries.filter((entry) => entry.entryDate >= startDate && entry.entryDate <= endDate),
    [entries, startDate, endDate],
  )
  const income = reportEntries.filter((entry) => entry.type === 'income').reduce((sum, entry) => sum + entry.amount, 0)
  const expense = reportEntries.filter((entry) => entry.type === 'expense').reduce((sum, entry) => sum + entry.amount, 0)
  const balance = income - expense
  const monthly = useMemo(() => {
    const values = new Map()
    reportEntries.forEach((entry) => {
      const month = entry.entryDate.slice(0, 7)
      const current = values.get(month) || { month, income: 0, expense: 0 }
      current[entry.type] += entry.amount
      values.set(month, current)
    })
    return [...values.values()].sort((a, b) => a.month.localeCompare(b.month))
  }, [reportEntries])
  const chartMax = Math.max(1, ...monthly.flatMap((item) => [item.income, item.expense]))

  async function addEntry(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setBusy('entry')
    setError('')
    setNotice('')
    try {
      await createFinanceEntry({
        type: data.get('type'),
        amount: data.get('amount'),
        category: data.get('category'),
        description: data.get('description'),
        entryDate: data.get('entryDate'),
      }, accessToken)
      form.reset()
      setNotice('Finance entry saved.')
      setReloadToken((token) => token + 1)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy('')
    }
  }

  async function exportExcel() {
    setBusy('export')
    setError('')
    try {
      const tableRows = [
        `<Row>${excelCell(parishBrand.name.toUpperCase(), 'Letterhead', 'String', 4)}</Row>`,
        `<Row>${excelCell(parishBrand.tagline, 'Tagline', 'String', 4)}</Row>`,
        `<Row>${excelCell(`Income & Expense Report · ${startDate} to ${endDate}`, 'ReportTitle', 'String', 4)}</Row>`,
        '<Row/>',
        `<Row>${excelCell('Date', 'Header')}${excelCell('Type', 'Header')}${excelCell('Category', 'Header')}${excelCell('Description', 'Header')}${excelCell('Amount', 'Header')}</Row>`,
        ...reportEntries.map((entry) => (
          `<Row>${excelCell(entry.entryDate)}${excelCell(entry.type)}${excelCell(entry.category)}${excelCell(entry.description)}${excelCell(entry.amount, 'Amount', 'Number')}</Row>`
        )),
        '<Row/>',
        `<Row>${excelCell('Total income', 'Summary')}${'<Cell/>'.repeat(3)}${excelCell(income, 'Amount', 'Number')}</Row>`,
        `<Row>${excelCell('Total expenses', 'Summary')}${'<Cell/>'.repeat(3)}${excelCell(expense, 'Amount', 'Number')}</Row>`,
        `<Row>${excelCell('Net balance', 'Summary')}${'<Cell/>'.repeat(3)}${excelCell(balance, 'Amount', 'Number')}</Row>`,
      ]
      const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Default"><Alignment ss:Vertical="Center"/><Font ss:FontName="Arial" ss:Size="10"/></Style>
  <Style ss:ID="Letterhead"><Font ss:Bold="1" ss:Size="18" ss:Color="#FFFFFF"/><Interior ss:Color="#175B37" ss:Pattern="Solid"/><Alignment ss:Horizontal="Center"/></Style>
  <Style ss:ID="Tagline"><Font ss:Bold="1" ss:Size="10" ss:Color="#175B37"/><Alignment ss:Horizontal="Center"/></Style>
  <Style ss:ID="ReportTitle"><Font ss:Bold="1" ss:Size="12"/><Alignment ss:Horizontal="Center"/></Style>
  <Style ss:ID="Header"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#287447" ss:Pattern="Solid"/></Style>
  <Style ss:ID="Summary"><Font ss:Bold="1"/></Style>
  <Style ss:ID="Amount"><NumberFormat ss:Format="₦#,##0.00"/></Style>
 </Styles>
 <Worksheet ss:Name="Income &amp; Expenses">
  <Table>
   <Column ss:Width="90"/><Column ss:Width="80"/><Column ss:Width="130"/><Column ss:Width="260"/><Column ss:Width="110"/>
   ${tableRows.join('\n   ')}
  </Table>
 </Worksheet>
</Workbook>`
      const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `daystar-income-expenses-${startDate}-${endDate}.xls`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setNotice('Branded Excel report downloaded.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy('')
    }
  }

  async function sendReport() {
    setBusy('send')
    setError('')
    setNotice('')
    try {
      const result = await sendFinanceReport(startDate, endDate, accessToken)
      if (!result.sent) throw new Error('The report email could not be sent. Check the email configuration.')
      setNotice('Report summary sent to the Senior Pastor.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy('')
    }
  }

  return (
    <section className="finance-page">
      <header className="admin-feature-header">
        <div>
          <span className="eyebrow">PARISH FINANCE</span>
          <h1>Income & Expenses</h1>
          <p>Record income and expenses, review monthly performance, and export a branded report.</p>
        </div>
        <div className="finance-actions">
          <button className="button button-outline" type="button" disabled={busy === 'export'} onClick={exportExcel}>{busy === 'export' ? 'Exporting…' : 'Export Excel'}</button>
          <button className="button button-primary" type="button" disabled={busy === 'send'} onClick={sendReport}>{busy === 'send' ? 'Sending…' : 'Send to Senior Pastor'}</button>
        </div>
      </header>

      <section className="finance-filter">
        <label><span>From</span><input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
        <label><span>To</span><input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
      </section>

      <section className="finance-metrics">
        <article><span>Total income</span><strong>{formatMoney(income)}</strong></article>
        <article><span>Total expenses</span><strong>{formatMoney(expense)}</strong></article>
        <article><span>Net balance</span><strong>{formatMoney(balance)}</strong></article>
      </section>

      <section className="finance-chart-card">
        <h2>Income and expenses by month</h2>
        {monthly.length === 0 ? <p className="admin-muted">No entries in this period.</p> : (
          <div className="finance-chart" aria-label="Monthly income and expense chart">
            {monthly.map((item) => (
              <div className="finance-chart-month" key={item.month}>
                <span>{item.month}</span>
                <div className="finance-chart-bars">
                  <i className="income" style={{ height: `${Math.max(4, item.income / chartMax * 100)}%` }} title={`Income ${formatMoney(item.income)}`} />
                  <i className="expense" style={{ height: `${Math.max(4, item.expense / chartMax * 100)}%` }} title={`Expenses ${formatMoney(item.expense)}`} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <form className="finance-form-card" onSubmit={addEntry}>
        <h2>Add income or expense</h2>
        <div className="finance-form-grid">
          <label><span>Type</span><select name="type" required><option value="">Choose type</option><option value="income">Income</option><option value="expense">Expense</option></select></label>
          <label><span>Amount</span><input name="amount" type="number" min="0" step="0.01" required /></label>
          <label><span>Date</span><input name="entryDate" type="date" defaultValue={today()} required /></label>
          <label><span>Category</span><input name="category" required maxLength={80} /></label>
          <label className="finance-form-wide"><span>Description</span><input name="description" required maxLength={500} /></label>
        </div>
        <button className="button button-primary" type="submit" disabled={busy === 'entry'}>{busy === 'entry' ? 'Saving…' : 'Save entry'}</button>
      </form>

      <section className="finance-report-table">
        <h2>Report table</h2>
        {loading ? <p className="dashboard-loading" role="status">Loading finance report…</p> : (
          <div className="finance-table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Description</th><th>Amount</th></tr></thead>
              <tbody>
                {reportEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td>{entry.entryDate}</td>
                    <td>{entry.type}</td>
                    <td>{entry.category}</td>
                    <td>{entry.description}</td>
                    <td>{formatMoney(entry.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {reportEntries.length === 0 && <p className="admin-muted">No finance entries in this period.</p>}
          </div>
        )}
      </section>
    </section>
  )
}

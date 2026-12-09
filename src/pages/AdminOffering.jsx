import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import Icon from '../components/Icon.jsx'
import {
  fetchAdminOfferingAccounts,
  fetchPaystackBanks,
  saveAdminOfferingAccount,
  updateAdminOfferingAccount,
  verifyOfferingAccount,
} from '../services/api.js'
import '../styles/offering.css'

export default function AdminOffering({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh(['offering_accounts'])
  const [accounts, setAccounts] = useState([])
  const [banks, setBanks] = useState([])
  const [form, setForm] = useState({ label: '', bankCode: '', accountNumber: '', accountName: '', active: true })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [setupRequired, setSetupRequired] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    setSetupRequired(false)
    Promise.all([
      fetchAdminOfferingAccounts(accessToken, { signal: controller.signal }),
      fetchPaystackBanks(accessToken, { signal: controller.signal }),
    ]).then(([savedAccounts, availableBanks]) => {
      setAccounts(savedAccounts)
      setBanks(availableBanks)
    }).catch((requestError) => {
      if (requestError.name !== 'AbortError') {
        setError(requestError.message)
        setSetupRequired(requestError.status === 503)
      }
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function verifyAccount() {
    setVerifying(true)
    setError('')
    setNotice('')
    try {
      const resolved = await verifyOfferingAccount(form.bankCode, form.accountNumber, accessToken)
      setForm((current) => ({ ...current, accountName: resolved.accountName }))
      setNotice(`Verified account name: ${resolved.accountName}`)
    } catch (requestError) {
      setError(requestError.message)
      if (requestError.status === 503) setSetupRequired(true)
    } finally {
      setVerifying(false)
    }
  }

  async function saveAccount(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    const bank = banks.find((item) => item.code === form.bankCode)
    try {
      const saved = await saveAdminOfferingAccount({
        ...form,
        bankName: bank?.name || '',
      }, accessToken)
      setAccounts((current) => [...current, saved])
      setForm({ label: '', bankCode: '', accountNumber: '', accountName: '', active: true })
      setNotice('Offering account verified and published.')
    } catch (requestError) {
      setError(requestError.message)
      if (requestError.status === 503) setSetupRequired(true)
    } finally {
      setSaving(false)
    }
  }

  async function toggleAccount(account) {
    setError('')
    try {
      const saved = await updateAdminOfferingAccount(account.id, { active: !account.active }, accessToken)
      setAccounts((current) => current.map((item) => item.id === saved.id ? saved : item))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <section className="admin-offering">
      <header className="offering-heading">
        <span className="eyebrow">FINANCE SETTINGS</span>
        <h1>Offering accounts</h1>
        <p>Add bank details for Tithe, General Offering and Building Fund.</p>
      </header>

      {setupRequired ? (
        <div className="offering-empty offering-setup-message" role="status">
          <div className="offering-setup-art" aria-hidden="true">
            <span className="offering-setup-orbit" />
            <span className="offering-setup-icon"><Icon name="offering" size={30} /></span>
          </div>
          <h2>Offering setup is not complete</h2>
          <p>Check the Paystack configuration and reapply the Offering database migration to grant backend access.</p>
          <button className="button button-outline" type="button" onClick={() => setReloadToken((token) => token + 1)}>Check again</button>
        </div>
      ) : (
        <>
          {error && <p className="offering-error" role="alert">{error}</p>}
          {notice && <p className="offering-notice" role="status">{notice}</p>}

          <form className="admin-offering-form" onSubmit={saveAccount}>
        <label>Offering label
          <input value={form.label} onChange={(event) => updateField('label', event.target.value)} placeholder="e.g. Tithe" maxLength={80} required />
        </label>
        <label>Bank
          <select value={form.bankCode} onChange={(event) => updateField('bankCode', event.target.value)} required>
            <option value="">Choose a bank</option>
            {banks.map((bank) => <option key={bank.code} value={bank.code}>{bank.name}</option>)}
          </select>
        </label>
        <label>Account number
          <input value={form.accountNumber} onChange={(event) => updateField('accountNumber', event.target.value.replace(/\D/g, '').slice(0, 10))} inputMode="numeric" placeholder="10-digit account number" required />
        </label>
        <div className="admin-offering-name-row">
          <label>Verified account name
            <input value={form.accountName} onChange={(event) => updateField('accountName', event.target.value)} placeholder="Verify the account first" required />
          </label>
          <button type="button" className="button button-outline" onClick={verifyAccount} disabled={!form.bankCode || form.accountNumber.length !== 10 || verifying}>
            {verifying ? 'Verifying…' : 'Verify account'}
          </button>
        </div>
        <label className="admin-offering-active">
          <input type="checkbox" checked={form.active} onChange={(event) => updateField('active', event.target.checked)} />
          Publish this account
        </label>
        <button className="button button-primary" type="submit" disabled={saving || !form.accountName || loading}>
          {saving ? 'Saving…' : 'Save verified account'}
        </button>
      </form>

      <div className="admin-offering-list">
        <h2>Published accounts</h2>
        {loading ? (
          <p className="dashboard-loading" role="status">Loading published accounts…</p>
        ) : accounts.length === 0 ? (
          <p className="offering-empty-inline">No offering accounts configured.</p>
        ) : accounts.map((account) => (
          <article key={account.id} className="admin-offering-account">
            <span className="offering-account-icon"><Icon name="offering" size={18} /></span>
            <div>
              <strong>{account.label}</strong>
              <small>{account.bank_name} · {account.account_number} · {account.account_name}</small>
            </div>
            <button type="button" className="button button-outline" onClick={() => toggleAccount(account)}>
              {account.active ? 'Hide' : 'Publish'}
            </button>
          </article>
        ))}
      </div>
        </>
      )}
    </section>
  )
}

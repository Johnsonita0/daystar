import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import { fetchOfferingAccounts, fetchOfferingStatus } from '../services/api.js'
import '../styles/offering.css'

export default function OfferingPage() {
  const realtimeRefresh = useAppDataRefresh(['offering_accounts'])
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [setupRequired, setSetupRequired] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    setSetupRequired(false)
    Promise.all([
      fetchOfferingAccounts({ signal: controller.signal }),
      fetchOfferingStatus({ signal: controller.signal }),
    ])
      .then(([availableAccounts, status]) => {
        setAccounts(availableAccounts)
        setSetupRequired(!status.verificationReady)
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          if (requestError.status === 503) setSetupRequired(true)
          else setError('We could not load the parish giving accounts. Please try again.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [realtimeRefresh, reloadToken])

  async function copyAccount(accountNumber) {
    try {
      await navigator.clipboard.writeText(accountNumber)
    } catch {
      setError('The account number could not be copied. You can select and copy it manually.')
    }
  }

  return (
    <section className="offering-page">
      <header className="offering-heading">
        <span className="eyebrow"><span className="eyebrow-dot" /> GIVE WORSHIPFULLY</span>
        <h1>Offering</h1>
        <p>Use an account below for Tithe, General Offering or Building Fund.</p>
      </header>

      {setupRequired ? (
        <div className="offering-empty offering-setup-message" role="status">
          <div className="offering-setup-art" aria-hidden="true">
            <span className="offering-setup-orbit" />
            <span className="offering-setup-icon"><Icon name="offering" size={30} /></span>
          </div>
          <h2>Giving accounts are being prepared</h2>
          <p>Daystar is setting up its verified giving accounts. Please try again shortly.</p>
          <button className="button button-outline" type="button" onClick={() => setReloadToken((token) => token + 1)}>Try again</button>
        </div>
      ) : error ? (
        <div className="offering-empty" role="alert">
          <div className="offering-setup-art" aria-hidden="true">
            <span className="offering-setup-orbit" />
            <span className="offering-setup-icon"><Icon name="offering" size={30} /></span>
          </div>
          <h2>Offering accounts are unavailable</h2>
          <p>{error}</p>
          <button className="button button-outline" type="button" onClick={() => setReloadToken((token) => token + 1)}>Try again</button>
        </div>
      ) : loading ? (
        <p className="dashboard-loading" role="status">Loading offering accounts…</p>
      ) : accounts.length === 0 ? (
        <div className="offering-empty">
          <span><Icon name="offering" size={28} /></span>
          <h2>No giving accounts yet</h2>
          <p>The parish has not published offering accounts.</p>
        </div>
      ) : (
        <div className="offering-account-grid">
          {accounts.map((account) => (
            <article className="offering-account-card" key={account.id}>
              <div className="offering-account-top">
                <span className="offering-account-icon"><Icon name="offering" size={20} /></span>
                <span className="offering-verified"><Icon name="check" size={14} /> Verified</span>
              </div>
              <h2>{account.label}</h2>
              <dl>
                <div><dt>Bank</dt><dd>{account.bank_name}</dd></div>
                <div><dt>Account name</dt><dd>{account.account_name}</dd></div>
                <div>
                  <dt>Account number</dt>
                  <dd className="offering-account-number">
                    <strong>{account.account_number}</strong>
                    <button type="button" onClick={() => copyAccount(account.account_number)}>Copy</button>
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

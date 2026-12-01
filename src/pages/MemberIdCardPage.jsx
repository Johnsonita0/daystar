import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { fetchOwnIdCard } from '../services/api.js'
import '../styles/member-id-card.css'

function membershipLabel(role) {
  if (role === 'worker') return 'DAYSTAR WORKER'
  if (role === 'admin') return 'DAYSTAR ADMINISTRATOR'
  return 'DAYSTAR MEMBER'
}

export default function MemberIdCardPage({ accessToken }) {
  const [card, setCard] = useState(null)
  const [qrCode, setQrCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const printStyles = document.createElement('style')
    printStyles.textContent = '@page { size: 54mm 86mm; margin: 0; }'
    document.head.appendChild(printStyles)
    document.body.classList.add('printing-daystar-id-card')
    return () => {
      printStyles.remove()
      document.body.classList.remove('printing-daystar-id-card')
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchOwnIdCard(accessToken, { signal: controller.signal })
      .then(setCard)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken])

  useEffect(() => {
    if (!card?.id) return undefined
    let active = true
    const cardIdentity = JSON.stringify({
      issuer: 'RCCG Daystar Parish',
      profileId: card.id,
    })
    QRCode.toDataURL(cardIdentity, {
      errorCorrectionLevel: 'H',
      margin: 0,
      width: 256,
      color: { dark: '#172d3a', light: '#ffffff' },
    })
      .then((image) => {
        if (active) setQrCode(image)
      })
      .catch((qrError) => {
        if (active) setError(`The QR code could not be created: ${qrError.message}`)
      })
    return () => {
      active = false
    }
  }, [card?.id])

  return (
    <section className="member-id-card-page">
      <header className="admin-feature-header id-card-page-heading">
        <div>
          <span className="eyebrow">YOUR DAYSTAR IDENTITY</span>
          <h1>My ID Card</h1>
          <p>Print a portrait-format identification card for your parish membership.</p>
        </div>
        {card && (
          <button
            className="button button-primary id-card-print-action"
            disabled={!qrCode}
            onClick={() => window.print()}
            type="button"
          >
            {qrCode ? 'Download / print card' : 'Preparing QR code…'}
          </button>
        )}
      </header>

      {loading && <p className="dashboard-loading" role="status">Preparing your ID card…</p>}
      {error && <p className="bible-notes-error" role="alert">{error}</p>}
      {!loading && card && (
        <div className="id-card-preview-layout">
          <article className="member-id-card">
            <div className="id-card-watermark" aria-hidden="true">
              <img src="/logo/logo%201.png" alt="" />
              <span>DAYSTAR</span>
            </div>

            <header className="id-card-brand">
              <img src="/logo/logo%201.png" alt="Daystar Parish logo" />
              <div>
                <strong>RCCG · DAYSTAR PARISH</strong>
                <span>REDEEMED CHRISTIAN CHURCH OF GOD</span>
              </div>
            </header>

            <div className="id-card-portrait">
              {card.avatarUrl
                ? <img src={card.avatarUrl} alt={`${card.displayName}'s portrait`} />
                : <span aria-label="No profile photo">{card.displayName?.[0]?.toUpperCase() || 'D'}</span>}
            </div>

            <div className="id-card-name">
              <span>{membershipLabel(card.role)}</span>
              <h2>{card.displayName || 'Daystar Member'}</h2>
            </div>

            <div className="id-card-details">
              <span className="id-card-detail-label">MEMBERSHIP</span>
              <strong>{card.role === 'worker' ? 'Worker' : card.role === 'admin' ? 'Administrator' : 'Member'}</strong>
            </div>

            {card.role === 'worker' && (
              <div className="id-card-departments">
                <span className="id-card-detail-label">DEPARTMENT & POSITION</span>
                {card.departments?.length
                  ? card.departments.map((item) => (
                    <strong key={`${item.department}-${item.position}`}>
                      {item.department} · {item.position[0].toUpperCase()}{item.position.slice(1)}
                    </strong>
                  ))
                  : <strong>Department assignment pending</strong>}
              </div>
            )}

            <footer className="id-card-footer">
              <div>
                <span className="id-card-detail-label">ID NUMBER</span>
                <strong className="id-card-number">{card.workerId || card.id}</strong>
              </div>
              {qrCode && <img className="id-card-qr" src={qrCode} alt="QR code for this Daystar identity card" />}
            </footer>
          </article>
          <p className="id-card-print-hint">
            Choose <strong>Save as PDF</strong> in your browser’s print dialog to download a print-ready copy.
            The QR code contains your account ID only.
          </p>
        </div>
      )}
    </section>
  )
}

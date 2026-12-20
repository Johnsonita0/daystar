import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { toPng } from 'html-to-image'
import { jsPDF } from 'jspdf'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import { fetchOwnIdCard } from '../services/api.js'
import '../styles/member-id-card.css'

function membershipLabel(role) {
  if (role === 'worker') return 'DAYSTAR WORKER'
  if (role === 'admin') return 'DAYSTAR SENIOR PASTOR'
  if (role === 'assistant_pastor') return 'DAYSTAR ASSISTANT PASTOR'
  return 'DAYSTAR MEMBER'
}

function formatMembershipDate(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat('en-NG', { month: 'short', year: 'numeric' }).format(date)
}

export default function MemberIdCardPage({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh(['user_profiles', 'department_memberships'])
  const [card, setCard] = useState(null)
  const [qrCode, setQrCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')
  const cardElementRef = useRef(null)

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
  }, [accessToken, realtimeRefresh])

  useEffect(() => {
    if (!card?.id) return undefined
    let active = true
    const cardIdentity = JSON.stringify({
      issuer: 'RCCG Daystar Parish',
      profileId: card.id,
      cardNumber: card.cardNumber,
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
  }, [card?.cardNumber, card?.id])

  async function downloadCard() {
    if (!cardElementRef.current || !qrCode) return
    setDownloading(true)
    setError('')
    try {
      const image = await toPng(cardElementRef.current, {
        backgroundColor: '#f5f8f2',
        cacheBust: true,
        pixelRatio: 3,
      })
      const document = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [54, 86],
        compress: true,
      })
      document.addImage(image, 'PNG', 0, 0, 54, 86, undefined, 'FAST')
      document.save(`daystar-id-${card.cardNumber}.pdf`)
    } catch (downloadError) {
      setError(`The ID card PDF could not be created. Please try printing instead. ${downloadError.message}`)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <section className="member-id-card-page">
      <header className="admin-feature-header id-card-page-heading">
        <div>
          <span className="eyebrow">YOUR DAYSTAR IDENTITY</span>
          <h1>My ID Card</h1>
          <p>Print a portrait-format identification card for your parish membership.</p>
        </div>
        {card && (
          <div className="id-card-actions">
            <button
              className="button button-primary"
              aria-busy={downloading}
              disabled={!qrCode || downloading}
              onClick={downloadCard}
              type="button"
            >
              {downloading ? 'Preparing download…' : 'Download PDF'}
            </button>
            <button
              className="button button-outline"
              disabled={!qrCode || downloading}
              onClick={() => window.print()}
              type="button"
            >
              Print card
            </button>
          </div>
        )}
      </header>

      {loading && <p className="dashboard-loading" role="status">Preparing your ID card…</p>}
      {error && <p className="bible-notes-error" role="alert">{error}</p>}
      {!loading && card && (
        <div className="id-card-preview-layout">
          <article className="member-id-card" ref={cardElementRef}>
            <div className="id-card-watermark" aria-hidden="true">
              <img src="/logo/app-icon-512.png" alt="" />
              <span>DAYSTAR</span>
            </div>

            <header className="id-card-brand">
              <div>
                <strong>RCCG · DAYSTAR PARISH</strong>
                <span>REDEEMED CHRISTIAN CHURCH OF GOD</span>
              </div>
              <img src="/logo/logo%202.png" alt="Redeemed Christian Church of God logo" />
            </header>

            <div className="id-card-portrait">
              {card.avatarUrl
                ? <img crossOrigin="anonymous" src={card.avatarUrl} alt={`${card.displayName}'s portrait`} />
                : <span aria-label="No profile photo">{card.displayName?.[0]?.toUpperCase() || 'D'}</span>}
            </div>

            <div className="id-card-name">
              <span>{membershipLabel(card.role)}</span>
              <h2>{card.displayName || 'Daystar Member'}</h2>
            </div>

            <div className="id-card-details">
              <div>
                <span className="id-card-detail-label">MEMBERSHIP</span>
                <strong>
                  {card.role === 'worker'
                    ? 'Worker'
                    : card.role === 'admin'
                      ? 'Senior pastor'
                      : card.role === 'assistant_pastor'
                        ? 'Assistant pastor'
                        : 'Member'}
                </strong>
              </div>
              <div>
                <span className="id-card-detail-label">MEMBER SINCE</span>
                <strong>{formatMembershipDate(card.membershipSince)}</strong>
              </div>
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
                <strong className="id-card-number">{card.cardNumber}</strong>
              </div>
              {qrCode && <img className="id-card-qr" src={qrCode} alt="QR code for this Daystar identity card" />}
            </footer>
          </article>
          <p className="id-card-print-hint">
            Download a 54 × 86 mm PDF or print the card. The QR code contains the parish card reference and account identity.
          </p>
        </div>
      )}
    </section>
  )
}

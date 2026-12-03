import { useEffect } from 'react'

export default function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page not found | RCCG Daystar Parish'
  }, [])

  return (
    <main className="status-page">
      <section className="status-page-card" aria-labelledby="not-found-title">
        <div className="status-page-copy">
          <span className="status-page-eyebrow">DAYSTAR CONNECT</span>
          <h1 id="not-found-title">This page wandered off.</h1>
          <p>We couldn’t find the page you were looking for. You can head home or keep exploring scripture and parish devotionals.</p>
          <nav className="status-page-actions" aria-label="Helpful pages">
            <a className="status-page-action status-page-action-primary" href="/">Go to home</a>
            <a className="status-page-action" href="/app/guest?resource=bible">Open the Bible</a>
            <a className="status-page-action" href="/app/guest?resource=devotional">Read devotionals</a>
          </nav>
        </div>
        <div className="status-page-art status-page-art-not-found" aria-hidden="true">
          <svg viewBox="0 0 360 280" role="presentation">
            <path className="status-art-orbit" d="M56 138c0-53 54-91 124-91s124 38 124 91-54 91-124 91S56 191 56 138Z" />
            <path className="status-art-path" d="M104 180c18-35 42-49 66-49 26 0 36 30 63 30 10 0 19-4 27-12" />
            <circle className="status-art-sun" cx="257" cy="72" r="22" />
            <path className="status-art-page" d="M116 88c21-10 43-10 64 0v92c-21-10-43-10-64 0V88Zm64 0c21-10 43-10 64 0v92c-21-10-43-10-64 0V88Z" />
            <path className="status-art-lines" d="M129 107h36m-36 15h28m35-15h36m-36 15h29" />
            <circle className="status-art-dot" cx="91" cy="82" r="5" />
            <circle className="status-art-dot" cx="280" cy="188" r="5" />
          </svg>
          <span className="status-page-art-label">404</span>
        </div>
      </section>
    </main>
  )
}

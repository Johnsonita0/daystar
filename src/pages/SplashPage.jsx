import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import '../styles/splash.css'

function SplashLoadingScreen() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const startedAt = Date.now()
    const intervalId = window.setInterval(() => {
      setProgress(Math.min(100, Math.floor(((Date.now() - startedAt) / 6500) * 100)))
    }, 50)
    return () => window.clearInterval(intervalId)
  }, [])

  return (
    <main className="launch-loader" role="status" aria-label="Loading Daystar Connect">
      <header className="launch-loader-brand">
        <img src="/logo/logo%202.png" alt="RCCG Daystar Parish" />
        <span><strong>DAYSTAR CONNECT</strong><small>RCCG DAYSTAR PARISH</small></span>
      </header>
      <section className="launch-loader-center">
        <div className="launch-loader-halo">
          <img src="/logo/logo%201.png" alt="" />
        </div>
        <p>Preparing your Daystar space</p>
        <div
          className="launch-progress-track"
          role="progressbar"
          aria-label="Loading"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <span style={{ width: `${progress}%` }} />
        </div>
        <small>FAITH · FAMILY · FELLOWSHIP</small>
      </section>
    </main>
  )
}

export default function SplashPage({ isLoading, onGetStarted }) {
  if (isLoading) return <SplashLoadingScreen />

  return (
    <main className="splash-page">
      <header className="splash-header">
        <div className="splash-brand">
          <img src="/logo/logo%202.png" alt="RCCG Daystar Parish" />
          <span><strong>DAYSTAR CONNECT</strong><small>RCCG DAYSTAR PARISH</small></span>
        </div>
        <span className="splash-header-note"><span /> A place to belong</span>
      </header>

      <div className="splash-content">
        <section className="splash-art" aria-label="Daystar Connect community tools illustration">
          <div className="splash-art-glow" />
          <div className="splash-orbit splash-orbit-one" />
          <div className="splash-orbit splash-orbit-two" />
          <div className="splash-float-card splash-service-card">
            <span className="splash-float-icon"><Icon name="events" size={18} /></span>
            <span><small>COMING TOGETHER</small><strong>Sunday service</strong></span>
            <span className="splash-service-time">8:00</span>
          </div>
          <div className="splash-float-card splash-scripture-card">
            <span className="splash-verse-icon">“</span>
            <span><small>A MOMENT IN THE WORD</small><strong>Walk by faith</strong><small>2 Corinthians 5:7</small></span>
          </div>
          <div className="splash-phone">
            <div className="splash-phone-notch" />
            <div className="splash-phone-top">
              <span className="splash-phone-mark">✦</span>
              <span>DAYSTAR TODAY</span>
              <span className="splash-phone-avatar">D</span>
            </div>
            <div className="splash-phone-welcome"><small>WELCOME TO YOUR PARISH</small><strong>Faith is better<br />together.</strong></div>
            <div className="splash-mini-notice">
              <span className="splash-mini-notice-icon"><Icon name="announcements" size={16} /></span>
              <span><small>THIS WEEK</small><strong>Growing together in worship</strong></span>
            </div>
            <div className="splash-shortcuts">
              <span><i className="shortcut-bible"><Icon name="bible" size={17} /></i><small>Bible</small></span>
              <span><i className="shortcut-community"><Icon name="community" size={17} /></i><small>Community</small></span>
              <span><i className="shortcut-business"><Icon name="business" size={17} /></i><small>Businesses</small></span>
            </div>
            <div className="splash-phone-footer"><span /><span /><span /><span /></div>
          </div>
          <div className="splash-orbit-sparkle sparkle-one">✦</div>
          <div className="splash-orbit-sparkle sparkle-two">✧</div>
        </section>

        <section className="splash-copy">
          <span className="splash-eyebrow"><Icon name="community" size={16} /> YOUR PARISH, CLOSER</span>
          <h1>One family.<br /><span>Growing together.</span></h1>
          <p>Stay connected to your church family, find what you need, and keep growing in faith, wherever you are.</p>

          <button className="splash-start-button" onClick={onGetStarted}>Get started</button>
          <a className="splash-apply-link" href="/register">New to Daystar? Apply for membership</a>
          <div className="splash-load-state">
            <span className="splash-progress-track"><span /></span>
            <span>Sign in securely with your phone number or email</span>
          </div>
          <div className="splash-trust"><Icon name="profile" size={15} /> A private, parish-managed account</div>
        </section>
      </div>

      <footer className="splash-footer">
        <span>RCCG DAYSTAR PARISH</span><i /> <span>Faith. Family. Fellowship.</span>
      </footer>
    </main>
  )
}

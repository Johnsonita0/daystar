import Icon from '../components/Icon.jsx'
import '../styles/more-page.css'

export default function MorePage({ items, user, onNavigate, onSignOut }) {
  return (
    <section className="more-page">
      <span className="eyebrow"><span className="eyebrow-dot" /> DAYSTAR CONNECT</span>
      <h1>More</h1>
      <p>Open the rest of your parish workspace.</p>

      <div className="more-destination-grid">
        {items.map((item) => (
          <button key={item.label} className="more-destination" onClick={() => onNavigate(item.label)}>
            <span className="more-destination-icon"><Icon name={item.icon} size={20} /></span>
            <span>
              <strong>{item.label}</strong>
              <small>{item.description}</small>
            </span>
          </button>
        ))}
      </div>

      <footer className="more-account">
        <span><strong>{user.displayName}</strong><small>{user.role}</small></span>
        <button className="button button-outline" onClick={onSignOut}>Sign out</button>
      </footer>
    </section>
  )
}

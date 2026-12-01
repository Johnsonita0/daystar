import Icon from '../components/Icon.jsx'
import '../styles/guest-home.css'

const guestResources = [
  {
    title: 'Bible',
    description: 'Read open-licensed Yoruba, Igbo and English translations.',
    icon: 'bible',
  },
  {
    title: 'Daily Devotional',
    description: 'Read devotionals published by the Daystar parish team.',
    icon: 'events',
  },
  {
    title: 'Sunday School Lessons',
    description: 'Browse lessons published by the Daystar parish team.',
    icon: 'workspace',
  },
]

export default function GuestHomePage({ onNavigate }) {
  return (
    <section className="guest-home-page">
      <header>
        <span className="eyebrow">GUEST ACCESS</span>
        <h1>Welcome to Daystar Connect</h1>
        <p>Explore scripture and parish-published resources without signing in.</p>
      </header>
      <div className="guest-resource-grid">
        {guestResources.map((resource) => (
          <button
            className="guest-resource-card"
            key={resource.title}
            onClick={() => onNavigate(resource.title)}
            type="button"
          >
            <span className="guest-resource-icon"><Icon name={resource.icon} size={21} /></span>
            <strong>{resource.title}</strong>
            <span>{resource.description}</span>
            <span className="guest-resource-link">Open resource <Icon name="arrow" size={14} /></span>
          </button>
        ))}
      </div>
      <p className="guest-home-note">
        Some resources may be empty until the parish publishes content. Sign in for your personal parish workspace.
        {' '}<a href="/app">Sign in</a>
      </p>
    </section>
  )
}

import { useState } from 'react'
import AppShell from './layouts/AppShell.jsx'
import HomePage from './pages/HomePage.jsx'
import BusinessBoard from './pages/BusinessBoard.jsx'

const pageTitles = {
  Home: 'Home',
  Bible: 'Bible',
  Community: 'Community',
  Workspace: 'Workspace',
  Events: 'Events',
  Announcements: 'Announcements',
  'Business Board': 'Business Board',
  'My Profile': 'My Profile',
}

export default function App() {
  const [activePage, setActivePage] = useState('Home')

  return (
    <AppShell activePage={activePage} onNavigate={setActivePage}>
      {activePage === 'Home' ? (
        <HomePage onNavigate={setActivePage} />
      ) : activePage === 'Business Board' ? (
        <BusinessBoard />
      ) : (
        <section className="coming-soon" aria-live="polite">
          <span className="eyebrow">DAYSTAR CONNECT</span>
          <h1>{pageTitles[activePage] ?? activePage}</h1>
          <p>
            This part of your parish workspace is being prepared. Your home
            dashboard is ready to explore in the meantime.
          </p>
          <button className="button button-primary" onClick={() => setActivePage('Home')}>
            Back to home
          </button>
        </section>
      )}
    </AppShell>
  )
}

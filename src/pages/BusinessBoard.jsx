import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import SearchableSelect from '../components/SearchableSelect.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import { fetchBusinesses, submitBusinessListing } from '../services/api.js'
import '../styles/business-board.css'

const categories = ['All', 'Fashion', 'Food', 'Technology', 'Property']

export default function BusinessBoard({ accessToken, openRequestForm = false }) {
  const realtimeRefresh = useAppDataRefresh(['business_submissions', 'parish_ads'])
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [selectedBusiness, setSelectedBusiness] = useState(null)
  const [submissionStatus, setSubmissionStatus] = useState('')
  const [businesses, setBusinesses] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [submissionError, setSubmissionError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  useToastMessages([
    { key: 'load-error', message: loadError },
    { key: 'submission-error', message: submissionError },
    { key: 'submission-status', message: submissionStatus, type: 'success' },
  ])

  useEffect(() => {
    if (openRequestForm) setShowForm(true)
  }, [openRequestForm])

  useEffect(() => {
    const controller = new AbortController()
    setIsLoading(true)
    setLoadError('')
    fetchBusinesses({ search: query, category: activeCategory, signal: controller.signal })
      .then(setBusinesses)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })
    return () => controller.abort()
  }, [activeCategory, query, realtimeRefresh, reloadToken])

  async function handleSubmit(event) {
    event.preventDefault()
    setIsSubmitting(true)
    setSubmissionError('')
    setSubmissionStatus('')
    const form = event.currentTarget
    const formData = new FormData(form)
    if (!formData.get('category')) {
      setSubmissionError('Choose a business category before submitting.')
      setIsSubmitting(false)
      return
    }
    try {
      const submission = await submitBusinessListing({
        name: formData.get('businessName'),
        category: formData.get('category'),
        description: formData.get('description'),
        accessToken,
      })
      setSubmissionStatus(`“${submission.name}” was submitted for parish review.`)
      form.reset()
    } catch (error) {
      setSubmissionError(error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="business-board-page">
      <header className="board-heading">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> DAYSTAR COMMUNITY</span>
          <h1>Member businesses</h1>
          <p>Discover and support businesses in our church family.</p>
        </div>
        <button className="button button-primary" onClick={() => { setShowForm(true); setSubmissionStatus('') }}>
          <span className="submit-plus">+</span> Promote your business
        </button>
      </header>

      <section className="board-controls" aria-label="Search and filter businesses">
        <label className="business-search">
          <Icon name="search" size={18} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search businesses or services..."
            aria-label="Search businesses or services"
          />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search">×</button>}
        </label>
        <div className="category-filters" aria-label="Business categories">
          {categories.map((category) => (
            <button
              key={category}
              className={`category-filter${activeCategory === category ? ' is-selected' : ''}`}
              onClick={() => setActiveCategory(category)}
              aria-pressed={activeCategory === category}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      <div className="board-results">
        <span>{businesses.length} {businesses.length === 1 ? 'business' : 'businesses'}</span>
        <span>Parish listings are reviewed before publication</span>
      </div>

      {isLoading ? (
        <p className="dashboard-loading" role="status">Loading member businesses…</p>
      ) : loadError ? (
        <section className="empty-businesses">
          <h2>We couldn’t load member businesses</h2>
          <p>Business listings are temporarily unavailable.</p>
          <button className="button button-outline" onClick={() => setReloadToken((token) => token + 1)}>Try again</button>
        </section>
      ) : businesses.length ? (
        <section className="business-board-grid" aria-label="Member businesses">
          {businesses.map((business) => (
            <article className="business-board-card" key={business.name}>
              <div className={`business-art ${business.tone}`}>
                <span className="business-initials">{business.initials}</span>
                <span className="verified-mark" aria-label="Parish listed">✓</span>
              </div>
              <div className="business-board-card-content">
                <span className="business-category">{business.categoryLabel}</span>
                <h2>{business.name}</h2>
                <p>{business.detail}</p>
                <button className="button button-outline" onClick={() => setSelectedBusiness(business)}>View details</button>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <IllustratedEmptyState
          icon="business"
          title="No businesses found"
          description="Try a different search or choose another category."
        >
          <button className="text-link" onClick={() => { setQuery(''); setActiveCategory('All') }}>
            Clear filters
          </button>
        </IllustratedEmptyState>
      )}

      {showForm && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false) }}>
          <section className="business-modal" role="dialog" aria-modal="true" aria-labelledby="submission-title">
            <button className="modal-close" onClick={() => setShowForm(false)} aria-label="Close form">×</button>
            <span className="eyebrow">DAYSTAR BUSINESS BOARD</span>
            <h2 id="submission-title">Promote your business</h2>
            <p className="modal-intro">Share a few details for parish review before your listing goes live.</p>
            <form className="business-form" onSubmit={handleSubmit}>
              <label>
                Business name
                <input name="businessName" required maxLength={100} placeholder="e.g. Ada Styles" />
              </label>
              <label>
                Category
                <SearchableSelect
                  ariaLabel="Business category"
                  name="category"
                  defaultValue=""
                  placeholder="Select a category"
                  options={[
                    { value: '', label: 'Select a category', disabled: true },
                    ...categories.slice(1).map((category) => ({ value: category, label: category })),
                  ]}
                />
              </label>
              <label>
                Short description
                <textarea name="description" rows="3" maxLength={300} required placeholder="What products or services do you offer?" />
              </label>
              <p className="form-disclaimer">
                Your listing will be sent to the parish for review. It will not appear publicly until approved.
              </p>
              <button className="button button-primary" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Submitting…' : 'Submit for review'}
              </button>
            </form>
          </section>
        </div>
      )}

      {selectedBusiness && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedBusiness(null) }}>
          <section className="business-modal business-details-modal" role="dialog" aria-modal="true" aria-labelledby="business-detail-title">
            <button className="modal-close" onClick={() => setSelectedBusiness(null)} aria-label="Close details">×</button>
            <div className={`business-art ${selectedBusiness.tone}`}>
              <span className="business-initials">{selectedBusiness.initials}</span>
            </div>
            <span className="business-category">{selectedBusiness.categoryLabel}</span>
            <h2 id="business-detail-title">{selectedBusiness.name}</h2>
            <p>{selectedBusiness.detail}</p>
            <p className="form-disclaimer">Contact options will appear when parish-approved business details are connected.</p>
          </section>
        </div>
      )}
    </div>
  )
}

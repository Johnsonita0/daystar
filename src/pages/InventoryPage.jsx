import { useEffect, useState } from 'react'
import {
  createInventoryItem,
  createInventoryRequisition,
  createInventoryUpdate,
  fetchInventory,
  reviewInventoryRequisition,
  reviewInventoryUpdate,
} from '../services/api.js'
import { isAdminRole } from '../utils/roles.js'
import useToastMessages from '../hooks/useToastMessages.js'
import '../styles/inventory-finance.css'

function formatQuantity(value, unit) {
  return `${Number(value || 0).toLocaleString()} ${unit || ''}`.trim()
}

function RequestCard({ request, kind, leadership, busyId, onReview }) {
  const [comment, setComment] = useState('')
  const [status, setStatus] = useState('')
  return (
    <article className="inventory-request-card">
      <div>
        <strong>{request.itemName || 'Inventory item'}</strong>
        <span>{formatQuantity(request.quantity, request.unit)} · {request.reason}</span>
        <small>{request.status} · {new Date(request.createdAt).toLocaleString()}</small>
      </div>
      {leadership && request.status === 'pending' && (
        <form
          className="inventory-review-form"
          onSubmit={(event) => {
            event.preventDefault()
            onReview(kind, request.id, status, comment)
          }}
        >
          <select value={status} onChange={(event) => setStatus(event.target.value)} required>
            <option value="">Choose decision</option>
            <option value="approved">Approve</option>
            <option value="rejected">Reject</option>
          </select>
          <input value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Approval or rejection comment" required maxLength={500} />
          <button className="button button-outline" type="submit" disabled={busyId === request.id || !status}>
            {busyId === request.id ? 'Saving…' : 'Save decision'}
          </button>
        </form>
      )}
      {request.comment && <p className="inventory-review-comment"><strong>Comment:</strong> {request.comment}</p>}
    </article>
  )
}

export default function InventoryPage({ user, accessToken }) {
  const leadership = isAdminRole(user.role)
  const [data, setData] = useState({ items: [], updates: [], requisitions: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  useToastMessages([
    { key: 'inventory-error', message: error },
    { key: 'inventory-notice', message: notice, type: 'success' },
  ])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetchInventory(accessToken, { signal: controller.signal })
      .then(setData)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, reloadToken])

  async function submitForm(event, action, successNotice) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    setBusy(action)
    setError('')
    setNotice('')
    try {
      const body = {
        itemId: formData.get('itemId'),
        quantity: formData.get('quantity'),
        reason: formData.get('reason'),
      }
      if (action === 'item') {
        await createInventoryItem({
          name: formData.get('name'),
          category: formData.get('category'),
          unit: formData.get('unit'),
          quantity: formData.get('quantity'),
          reorderLevel: formData.get('reorderLevel'),
        }, accessToken)
      } else if (action === 'update') {
        await createInventoryUpdate(body, accessToken)
      } else {
        await createInventoryRequisition(body, accessToken)
      }
      form.reset()
      setNotice(successNotice)
      setReloadToken((token) => token + 1)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy('')
    }
  }

  async function reviewRequest(kind, requestId, status, comment) {
    setBusy(requestId)
    setError('')
    setNotice('')
    try {
      if (kind === 'update') {
        await reviewInventoryUpdate(requestId, { status, comment }, accessToken)
      } else {
        await reviewInventoryRequisition(requestId, { status, comment }, accessToken)
      }
      setNotice(`Inventory ${kind} request ${status}.`)
      setReloadToken((token) => token + 1)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy('')
    }
  }

  const pendingUpdates = data.updates.filter((request) => request.status === 'pending')
  const pendingRequisitions = data.requisitions.filter((request) => request.status === 'pending')

  return (
    <section className="inventory-page">
      <header className="admin-feature-header">
        <div>
          <span className="eyebrow">PARISH INVENTORY</span>
          <h1>Inventory</h1>
          <p>{leadership ? 'Review inventory updates and requisitions, with an approval comment.' : 'Submit inventory updates and requisitions for pastoral approval.'}</p>
        </div>
        <span className="admin-feature-count">{data.items.length} items</span>
      </header>

      {loading && <p className="dashboard-loading" role="status">Loading inventory…</p>}
      {!loading && (
        <>
          <section className="inventory-item-grid">
            {data.items.map((item) => (
              <article className={`inventory-item-card${item.quantity <= item.reorderLevel ? ' is-low' : ''}`} key={item.id}>
                <span>{item.category}</span>
                <strong>{item.name}</strong>
                <b>{formatQuantity(item.quantity, item.unit)}</b>
                <small>Reorder at {formatQuantity(item.reorderLevel, item.unit)}</small>
              </article>
            ))}
            {data.items.length === 0 && <p className="admin-muted">No inventory items have been created.</p>}
          </section>

          {leadership && (
            <div className="inventory-form-grid">
              <form className="inventory-form-card" onSubmit={(event) => submitForm(event, 'item', 'Inventory item created.')}>
                <h2>Create inventory item</h2>
                <div className="inventory-form-grid">
                  <label><span>Name</span><input name="name" required maxLength={120} /></label>
                  <label><span>Category</span><input name="category" required maxLength={80} /></label>
                  <label><span>Unit</span><input name="unit" required maxLength={40} placeholder="pieces, bags, litres" /></label>
                  <label><span>Opening quantity</span><input name="quantity" type="number" min="0" step="0.01" required /></label>
                  <label><span>Reorder level</span><input name="reorderLevel" type="number" min="0" step="0.01" required /></label>
                </div>
                <button className="button button-primary" type="submit" disabled={busy === 'item'}>{busy === 'item' ? 'Creating…' : 'Create item'}</button>
              </form>
              <form className="inventory-form-card" onSubmit={(event) => submitForm(event, 'requisition', 'Requisition submitted for approval.')}>
                <h2>Request requisition</h2>
                <label><span>Item</span><select name="itemId" required><option value="">Choose item</option>{data.items.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
                <label><span>Quantity requested</span><input name="quantity" type="number" min="0.01" step="0.01" required /></label>
                <label><span>Reason</span><input name="reason" required maxLength={500} /></label>
                <button className="button button-primary" type="submit" disabled={busy === 'requisition'}>{busy === 'requisition' ? 'Submitting…' : 'Submit requisition'}</button>
              </form>
            </div>
          )}

          {!leadership && (
            <div className="inventory-form-grid">
              <form className="inventory-form-card" onSubmit={(event) => submitForm(event, 'update', 'Inventory update submitted for approval.')}>
                <h2>Submit inventory update</h2>
                <label><span>Item</span><select name="itemId" required><option value="">Choose item</option>{data.items.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
                <label><span>New quantity</span><input name="quantity" type="number" min="0" step="0.01" required /></label>
                <label><span>Reason</span><input name="reason" required maxLength={500} /></label>
                <button className="button button-primary" type="submit" disabled={busy === 'update'}>{busy === 'update' ? 'Submitting…' : 'Submit update'}</button>
              </form>
              <form className="inventory-form-card" onSubmit={(event) => submitForm(event, 'requisition', 'Requisition submitted for approval.')}>
                <h2>Submit requisition</h2>
                <label><span>Item</span><select name="itemId" required><option value="">Choose item</option>{data.items.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
                <label><span>Quantity requested</span><input name="quantity" type="number" min="0.01" step="0.01" required /></label>
                <label><span>Reason</span><input name="reason" required maxLength={500} /></label>
                <button className="button button-primary" type="submit" disabled={busy === 'requisition'}>{busy === 'requisition' ? 'Submitting…' : 'Submit requisition'}</button>
              </form>
            </div>
          )}

          <div className="inventory-request-columns">
            <section>
              <h2>{leadership ? 'Inventory update requests' : 'My inventory updates'}</h2>
              {(leadership ? data.updates : data.updates).map((request) => (
                <RequestCard key={request.id} request={request} kind="update" leadership={leadership} busyId={busy} onReview={reviewRequest} />
              ))}
              {data.updates.length === 0 && <p className="admin-muted">No inventory updates.</p>}
            </section>
            <section>
              <h2>{leadership ? 'Requisition requests' : 'My requisitions'}</h2>
              {data.requisitions.map((request) => (
                <RequestCard key={request.id} request={request} kind="requisition" leadership={leadership} busyId={busy} onReview={reviewRequest} />
              ))}
              {data.requisitions.length === 0 && <p className="admin-muted">No requisition requests.</p>}
            </section>
          </div>
          {leadership && (pendingUpdates.length + pendingRequisitions.length > 0) && (
            <p className="inventory-pending-note">{pendingUpdates.length + pendingRequisitions.length} request(s) awaiting review.</p>
          )}
        </>
      )}
    </section>
  )
}

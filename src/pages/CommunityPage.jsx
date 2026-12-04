import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'
import RecentBirthdayComments from '../components/RecentBirthdayComments.jsx'
import SearchableSelect from '../components/SearchableSelect.jsx'
import TodayBirthdayCelebrations from '../components/TodayBirthdayCelebrations.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import {
  deleteCommunityMessage,
  fetchAdminMembers,
  fetchCommunityMessages,
  fetchCommunityRooms,
  sendCommunityMessage,
  updateCommunityRoomMember,
} from '../services/api.js'
import '../styles/community.css'

function roomGroupName(kind) {
  return kind === 'department' ? 'Departments' : 'Community groups'
}

function canModerate(room, user) {
  return user.role === 'admin' || (room.kind === 'department' && room.position === 'head')
}

export default function CommunityPage({ accessToken, user, onOpenBirthdayDiscussion }) {
  const realtimeRefresh = useAppDataRefresh([
    'community_rooms',
    'community_room_memberships',
    'community_messages',
    'department_memberships',
    'user_profiles',
    'birthday_comments',
    'birthday_post_reactions',
    'birthday_comment_reactions',
  ])
  const [rooms, setRooms] = useState([])
  const [members, setMembers] = useState([])
  const [selectedRoomId, setSelectedRoomId] = useState('')
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [selectedMemberId, setSelectedMemberId] = useState('')
  const [memberSearch, setMemberSearch] = useState('')
  const [loadingRooms, setLoadingRooms] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [searchingMembers, setSearchingMembers] = useState(false)
  const [roomsError, setRoomsError] = useState('')
  const [messagesError, setMessagesError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)
  const messagesEndRef = useRef(null)
  const activeRoom = useMemo(
    () => rooms.find((room) => room.id === selectedRoomId) || null,
    [rooms, selectedRoomId],
  )

  useEffect(() => {
    const controller = new AbortController()
    setLoadingRooms(true)
    setRoomsError('')
    const requests = [fetchCommunityRooms(accessToken, { signal: controller.signal })]
    if (user.role === 'admin') {
      requests.push(fetchAdminMembers({ limit: 100, accessToken, signal: controller.signal }))
    }
    Promise.all(requests)
      .then(([availableRooms, directory]) => {
        setRooms(availableRooms)
        if (directory) setMembers(directory.filter((member) => member.status === 'active'))
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setRoomsError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingRooms(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken, user.role])

  useEffect(() => {
    if (!selectedRoomId || !rooms.some((room) => room.id === selectedRoomId)) {
      setSelectedRoomId(rooms[0]?.id || '')
    }
  }, [rooms, selectedRoomId])

  useEffect(() => {
    if (!activeRoom) {
      setMessages([])
      return undefined
    }
    const controller = new AbortController()
    setLoadingMessages(true)
    setMessagesError('')
    fetchCommunityMessages(activeRoom.id, accessToken, { signal: controller.signal })
      .then(setMessages)
      .catch((error) => {
        if (error.name !== 'AbortError') setMessagesError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingMessages(false)
      })
    return () => controller.abort()
  }, [accessToken, activeRoom?.id, realtimeRefresh])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function searchRoomMembers(event) {
    event.preventDefault()
    setSearchingMembers(true)
    setActionError('')
    try {
      const result = await fetchAdminMembers({
        search: memberSearch,
        limit: 100,
        accessToken,
      })
      setMembers(result.filter((member) => member.status === 'active'))
    } catch (error) {
      setActionError(error.message)
    } finally {
      setSearchingMembers(false)
    }
  }

  async function submitMessage(event) {
    event.preventDefault()
    const message = draft.trim()
    if (!activeRoom || !message || busy) return

    const optimisticId = `pending-${Date.now()}`
    const optimisticMessage = {
      id: optimisticId,
      body: message,
      createdAt: new Date().toISOString(),
      author: {
        id: user.id,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        role: user.role,
      },
    }
    setMessages((current) => [...current, optimisticMessage])
    setDraft('')
    setActionError('')
    setNotice('')
    setBusy(true)
    try {
      const saved = await sendCommunityMessage(activeRoom.id, message, accessToken)
      setMessages((current) => current.map((item) => item.id === optimisticId ? saved : item))
    } catch (error) {
      setMessages((current) => current.filter((item) => item.id !== optimisticId))
      setDraft(message)
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function moderateMessage(message) {
    if (!activeRoom || !canModerate(activeRoom, user) || busy) return
    const previousMessages = messages
    setMessages((current) => current.filter((item) => item.id !== message.id))
    setActionError('')
    setNotice('')
    setBusy(true)
    try {
      await deleteCommunityMessage(activeRoom.id, message.id, accessToken)
      setNotice('Message removed.')
    } catch (error) {
      setMessages(previousMessages)
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function changeRoomMember(profileId, shouldAdd) {
    if (!activeRoom || user.role !== 'admin' || busy) return
    const previousRooms = rooms
    const member = members.find((item) => item.id === profileId)
    if (!member) return
    setRooms((current) => current.map((room) => (
      room.id !== activeRoom.id
        ? room
        : {
          ...room,
          members: shouldAdd
            ? [...room.members, {
              id: member.id,
              display_name: member.displayName,
              email: member.email,
              role: member.role,
            }]
            : room.members.filter((item) => item.id !== member.id),
        }
    )))
    setActionError('')
    setNotice('')
    setBusy(true)
    try {
      await updateCommunityRoomMember(activeRoom.id, profileId, shouldAdd, accessToken)
      setSelectedMemberId('')
      setNotice(shouldAdd
        ? `${member.displayName} added to ${activeRoom.name}.`
        : `${member.displayName} removed from ${activeRoom.name}.`)
    } catch (error) {
      setRooms(previousRooms)
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const roomMembers = activeRoom?.members || []
  const availableMembers = members.filter((member) => !roomMembers.some((roomMember) => roomMember.id === member.id))

  return (
    <section className="community-page">
      <header className="community-page-header">
        <div>
          <span className="eyebrow">DAYSTAR CHURCH FAMILY</span>
          <h1>Community</h1>
          <p>Celebrate birthdays and stay connected with your parish groups.</p>
        </div>
      </header>

      <section className="community-birthday-section" aria-labelledby="community-birthdays-title">
        <header>
          <div>
            <span className="eyebrow">CELEBRATE TOGETHER</span>
            <h2 id="community-birthdays-title">Birthday Discussion</h2>
          </div>
          <p>Share birthday wishes and join the conversations happening across the parish.</p>
        </header>
        <TodayBirthdayCelebrations accessToken={accessToken} onOpenCelebrant={onOpenBirthdayDiscussion} />
        <RecentBirthdayComments accessToken={accessToken} onOpenCelebrant={onOpenBirthdayDiscussion} />
      </section>

      <section className="community-chat-section" aria-labelledby="community-chat-title">
        <header>
          <div>
            <span className="eyebrow">PARISH GROUPS</span>
            <h2 id="community-chat-title">Group chats</h2>
          </div>
          <p>Rooms are visible only to assigned group members and administrators.</p>
        </header>

        {roomsError && (
          <div className="community-error" role="alert">
            {roomsError}
            <button type="button" className="text-link" onClick={() => setReloadToken((token) => token + 1)}>Retry</button>
          </div>
        )}
        {actionError && <p className="community-error" role="alert">{actionError}</p>}
        {notice && <p className="community-notice" role="status">{notice}</p>}

        {loadingRooms ? (
          <p className="dashboard-loading" role="status">Loading community rooms…</p>
        ) : rooms.length ? (
          <div className="community-chat-layout">
            <nav className="community-room-list" aria-label="Community chat rooms">
              {['department', 'groups'].map((group) => {
                const groupedRooms = rooms.filter((room) => (
                  group === 'department' ? room.kind === 'department' : room.kind !== 'department'
                ))
                if (!groupedRooms.length) return null
                return (
                  <div className="community-room-group" key={group}>
                    <h3>{roomGroupName(group === 'department' ? 'department' : 'group')}</h3>
                    {groupedRooms.map((room) => (
                      <button
                        type="button"
                        key={room.id}
                        className={`community-room-button${selectedRoomId === room.id ? ' is-active' : ''}`}
                        onClick={() => {
                          setSelectedRoomId(room.id)
                          setSelectedMemberId('')
                          setActionError('')
                          setNotice('')
                        }}
                      >
                        <Icon name="community" size={17} />
                        <span>{room.name}</span>
                      </button>
                    ))}
                  </div>
                )
              })}
            </nav>

            {activeRoom && (
              <section className="community-chat-panel" aria-label={`${activeRoom.name} chat`}>
                <header className="community-chat-heading">
                  <div>
                    <span className="eyebrow">{roomGroupName(activeRoom.kind)}</span>
                    <h3>{activeRoom.name}</h3>
                  </div>
                  <span className="community-room-access">Private group</span>
                </header>

                {user.role === 'admin' && activeRoom.kind !== 'department' && (
                  <section className="community-member-management" aria-label={`${activeRoom.name} members`}>
                    <form className="community-member-search" onSubmit={searchRoomMembers}>
                      <label className="admin-field">
                        <span>Find a member</span>
                        <input
                          value={memberSearch}
                          onChange={(event) => setMemberSearch(event.target.value)}
                          maxLength={80}
                          placeholder="Search name, email, or phone"
                        />
                      </label>
                      <button type="submit" className="button button-outline" disabled={searchingMembers}>
                        {searchingMembers ? 'Searching…' : 'Search'}
                      </button>
                    </form>
                    <label className="admin-field">
                      <span>Assign an active member</span>
                      <SearchableSelect
                        ariaLabel={`Member to add to ${activeRoom.name}`}
                        value={selectedMemberId}
                        onChange={setSelectedMemberId}
                        placeholder="Search and select a member"
                        options={[
                          { value: '', label: 'Select a member', disabled: true },
                          ...availableMembers.map((member) => ({
                            value: member.id,
                            label: `${member.displayName} — ${member.email || member.phone || member.role}`,
                          })),
                        ]}
                      />
                    </label>
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={busy || !selectedMemberId}
                      onClick={() => changeRoomMember(selectedMemberId, true)}
                    >Add to room</button>
                    <div className="community-room-members">
                      {roomMembers.map((member) => (
                        <span key={member.id}>
                          {member.display_name || 'Member'}
                          <button
                            type="button"
                            aria-label={`Remove ${member.display_name || 'member'} from ${activeRoom.name}`}
                            disabled={busy}
                            onClick={() => changeRoomMember(member.id, false)}
                          >Remove</button>
                        </span>
                      ))}
                      {!roomMembers.length && <small>No members assigned yet.</small>}
                    </div>
                  </section>
                )}

                <div className="community-message-list" aria-live="polite">
                  {loadingMessages && <p className="dashboard-loading" role="status">Loading messages…</p>}
                  {messagesError && <p className="community-error" role="alert">{messagesError}</p>}
                  {!loadingMessages && !messagesError && !messages.length && (
                    <p className="community-empty-messages">No messages yet. Start the conversation.</p>
                  )}
                  {messages.map((message) => (
                    <article className={`community-message${message.author.id === user.id ? ' is-own-message' : ''}`} key={message.id}>
                      <div className="community-message-avatar" aria-hidden="true">
                        {message.author.avatarUrl
                          ? <img src={message.author.avatarUrl} alt="" />
                          : (message.author.displayName || 'M').charAt(0).toUpperCase()}
                      </div>
                      <div className="community-message-content">
                        <header>
                          <strong>{message.author.displayName}</strong>
                          <time dateTime={message.createdAt}>
                            {new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date(message.createdAt))}
                          </time>
                        </header>
                        <p>{message.body}</p>
                      </div>
                      {canModerate(activeRoom, user) && (
                        <button
                          className="community-message-remove"
                          type="button"
                          aria-label={`Remove message from ${message.author.displayName}`}
                          disabled={busy || message.id.startsWith('pending-')}
                          onClick={() => moderateMessage(message)}
                        >Remove</button>
                      )}
                    </article>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                <form className="community-message-form" onSubmit={submitMessage}>
                  <label className="sr-only" htmlFor="community-message">Write a message</label>
                  <textarea
                    id="community-message"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    maxLength={2000}
                    placeholder={`Message ${activeRoom.name}`}
                    rows={2}
                    required
                  />
                  <button type="submit" className="button button-primary" disabled={busy || !draft.trim()}>
                    {busy ? 'Sending…' : 'Send'}
                  </button>
                </form>
              </section>
            )}
          </div>
        ) : (
          <div className="community-no-rooms">
            <Icon name="community" size={25} />
            <h3>No group chats are available yet</h3>
            <p>An administrator can assign you to a group or department to open its private chat.</p>
          </div>
        )}
      </section>
    </section>
  )
}

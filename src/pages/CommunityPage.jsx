import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'
import EmojiStickerPicker from '../components/EmojiStickerPicker.jsx'
import MessageContent from '../components/MessageContent.jsx'
import RecentBirthdayComments from '../components/RecentBirthdayComments.jsx'
import SearchableSelect from '../components/SearchableSelect.jsx'
import TodayBirthdayCelebrations from '../components/TodayBirthdayCelebrations.jsx'
import { isAdminRole } from '../utils/roles.js'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import {
  deleteCommunityMessage,
  fetchAdminMembers,
  fetchCommunityMessages,
  fetchCommunityRoomMembers,
  fetchCommunityRooms,
  sendCommunityMessage,
  updateCommunityRoomMember,
} from '../services/api.js'
import '../styles/community.css'

function roomGroupName(kind) {
  return kind === 'department' ? 'Departments' : 'Community groups'
}

function canModerate(room, user) {
  return isAdminRole(user.role) || (room.kind === 'department' && room.position === 'head')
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
  const [roomMembers, setRoomMembers] = useState([])
  const [roomMemberPage, setRoomMemberPage] = useState(0)
  const [roomMemberTotal, setRoomMemberTotal] = useState(0)
  const [selectedRoomId, setSelectedRoomId] = useState('')
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [selectedMemberId, setSelectedMemberId] = useState('')
  const [memberSearch, setMemberSearch] = useState('')
  const [loadingRooms, setLoadingRooms] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [loadingRoomMembers, setLoadingRoomMembers] = useState(false)
  const [searchingMembers, setSearchingMembers] = useState(false)
  const [roomsError, setRoomsError] = useState('')
  const [messagesError, setMessagesError] = useState('')
  const [roomMembersError, setRoomMembersError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)
  const messageInputRef = useRef(null)
  const pendingDraftCaretRef = useRef(null)
  const messagesEndRef = useRef(null)
  const busyRef = useRef(false)
  const memberSearchController = useRef(null)
  const memberSearchVersion = useRef(0)
  const selectedRoomIdRef = useRef(selectedRoomId)
  const activeRoom = useMemo(
    () => rooms.find((room) => room.id === selectedRoomId) || null,
    [rooms, selectedRoomId],
  )

  useEffect(() => {
    const controller = new AbortController()
    setLoadingRooms(true)
    setRoomsError('')
    fetchCommunityRooms(accessToken, { signal: controller.signal })
      .then((availableRooms) => {
        setRooms(availableRooms)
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
    if (!isAdminRole(user.role)) {
      setMembers([])
      return undefined
    }
    const controller = new AbortController()
    const version = memberSearchVersion.current
    fetchAdminMembers({ limit: 100, accessToken, signal: controller.signal })
      .then((directory) => {
        if (version === memberSearchVersion.current) {
          setMembers(directory.filter((member) => member.status === 'active'))
        }
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setActionError(error.message)
      })
    return () => controller.abort()
  }, [accessToken, user.role])

  useEffect(() => {
    if (!selectedRoomId || !rooms.some((room) => room.id === selectedRoomId)) {
      const nextRoomId = rooms[0]?.id || ''
      selectedRoomIdRef.current = nextRoomId
      setSelectedRoomId(nextRoomId)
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
    if (!isAdminRole(user.role) || !activeRoom || activeRoom.kind === 'department') {
      setRoomMembers([])
      setRoomMemberTotal(0)
      setRoomMembersError('')
      setLoadingRoomMembers(false)
      return undefined
    }
    const controller = new AbortController()
    setLoadingRoomMembers(true)
    setRoomMembersError('')
    fetchCommunityRoomMembers(activeRoom.id, {
      accessToken,
      limit: 50,
      offset: roomMemberPage * 50,
      signal: controller.signal,
    })
      .then((result) => {
        setRoomMembers(result.members)
        setRoomMemberTotal(result.total)
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setRoomMembersError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingRoomMembers(false)
      })
    return () => controller.abort()
  }, [accessToken, activeRoom?.id, activeRoom?.kind, realtimeRefresh, reloadToken, roomMemberPage, user.role])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useLayoutEffect(() => {
    if (pendingDraftCaretRef.current === null || !messageInputRef.current) return
    const caret = pendingDraftCaretRef.current
    pendingDraftCaretRef.current = null
    messageInputRef.current.focus()
    messageInputRef.current.setSelectionRange(caret, caret)
  }, [draft])

  async function searchRoomMembers(event) {
    event.preventDefault()
    memberSearchController.current?.abort()
    const controller = new AbortController()
    memberSearchController.current = controller
    memberSearchVersion.current += 1
    const version = memberSearchVersion.current
    setSearchingMembers(true)
    setActionError('')
    try {
      const result = await fetchAdminMembers({
        search: memberSearch,
        limit: 100,
        accessToken,
        signal: controller.signal,
      })
      if (version === memberSearchVersion.current) {
        setMembers(result.filter((member) => member.status === 'active'))
      }
    } catch (error) {
      if (error.name !== 'AbortError') setActionError(error.message)
    } finally {
      if (memberSearchController.current === controller) setSearchingMembers(false)
    }
  }

  function beginAction() {
    if (busyRef.current) return false
    busyRef.current = true
    setBusy(true)
    return true
  }

  function endAction() {
    busyRef.current = false
    setBusy(false)
  }

  function insertDraftText(text) {
    const input = messageInputRef.current
    const start = input?.selectionStart ?? draft.length
    const end = input?.selectionEnd ?? draft.length
    const updatedDraft = `${draft.slice(0, start)}${text}${draft.slice(end)}`
    if (updatedDraft.length > 2000) return
    pendingDraftCaretRef.current = start + text.length
    setDraft(updatedDraft)
  }

  async function submitMessage(event) {
    event.preventDefault()
    const message = draft.trim()
    if (!activeRoom || !message || !beginAction()) return

    const roomId = activeRoom.id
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
    try {
      const saved = await sendCommunityMessage(roomId, message, accessToken)
      if (selectedRoomIdRef.current === roomId) {
        setMessages((current) => current.map((item) => item.id === optimisticId ? saved : item))
      }
    } catch (error) {
      if (selectedRoomIdRef.current === roomId) {
        setMessages((current) => current.filter((item) => item.id !== optimisticId))
        setDraft(message)
        setActionError(error.message)
      }
    } finally {
      endAction()
    }
  }

  async function moderateMessage(message) {
    if (!activeRoom || !canModerate(activeRoom, user) || !beginAction()) return
    const roomId = activeRoom.id
    const previousMessages = messages
    setMessages((current) => current.filter((item) => item.id !== message.id))
    setActionError('')
    setNotice('')
    try {
      await deleteCommunityMessage(roomId, message.id, accessToken)
      if (selectedRoomIdRef.current === roomId) setNotice('Message removed.')
    } catch (error) {
      if (selectedRoomIdRef.current === roomId) {
        setMessages(previousMessages)
        setActionError(error.message)
      }
    } finally {
      endAction()
    }
  }

  async function changeRoomMember(profileId, shouldAdd) {
    if (!activeRoom || !isAdminRole(user.role) || !beginAction()) return
    const roomId = activeRoom.id
    const member = members.find((item) => item.id === profileId)
    if (!member) {
      endAction()
      return
    }
    setActionError('')
    setNotice('')
    try {
      await updateCommunityRoomMember(roomId, profileId, shouldAdd, accessToken)
      setSelectedMemberId('')
      if (!shouldAdd && roomMembers.length === 1 && roomMemberPage > 0) {
        setRoomMemberPage((page) => page - 1)
      }
      setReloadToken((token) => token + 1)
      setNotice(shouldAdd
        ? `${member.displayName} added to ${activeRoom.name}.`
        : `${member.displayName} removed from ${activeRoom.name}.`)
    } catch (error) {
      setActionError(error.message)
    } finally {
      endAction()
    }
  }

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
                          selectedRoomIdRef.current = room.id
                          setSelectedRoomId(room.id)
                          setRoomMemberPage(0)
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

                {isAdminRole(user.role) && activeRoom.kind !== 'department' && (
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
                      {loadingRoomMembers && <small className="data-skeleton-inline" role="status">Loading members…</small>}
                      {roomMembersError && <p className="community-error" role="alert">{roomMembersError}</p>}
                      {!loadingRoomMembers && !roomMembersError && roomMembers.map((member) => (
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
                      {!loadingRoomMembers && !roomMembersError && !roomMemberTotal && <small>No members assigned yet.</small>}
                    </div>
                    {!!roomMemberTotal && (
                      <div className="community-member-pagination">
                        <small>
                          Showing {roomMemberPage * 50 + 1}–{Math.min((roomMemberPage + 1) * 50, roomMemberTotal)} of {roomMemberTotal}
                        </small>
                        <button
                          type="button"
                          className="button button-outline"
                          disabled={loadingRoomMembers || roomMemberPage === 0}
                          onClick={() => setRoomMemberPage((page) => page - 1)}
                        >Previous</button>
                        <button
                          type="button"
                          className="button button-outline"
                          disabled={loadingRoomMembers || (roomMemberPage + 1) * 50 >= roomMemberTotal}
                          onClick={() => setRoomMemberPage((page) => page + 1)}
                        >Next</button>
                      </div>
                    )}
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
                        <p><MessageContent content={message.body} /></p>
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
                  <div className="community-message-compose">
                    <EmojiStickerPicker onSelect={insertDraftText} />
                    <label className="sr-only" htmlFor="community-message">Write a message</label>
                    <textarea
                      ref={messageInputRef}
                      id="community-message"
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      maxLength={2000}
                      placeholder={`Message ${activeRoom.name}`}
                      rows={2}
                      required
                    />
                  </div>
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

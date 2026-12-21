import { useEffect, useState } from 'react'
import BirthdaySmsConfirmDialog from '../components/BirthdaySmsConfirmDialog.jsx'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import Icon from '../components/Icon.jsx'
import SearchableSelect from '../components/SearchableSelect.jsx'
import { getDepartmentPositionOptions } from '../utils/departmentRoles.js'
import FileDropzone from '../components/FileDropzone.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import {
  assignDepartmentMember,
  createAdminMember,
  fetchAdminMemberDetails,
  fetchAdminDepartments,
  fetchAdminMembers,
  fetchMemberApplications,
  generateAdminMemberTemporaryPassword,
  importAdminMembers,
  importGoogleSheetMembers,
  reviewMemberApplication,
  requestDepartmentAffiliation,
  setAdminMemberPassword,
  setAdminMemberPin,
  sendMemberBirthdaySms,
  updateAdminMember,
  updateAdminMemberDetails,
} from '../services/api.js'
import { MAX_MEMBER_IMPORT_BYTES, parseMemberCsv } from '../utils/memberCsv.js'
import { NEW_PASSWORD_REQUIREMENTS, validateNewPassword } from '../utils/passwordPolicy.js'
import { cleanDisplayName } from '../utils/displayName.js'
import { formatBirthdayDate, getDaysUntilBirthday } from '../utils/birthdays.js'
import { getWhatsAppUrl } from '../utils/phone.js'
import '../styles/admin-management.css'

const registrationMethods = ['create', 'application', 'csv']
const accountRoleOptions = [
  { value: 'member', label: 'Member' },
  { value: 'worker', label: 'Worker' },
  { value: 'pastoral_team', label: 'Pastoral team' },
]

function downloadCsv(filename, rows) {
  const contents = rows
    .map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n')
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function getWhatsAppLink(phone, message) {
  return getWhatsAppUrl(phone, message)
}

function getCallLink(phone) {
  const number = typeof phone === 'string' ? phone.trim().replace(/[^\d+*#,;]/g, '') : ''
  const digits = number.replace(/\D/g, '')
  if (digits.length < 8 || digits.length > 15) return ''
  return `tel:${number}`
}

function getProfileCompletion(member, submission) {
  const checks = [
    member?.displayName,
    member?.email,
    member?.phone,
    member?.avatarUrl,
    submission?.birthDate || member?.birthDate,
    submission?.gender,
    submission?.residentialAddress,
    submission?.occupation,
    submission?.maritalStatus,
    submission?.emergencyContact,
    submission?.spiritualMilestones,
    submission?.nextOfKin,
  ]
  const complete = checks.filter((value) => Boolean(String(value || '').trim())).length
  return Math.round((complete / checks.length) * 100)
}

function getActiveSession(sessions) {
  return Array.isArray(sessions)
    ? sessions.find((session) => !session.ended_at && Date.now() - new Date(session.last_seen_at).getTime() < 2 * 60 * 1000)
    : null
}

function formatActivityTime(value) {
  if (!value) return ''
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime())
  if (elapsed < 1000) return 'just now'
  if (elapsed < 60 * 1000) return `${Math.floor(elapsed / 1000)}s ago`
  if (elapsed < 60 * 60 * 1000) return `${Math.floor(elapsed / 60000)}m ago`
  if (elapsed < 24 * 60 * 60 * 1000) return `${Math.floor(elapsed / 3600000)}h ago`
  return `${Math.floor(elapsed / (24 * 60 * 60 * 1000))}d ago`
}

function AdminMemberCredentialControls({
  member,
  accessToken,
  departments,
  departmentLoadError,
  memberships,
  onAssigned,
  onRoleChanged,
}) {
  const [busy, setBusy] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordNotice, setPasswordNotice] = useState('')
  const [pinError, setPinError] = useState('')
  const [pinNotice, setPinNotice] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [generatedTemporaryPassword, setGeneratedTemporaryPassword] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [showConfirmPin, setShowConfirmPin] = useState(false)
  const [departmentId, setDepartmentId] = useState('')
  const [departmentPosition, setDepartmentPosition] = useState('member')
  const [accountRole, setAccountRole] = useState(member.role)
  const [departmentError, setDepartmentError] = useState('')
  const [departmentNotice, setDepartmentNotice] = useState('')

  async function savePassword(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const password = String(form.get('password') || '')
    setPasswordError('')
    setPasswordNotice('')
    const passwordError = validateNewPassword(password)
    if (passwordError) {
      setPasswordError(passwordError)
      return
    }
    if (password !== form.get('confirmPassword')) {
      setPasswordError('The passwords do not match.')
      return
    }

    setBusy('password')
    try {
      await setAdminMemberPassword(member.id, password, accessToken)
      formElement.reset()
      setShowPassword(false)
      setShowConfirmPassword(false)
      setPasswordNotice('Password updated. The member must choose a new password at their next sign-in.')
    } catch (error) {
      setPasswordError(error.message)
    } finally {
      setBusy('')
    }
  }

  async function generateTemporaryPassword() {
    setBusy('generate-password')
    setPasswordError('')
    setPasswordNotice('')
    setGeneratedTemporaryPassword('')
    try {
      const result = await generateAdminMemberTemporaryPassword(member.id, accessToken)
      setGeneratedTemporaryPassword(result.temporaryPassword)
      setPasswordNotice('A temporary password was generated. Share it privately with this member; they must change it at next sign-in.')
    } catch (error) {
      setPasswordError(error.message)
    } finally {
      setBusy('')
    }
  }

  async function copyGeneratedPassword() {
    if (!generatedTemporaryPassword) return
    try {
      await navigator.clipboard.writeText(generatedTemporaryPassword)
      setPasswordNotice('Temporary password copied. Share it privately with this member.')
    } catch {
      setPasswordError('Copy unavailable. Select the temporary password and copy it manually.')
    }
  }

  async function savePin(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const pin = String(form.get('pin') || '')
    setPinError('')
    setPinNotice('')
    if (pin !== form.get('confirmPin')) {
      setPinError('The PINs do not match.')
      return
    }

    setBusy('pin')
    try {
      await setAdminMemberPin(member.id, pin, accessToken)
      formElement.reset()
      setShowPin(false)
      setShowConfirmPin(false)
      setPinNotice('Lock PIN updated.')
    } catch (error) {
      setPinError(error.message)
    } finally {
      setBusy('')
    }
  }

  async function assignToDepartment(event) {
    event.preventDefault()
    if (!departmentId) {
      setDepartmentError('Choose a department.')
      return
    }

    setBusy('department')
    setDepartmentError('')
    setDepartmentNotice('')
    try {
      await assignDepartmentMember(departmentId, member.id, departmentPosition, accessToken)
      setDepartmentNotice('Department assignment updated.')
      onAssigned?.()
    } catch (error) {
      setDepartmentError(error.message)
    } finally {
      setBusy('')
    }
  }

  async function saveAccountRole() {
    setBusy('account-role')
    setDepartmentError('')
    setDepartmentNotice('')
    try {
      await updateAdminMember(member.id, {
        displayName: member.displayName,
        phone: member.phone,
        role: accountRole,
        status: member.status,
      }, accessToken)
      setDepartmentPosition('member')
      setDepartmentNotice('Account type updated.')
      onRoleChanged?.(accountRole)
    } catch (error) {
      setDepartmentError(error.message)
    } finally {
      setBusy('')
    }
  }

  const loginIdentifier = member.workerId || member.email || member.phone || 'Not available'
  const whatsappLink = generatedTemporaryPassword
    ? getWhatsAppLink(
      member.phone,
      `Hello ${cleanDisplayName(member.displayName)}, your Daystar Connect login details:\n\nLogin: ${loginIdentifier}${member.workerId ? `\nWorker ID: ${member.workerId}` : ''}${member.email ? `\nEmail: ${member.email}` : ''}\nTemporary password: ${generatedTemporaryPassword}\n\nSign in at ${window.location.origin}/app/signin and change your password after your first sign-in.`,
    )
    : ''

  return (
    <section className="admin-member-credentials" aria-label={`Sign-in credentials for ${member.displayName}`}>
      <section className="admin-member-credential-form admin-member-login-card">
        <h3>Profile login details</h3>
        <p className="admin-muted">Share these details privately after generating a temporary password.</p>
        <dl>
          <div><dt>Login identifier</dt><dd>{loginIdentifier}</dd></div>
          <div><dt>Email</dt><dd>{member.email || 'Not provided'}</dd></div>
          <div><dt>Worker ID</dt><dd>{member.workerId || 'Not provided'}</dd></div>
          <div><dt>Phone</dt><dd>{member.phone || 'Not provided'}</dd></div>
        </dl>
        {whatsappLink ? (
          <a className="button button-whatsapp" href={whatsappLink} target="_blank" rel="noopener noreferrer">
            Send login details on WhatsApp
          </a>
        ) : (
          <button className="button button-whatsapp" type="button" disabled>Generate a temporary password to send login details</button>
        )}
      </section>

      <form className="admin-member-credential-form" onSubmit={savePassword}>
        <h3>Set or update password</h3>
        <p className="admin-muted">The member will be asked to choose a new password at next sign-in.</p>
        <button
          className="button button-outline"
          type="button"
          disabled={Boolean(busy)}
          onClick={generateTemporaryPassword}
        >
          {busy === 'generate-password' ? 'Generating…' : 'Generate temporary password'}
        </button>
        {generatedTemporaryPassword && (
          <div className="admin-member-generated-password">
            <label className="admin-field">
              <span>Temporary password</span>
              <input
                readOnly
                value={generatedTemporaryPassword}
                onFocus={(event) => event.currentTarget.select()}
                aria-label="Generated temporary password"
              />
            </label>
            <button className="text-link" type="button" onClick={copyGeneratedPassword}>Copy password</button>
          </div>
        )}
        <label className="admin-field">
          <span>New password</span>
          <span className="admin-member-secret-wrap">
            <input
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={6}
              maxLength={256}
            />
            <button
              type="button"
              className="admin-member-secret-toggle"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              <Icon name={showPassword ? 'eye-off' : 'eye'} size={17} />
            </button>
          </span>
        </label>
        <label className="admin-field">
          <span>Confirm new password</span>
          <span className="admin-member-secret-wrap">
            <input
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={6}
              maxLength={256}
            />
            <button
              type="button"
              className="admin-member-secret-toggle"
              aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showConfirmPassword}
              onClick={() => setShowConfirmPassword((visible) => !visible)}
            >
              <Icon name={showConfirmPassword ? 'eye-off' : 'eye'} size={17} />
            </button>
          </span>
        </label>
        <button className="button button-outline" disabled={Boolean(busy)} type="submit">
          {busy === 'password' ? 'Updating password…' : 'Update password'}
        </button>
        {passwordError && <p className="admin-credential-error" role="alert">{passwordError}</p>}
        {passwordNotice && <p className="admin-credential-notice" role="status">{passwordNotice}</p>}
      </form>

      <form className="admin-member-credential-form admin-member-department-form" onSubmit={assignToDepartment}>
        <h3>Assign to department</h3>
        <p className="admin-muted">Choose the department and position for this profile.</p>
        {memberships?.length > 0 && (
          <p className="admin-member-current-departments">
            Current: {memberships.map((membership) => `${membership.department?.name || 'Department'} (${membership.position})`).join(', ')}
          </p>
        )}
        <div className="admin-field">
          <span>Account type</span>
          <div className="admin-account-type-options" role="group" aria-label="Account type">
            {accountRoleOptions.map((option) => (
              <button
                aria-pressed={accountRole === option.value}
                className={accountRole === option.value ? 'is-active' : ''}
                disabled={Boolean(busy)}
                key={option.value}
                onClick={() => setAccountRole(option.value)}
                type="button"
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <button
          className="button button-outline"
          disabled={Boolean(busy) || accountRole === member.role}
          onClick={saveAccountRole}
          type="button"
        >
          {busy === 'account-role' ? 'Saving…' : 'Save account type'}
        </button>
        <label className="admin-field">
          <span>Department</span>
          <SearchableSelect
            ariaLabel="Department to assign"
            value={departmentId}
            onChange={(value) => {
              setDepartmentId(value)
              setDepartmentPosition('member')
            }}
            placeholder="Choose a department"
            options={[
              { value: '', label: 'Choose a department', disabled: true },
              ...departments.map((department) => ({ value: department.id, label: department.name })),
            ]}
            disabled={Boolean(departmentLoadError) || departments.length === 0}
          />
        </label>
        <label className="admin-field">
          <span>Department position</span>
          <SearchableSelect
            ariaLabel="Department position"
            value={departmentPosition}
            onChange={setDepartmentPosition}
            options={getDepartmentPositionOptions(
              departments.find((department) => department.id === departmentId),
              accountRole,
            )}
          />
        </label>
        <button className="button button-outline" disabled={Boolean(busy) || !departmentId} type="submit">
          {busy === 'department' ? 'Assigning…' : 'Assign to department'}
        </button>
        {departmentError && <p className="admin-credential-error" role="alert">{departmentError}</p>}
        {departmentNotice && <p className="admin-credential-notice" role="status">{departmentNotice}</p>}
      </form>

      <form className="admin-member-credential-form" onSubmit={savePin}>
        <h3>Set or update lock PIN</h3>
        <p className="admin-muted">Choose a four-digit PIN for this member’s app lock screen.</p>
        <label className="admin-field">
          <span>Four-digit PIN</span>
          <span className="admin-member-secret-wrap">
            <input
              name="pin"
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              autoComplete="new-password"
              required
              minLength={4}
              maxLength={4}
              pattern="[0-9]{4}"
            />
            <button
              type="button"
              className="admin-member-secret-toggle"
              aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
              aria-pressed={showPin}
              onClick={() => setShowPin((visible) => !visible)}
            >
              <Icon name={showPin ? 'eye-off' : 'eye'} size={17} />
            </button>
          </span>
        </label>
        <label className="admin-field">
          <span>Confirm four-digit PIN</span>
          <span className="admin-member-secret-wrap">
            <input
              name="confirmPin"
              type={showConfirmPin ? 'text' : 'password'}
              inputMode="numeric"
              autoComplete="new-password"
              required
              minLength={4}
              maxLength={4}
              pattern="[0-9]{4}"
            />
            <button
              type="button"
              className="admin-member-secret-toggle"
              aria-label={showConfirmPin ? 'Hide PIN' : 'Show PIN'}
              aria-pressed={showConfirmPin}
              onClick={() => setShowConfirmPin((visible) => !visible)}
            >
              <Icon name={showConfirmPin ? 'eye-off' : 'eye'} size={17} />
            </button>
          </span>
        </label>
        <button className="button button-outline" disabled={Boolean(busy)} type="submit">
          {busy === 'pin' ? 'Updating PIN…' : 'Update PIN'}
        </button>
        {pinError && <p className="admin-credential-error" role="alert">{pinError}</p>}
        {pinNotice && <p className="admin-credential-notice" role="status">{pinNotice}</p>}
      </form>
    </section>
  )
}

export default function AdminMembers({ accessToken, user }) {
  const realtimeRefresh = useAppDataRefresh([
    'user_profiles',
    'member_applications',
    'departments',
    'department_memberships',
  ])
  const [members, setMembers] = useState([])
  const [accountType, setAccountType] = useState('all')
  const [registrationMethod, setRegistrationMethod] = useState('create')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [birthdaySmsBusyId, setBirthdaySmsBusyId] = useState('')
  const [birthdaySmsConfirmMember, setBirthdaySmsConfirmMember] = useState(null)
  const [applications, setApplications] = useState([])
  const [departments, setDepartments] = useState([])
  const [departmentLoadError, setDepartmentLoadError] = useState('')
  const [roleSelections, setRoleSelections] = useState({})
  const [departmentSelections, setDepartmentSelections] = useState({})
  const [applicationError, setApplicationError] = useState('')
  const [credentialNotice, setCredentialNotice] = useState('')
  const [credentials, setCredentials] = useState(null)
  const [selectedProfile, setSelectedProfile] = useState(null)
  const [memberDetails, setMemberDetails] = useState(null)
  const [memberDetailsLoading, setMemberDetailsLoading] = useState(false)
  const [memberDetailsError, setMemberDetailsError] = useState('')
  const [profileTab, setProfileTab] = useState('profile')
  const [profileEditing, setProfileEditing] = useState(false)
  const [activityPage, setActivityPage] = useState(1)
  const [showTemporaryPassword, setShowTemporaryPassword] = useState(false)
  const [createBusy, setCreateBusy] = useState(false)
  const [importBusy, setImportBusy] = useState(false)
  const [csvFile, setCsvFile] = useState(null)
  const [importResults, setImportResults] = useState(null)
  const [applicationLinkNotice, setApplicationLinkNotice] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const applicationUrl = `${window.location.origin}/register`
  const whatsAppLink = credentials
    ? getWhatsAppLink(
      credentials.phone,
      `Hello ${credentials.name}, welcome to RCCG Daystar Parish.\n\nYour Daystar Connect sign-in details:\nLogin: ${credentials.identifier}${credentials.workerId ? `\nWorker ID: ${credentials.workerId}` : ''}\nTemporary password: ${credentials.password}\n\nSign in at ${window.location.origin}/app/signin and change your password after your first sign-in.`,
    )
    : ''
  const pastoralDepartment = departments.find(
    (department) => department.name?.trim().toLowerCase() === 'pastoral team',
  )
  const pastoralTeamProfileIds = new Set(
    (pastoralDepartment?.members || [])
      .filter((membership) => ['senior_pastor', 'assistant_pastor'].includes(membership.position))
      .map((membership) => membership.profile?.id)
      .filter(Boolean),
  )
  const pastoralTeamAccounts = members.filter((member) =>
    member.role === 'pastoral_team' || pastoralTeamProfileIds.has(member.id),
  )
  const pastoralTeamAccountIds = new Set(pastoralTeamAccounts.map((member) => member.id))
  const workerAccounts = members.filter((member) =>
    member.role === 'worker' && !pastoralTeamAccountIds.has(member.id),
  )
  const memberAccounts = members.filter((member) =>
    !['worker', 'pastoral_team'].includes(member.role)
    && !pastoralTeamAccountIds.has(member.id),
  )
  const sortByPresence = (first, second) =>
    Number(Boolean(second.isOnline)) - Number(Boolean(first.isOnline))
      || new Date(second.lastSeenAt || 0).getTime() - new Date(first.lastSeenAt || 0).getTime()
      || cleanDisplayName(first.displayName).localeCompare(cleanDisplayName(second.displayName))
  const rankedMembers = [...members].sort(sortByPresence)
  const visibleMembers = accountType === 'all'
    ? rankedMembers
    : accountType === 'workers'
    ? [...workerAccounts].sort(sortByPresence)
    : accountType === 'pastoral-team'
      ? [...pastoralTeamAccounts].sort(sortByPresence)
      : [...memberAccounts].sort(sortByPresence)
  useToastMessages([
    { key: 'load-error', message: loadError },
    { key: 'action-error', message: actionError },
    { key: 'application-error', message: applicationError },
    { key: 'department-load-error', message: departmentLoadError },
    { key: 'action-notice', message: notice, type: 'success' },
    { key: 'credential-notice', message: credentialNotice, type: 'info' },
    { key: 'application-link-notice', message: applicationLinkNotice, type: 'info' },
  ])

  useEffect(() => {
    if (!selectedProfile) return undefined
    function handleKeyDown(event) {
      if (event.key === 'Escape') closeMemberProfile()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [selectedProfile])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')
    fetchAdminMembers({ search: query, limit: 100, accessToken, signal: controller.signal })
      .then(setMembers)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, query, realtimeRefresh, reloadToken])

  useEffect(() => {
    const controller = new AbortController()
    setDepartmentLoadError('')
    fetchAdminDepartments(accessToken, { signal: controller.signal })
      .then(setDepartments)
      .catch((error) => {
        if (error.name !== 'AbortError') setDepartmentLoadError(error.message)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  useEffect(() => {
    const controller = new AbortController()
    setApplicationError('')
    fetchMemberApplications(accessToken, { signal: controller.signal })
      .then(setApplications)
      .catch((error) => {
        if (error.name !== 'AbortError') setApplicationError(error.message)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  async function addMember(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setCreateBusy(true)
    setActionError('')
    setNotice('')
    setCredentials(null)
    try {
      const result = await createAdminMember({
        displayName: form.get('displayName'),
        email: form.get('email'),
        phone: form.get('phone'),
        role: form.get('role'),
      }, accessToken)
      setCredentials({
        name: result.member.displayName,
        identifier: result.member.workerId || result.member.email || result.member.phone,
        workerId: result.member.workerId,
        phone: result.member.phone,
        password: result.temporaryPassword,
        emailNotification: result.emailNotification,
      })
      setShowTemporaryPassword(false)
      setNotice(`Account created for ${result.member.displayName}. Share the temporary sign-in details directly with them.`)
      formElement.reset()
      setReloadToken((value) => value + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setCreateBusy(false)
    }
  }

  async function reviewApplication(event, application, decision) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusyId(application.id)
    setActionError('')
    setNotice('')
    setCredentials(null)
    try {
      const result = await reviewMemberApplication(application.id, {
        decision,
        role: form.get('role') || 'member',
      }, accessToken)
      setApplications((current) => current.filter((item) => item.id !== application.id))
      if (result.temporaryPassword) {
        setCredentials({
          name: result.account.displayName,
          identifier: result.account.workerId || result.account.email || result.account.phone,
          workerId: result.account.workerId,
          phone: result.account.phone,
          password: result.temporaryPassword,
          emailNotification: result.emailNotification,
        })
        setShowTemporaryPassword(false)
        setNotice(`Application approved and account created for ${result.account.displayName}. Share the temporary sign-in details directly with them.`)
      } else {
        setNotice('Membership application rejected.')
      }
      setReloadToken((value) => value + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusyId('')
    }
  }

  async function copyCredentials() {
    if (!credentials) return
    try {
      await navigator.clipboard.writeText(
        `Daystar Connect login: ${credentials.identifier}${credentials.workerId ? `\nWorker ID: ${credentials.workerId}` : ''}\nTemporary password: ${credentials.password}`,
      )
      setCredentialNotice('Temporary sign-in details copied. Share them privately with the member.')
    } catch {
      setCredentialNotice('Copy is unavailable in this browser. Select and copy the sign-in details below.')
    }
  }

  async function copyApplicationLink() {
    try {
      await navigator.clipboard.writeText(applicationUrl)
      setApplicationLinkNotice('Membership application link copied. Share it with prospective members.')
    } catch {
      setApplicationLinkNotice('Automatic copying is unavailable. Select the application link to copy it manually.')
    }
  }

  async function openMemberProfile(member) {
    setSelectedProfile(member)
    setProfileTab('profile')
    setProfileEditing(false)
    setActivityPage(1)
    setMemberDetails(null)
    setMemberDetailsError('')
    setMemberDetailsLoading(true)
    try {
      const details = await fetchAdminMemberDetails(member.id, accessToken)
      setMemberDetails(details)
    } catch (error) {
      setMemberDetailsError(error.message)
    } finally {
      setMemberDetailsLoading(false)
    }
  }

  async function refreshSelectedProfile() {
    if (!selectedProfile) return
    setMemberDetailsLoading(true)
    setMemberDetailsError('')
    try {
      setMemberDetails(await fetchAdminMemberDetails(selectedProfile.id, accessToken))
      setReloadToken((token) => token + 1)
    } catch (error) {
      setMemberDetailsError(error.message)
    } finally {
      setMemberDetailsLoading(false)
    }
  }

  function updateSelectedProfileRole(role) {
    setSelectedProfile((current) => current ? { ...current, role } : current)
    setMembers((current) => current.map((item) =>
      item.id === selectedProfile?.id ? { ...item, role } : item,
    ))
  }

  function closeMemberProfile() {
    setSelectedProfile(null)
    setMemberDetails(null)
    setProfileEditing(false)
  }

  async function loadActivityPage(nextPage) {
    if (!selectedProfile) return
    setMemberDetailsLoading(true)
    setMemberDetailsError('')
    try {
      const details = await fetchAdminMemberDetails(selectedProfile.id, accessToken, {
        activityPage: nextPage,
        activityLimit: 10,
      })
      setMemberDetails(details)
      setActivityPage(nextPage)
    } catch (error) {
      setMemberDetailsError(error.message)
    } finally {
      setMemberDetailsLoading(false)
    }
  }

  async function saveMemberDetails(event) {
    event.preventDefault()
    if (!selectedProfile) return
    const form = new FormData(event.currentTarget)
    setBusyId(selectedProfile.id)
    setActionError('')
    setNotice('')
    try {
      const details = await updateAdminMemberDetails(selectedProfile.id, Object.fromEntries(form.entries()), accessToken)
      setMemberDetails((current) => ({ ...current, submission: details.submission }))
      setMembers((current) => current.map((item) => item.id === selectedProfile.id
        ? {
            ...item,
            displayName: details.submission?.fullName || item.displayName,
            phone: details.submission?.smsPhone || item.phone,
            email: details.submission?.email || item.email,
            birthDate: details.submission?.birthDate || item.birthDate,
          }
        : item))
      setSelectedProfile((current) => current ? {
        ...current,
        displayName: details.submission?.fullName || current.displayName,
        phone: details.submission?.smsPhone || current.phone,
        email: details.submission?.email || current.email,
        birthDate: details.submission?.birthDate || current.birthDate,
      } : current)
      setProfileEditing(false)
      setNotice(`Profile details updated for ${details.submission?.fullName || selectedProfile.displayName}.`)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusyId('')
    }
  }

  function handleRegistrationTabKeyDown(event) {
    const currentIndex = registrationMethods.indexOf(registrationMethod)
    let nextIndex = currentIndex
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % registrationMethods.length
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + registrationMethods.length) % registrationMethods.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = registrationMethods.length - 1
    else return

    event.preventDefault()
    const nextMethod = registrationMethods[nextIndex]
    setRegistrationMethod(nextMethod)
    event.currentTarget.querySelector(`[data-registration-tab="${nextMethod}"]`)?.focus()
  }

  async function importGoogleMembers(dryRun) {
    setImportBusy(true)
    setActionError('')
    setNotice('')
    setImportResults(null)
    setCredentials(null)
    try {
      const result = await importGoogleSheetMembers(dryRun, accessToken)
      const rows = result.report.map((item, index) => ({
        rowNumber: index + 2,
        status: item.status === 'created' ? 'created' : 'failed',
        member: {
          displayName: item.name,
          email: item.email || '',
          phone: item.phone || '',
        },
        temporaryPassword: item.temporaryPassword || '',
        error: item.status === 'existing'
          ? 'Account already exists; departments and profile details were updated.'
          : item.status === 'would_create'
            ? `Would create worker/member account and assign: ${item.departments.join(', ') || 'no department'}.`
            : '',
      }))
      setImportResults({
        createdCount: result.createdCount,
        failedCount: result.total - result.createdCount,
        results: rows,
      })
      setCredentials(null)
      setNotice(dryRun
        ? `Google Sheet preview: ${result.wouldCreateCount} would be created and ${result.existingCount} already exist.`
        : `Google Sheet import complete: ${result.createdCount} created and ${result.existingCount} already existed.`)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setImportBusy(false)
    }
  }

  async function importMembers(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const file = csvFile
    setImportBusy(true)
    setActionError('')
    setNotice('')
    setImportResults(null)
    setCredentials(null)
    try {
      if (!(file instanceof File) || file.size === 0) throw new Error('Choose a CSV file to import.')
      if (!file.name.toLowerCase().endsWith('.csv')) throw new Error('Choose a file with the .csv extension.')
      if (file.size > MAX_MEMBER_IMPORT_BYTES) throw new Error('CSV files must be 64 KB or smaller.')
      const membersToImport = parseMemberCsv(await file.text())
      const result = await importAdminMembers(membersToImport, accessToken)
      setImportResults(result)
      if (result.createdCount > 0) {
        setNotice(`Created ${result.createdCount} member account${result.createdCount === 1 ? '' : 's'}. Download and share each temporary sign-in securely.`)
      }
      if (result.failedCount > 0) {
        setActionError(`${result.failedCount} CSV row${result.failedCount === 1 ? '' : 's'} failed or were not attempted. Review the import report below.`)
      }
      if (result.createdCount === 0 && result.failedCount === 0) {
        setNotice('The CSV import completed with no member rows.')
      }
      formElement.reset()
      setCsvFile(null)
      setReloadToken((value) => value + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setImportBusy(false)
    }
  }

  function downloadImportCredentials() {
    if (!importResults) return
    const createdMembers = importResults.results.filter((row) => row.status === 'created')
    if (!createdMembers.length) return
    downloadCsv('daystar-member-sign-in-details.csv', [
      ['displayName', 'workerId', 'email', 'phone', 'temporaryPassword'],
      ...createdMembers.map(({ member, temporaryPassword }) => [
        member.displayName,
        member.workerId || '',
        member.email || '',
        member.phone || '',
        temporaryPassword,
      ]),
    ])
    setCredentialNotice('Temporary sign-in CSV downloaded. Keep it private and share each account directly with its member.')
  }

  async function sendBirthdaySms(member) {
    if (!member || birthdaySmsBusyId) return
    setBirthdaySmsBusyId(member.id)
    setActionError('')
    setNotice('')
    try {
      await sendMemberBirthdaySms(member.id, accessToken)
      setNotice(`BulkSMS Nigeria accepted the birthday SMS for ${member.displayName}.`)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBirthdaySmsBusyId('')
      setBirthdaySmsConfirmMember(null)
    }
  }

  async function saveMember(event, member) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const selectedRole = form.get('role')
    const departmentId = form.get('departmentId')
    if (selectedRole === 'worker' && member.role !== 'worker' && !departmentId) {
      setActionError('Choose a department for this worker before saving.')
      return
    }
    setBusyId(member.id)
    setActionError('')
    setNotice('')
    let profileSaved = false
    try {
      const result = await updateAdminMember(member.id, {
        displayName: form.get('displayName'),
        phone: form.get('phone') || null,
        role: selectedRole,
        status: form.get('status'),
        birthDate: form.get('birthDate') || null,
      }, accessToken)
      profileSaved = true
      setMembers((current) => current.map((item) => item.id === member.id ? result.member : item))
      if (result.temporaryPassword) {
        setCredentials({
          name: result.member.displayName,
          identifier: result.member.workerId || result.member.email || result.member.phone,
          workerId: result.member.workerId,
          phone: result.member.phone,
          password: result.temporaryPassword,
          emailNotification: result.emailNotification,
        })
        setShowTemporaryPassword(false)
      }

      let affiliationNotice = ''
      if (selectedRole === 'worker' && departmentId) {
        const department = departments.find((item) => item.id === departmentId)
        const request = await requestDepartmentAffiliation(departmentId, member.id, accessToken)
        affiliationNotice = request.alreadyPending
          ? `The request for ${department?.name || 'the department'} is already awaiting its Head’s review.`
          : `A request to join ${department?.name || 'the department'} has been sent to its Head for approval.`
      }

      if (result.temporaryPassword) {
        setNotice(`${result.member.displayName} is now a worker. Share the new worker ID and temporary password privately.${affiliationNotice ? ` ${affiliationNotice}` : ''}`)
      } else {
        setNotice(`Saved changes for ${result.member.displayName}.${affiliationNotice ? ` ${affiliationNotice}` : ''}`)
      }
      setRoleSelections((current) => ({ ...current, [member.id]: result.member.role }))
      setDepartmentSelections((current) => ({ ...current, [member.id]: '' }))
    } catch (error) {
      setActionError(profileSaved
        ? `The profile was saved, but the department request was not sent: ${error.message}`
        : error.message)
    } finally {
      setBusyId('')
    }
  }

  return (
    <section className="admin-feature">
      <header className="admin-feature-header">
        <div>
          <span className="eyebrow">PARISH DIRECTORY</span>
          <h1>Members</h1>
          <p>Find a member, review their contact details, and manage their profile, password, and lock PIN.</p>
        </div>
        <span className="admin-feature-count">{visibleMembers.length} shown</span>
      </header>

      <section className="admin-registration-section" aria-label="Member registration methods">
        <div
          className="admin-registration-tabs"
          role="tablist"
          aria-label="Choose a member registration method"
          onKeyDown={handleRegistrationTabKeyDown}
        >
          <button
            className={`admin-registration-tab${registrationMethod === 'create' ? ' is-active' : ''}`}
            type="button"
            id="registration-tab-create"
            role="tab"
            aria-selected={registrationMethod === 'create'}
            aria-controls="registration-panel-create"
            tabIndex={registrationMethod === 'create' ? 0 : -1}
            data-registration-tab="create"
            onClick={() => setRegistrationMethod('create')}
          >
            Create account
          </button>
          <button
            className={`admin-registration-tab${registrationMethod === 'application' ? ' is-active' : ''}`}
            type="button"
            id="registration-tab-application"
            role="tab"
            aria-selected={registrationMethod === 'application'}
            aria-controls="registration-panel-application"
            tabIndex={registrationMethod === 'application' ? 0 : -1}
            data-registration-tab="application"
            onClick={() => setRegistrationMethod('application')}
          >
            Application link
          </button>
          <button
            className={`admin-registration-tab${registrationMethod === 'csv' ? ' is-active' : ''}`}
            type="button"
            id="registration-tab-csv"
            role="tab"
            aria-selected={registrationMethod === 'csv'}
            aria-controls="registration-panel-csv"
            tabIndex={registrationMethod === 'csv' ? 0 : -1}
            data-registration-tab="csv"
            onClick={() => setRegistrationMethod('csv')}
          >
            CSV import
          </button>
        </div>

        <section
          className="admin-form-card admin-registration-panel"
          id="registration-panel-create"
          role="tabpanel"
          aria-labelledby="registration-tab-create"
          tabIndex={0}
          aria-label="Create a member account"
          hidden={registrationMethod !== 'create'}
        >
            <h2>Create a member account</h2>
            <p className="admin-muted">New accounts receive a temporary password and must change it at first sign-in. Worker accounts also receive a stable Daystar ID for sign-in.</p>
            <form className="admin-form-grid admin-member-create-form" onSubmit={addMember}>
              <label className="admin-field">
                <span>Full name</span>
                <input name="displayName" required minLength={2} maxLength={80} />
              </label>
              <label className="admin-field">
                <span>Email address</span>
                <input name="email" type="email" maxLength={254} />
              </label>
              <label className="admin-field">
                <span>Phone number (international)</span>
                <input name="phone" type="tel" placeholder="+234…" maxLength={24} />
              </label>
              <label className="admin-field">
                <span>Account role</span>
                <SearchableSelect
                  ariaLabel="Account role"
                  name="role"
                  defaultValue="member"
                  options={accountRoleOptions}
                />
              </label>
              <button className="button button-primary" disabled={createBusy} type="submit">
                {createBusy ? 'Creating account…' : 'Create account'}
              </button>
            </form>
        </section>

        <section
          className="admin-application-link-card admin-registration-panel"
          id="registration-panel-application"
          role="tabpanel"
          aria-labelledby="registration-tab-application"
          tabIndex={0}
          aria-label="Share the membership application"
          hidden={registrationMethod !== 'application'}
        >
            <div>
              <h2>Share the membership application</h2>
              <p>Send this link to people who want to join. Their details go to the admin review queue; no account is created until approved.</p>
              <a href={applicationUrl} target="_blank" rel="noopener noreferrer">{applicationUrl}</a>
            </div>
            <button className="button button-outline" onClick={copyApplicationLink} type="button">Copy application link</button>
        </section>

        <section
          className="admin-form-card admin-registration-panel"
          id="registration-panel-csv"
          role="tabpanel"
          aria-labelledby="registration-tab-csv"
          tabIndex={0}
          aria-label="Import members from CSV"
          hidden={registrationMethod !== 'csv'}
        >
            <h2>Import members from CSV</h2>
            <p className="admin-muted">Use columns <code>displayName,email,phone,role</code>. Each row needs a full name and an email or international phone. Role is optional and defaults to member; import up to 50 accounts (64 KB) at a time.</p>
            <form className="admin-csv-import-form" onSubmit={importMembers}>
              <div className="admin-field">
                <span>Member CSV file</span>
                <FileDropzone
                  file={csvFile}
                  onChange={(file) => {
                    setCsvFile(file)
                    setImportResults(null)
                  }}
                  accept=".csv,text/csv"
                  label="member CSV file"
                  invalidMessage="Choose a .csv file."
                  disabled={importBusy}
                />
              </div>
              <div className="admin-csv-import-actions">
                <button className="button button-primary" disabled={importBusy} type="submit">
                  {importBusy ? 'Importing members…' : 'Import CSV'}
                </button>
                <button className="button button-outline" disabled={importBusy} type="button" onClick={() => importGoogleMembers(true)}>
                  Preview Google Sheet
                </button>
                <button className="button button-outline" disabled={importBusy} type="button" onClick={() => importGoogleMembers(false)}>
                  Import Google Sheet
                </button>
                <button
                  className="button button-outline"
                  onClick={() => downloadCsv('daystar-member-import-template.csv', [['displayName', 'email', 'phone', 'role']])}
                  type="button"
                >
                  Download CSV template
                </button>
              </div>
            </form>
            {importResults && (
              <section className="admin-import-results" aria-label="Member CSV import report">
                <header>
                  <h3>Import report</h3>
                  <span>{importResults.createdCount} created · {importResults.failedCount} failed or skipped</span>
                </header>
                {importResults.createdCount > 0 && (
                  <div className="admin-import-credentials">
                    <p>Temporary passwords are available only in the downloaded sign-in CSV. Share each one privately with its member.</p>
                    <button className="button button-outline" onClick={downloadImportCredentials} type="button">Download temporary sign-in details</button>
                  </div>
                )}
                <ul>
                  {importResults.results.map((row, index) => (
                    <li className={row.status === 'created' ? 'is-created' : 'is-failed'} key={`${row.rowNumber}-${row.status}-${index}`}>
                      <strong>CSV row {row.rowNumber}{row.member ? ` · ${row.member.displayName}` : ''}</strong>
                      <span>{row.status === 'created'
                        ? `Account created for ${row.member.email || row.member.phone}.${row.emailNotification?.sent === false ? ' Welcome email was not sent; share the account details privately.' : ''}`
                        : row.error}</span>
                      {row.status === 'created' && row.member?.phone && (
                        <a
                          className="button button-whatsapp"
                          href={getWhatsAppLink(
                            row.member.phone,
                            `Hello ${row.member.displayName}, welcome to RCCG Daystar Parish.\n\nUsername: ${row.member.email || row.member.phone}\nTemporary password: ${row.temporaryPassword}\nLogin: ${window.location.origin}/app/signin\n\nPlease change your password after your first sign-in.`,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Send WhatsApp credentials
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
            </section>
          )}
        </section>
      </section>

      {credentials && (
        <section className="admin-credentials-card" aria-label="Temporary member sign-in details">
          <div>
            <h2>Share these details privately</h2>
            <p>{credentials.name} · Login: <strong>{credentials.identifier}</strong></p>
            {credentials.workerId && <p>Worker ID: <code>{credentials.workerId}</code></p>}
            <p>
              Temporary password:{' '}
              <code>{showTemporaryPassword ? credentials.password : '••••••••••••'}</code>
              <button
                className="admin-credential-toggle"
                type="button"
                aria-label={showTemporaryPassword ? 'Hide temporary password' : 'Show temporary password'}
                aria-pressed={showTemporaryPassword}
                onClick={() => setShowTemporaryPassword((visible) => !visible)}
              >
                <Icon name={showTemporaryPassword ? 'eye-off' : 'eye'} size={16} />
              </button>
            </p>
            {credentials.emailNotification?.sent === false && (
              <small className="admin-email-warning">
                Welcome email not sent. {credentials.emailNotification.reason === 'email_not_configured'
                  ? 'Configure RESEND_API_KEY and RESEND_FROM_EMAIL.'
                  : credentials.emailNotification.reason === 'email_not_available'
                    ? 'No email address is on file.'
                    : 'Share the sign-in details directly and privately.'}
              </small>
            )}
          </div>
          <div className="admin-credentials-actions">
            <button className="button button-outline" onClick={copyCredentials} type="button">Copy details</button>
            {whatsAppLink
              ? <>
                <a className="button button-whatsapp" href={whatsAppLink} target="_blank" rel="noopener noreferrer">Send via WhatsApp</a>
                <small className="admin-whatsapp-note">WhatsApp opens a message for you to review and send.</small>
              </>
              : <span className="admin-whatsapp-unavailable">No WhatsApp number is on file.</span>}
          </div>
        </section>
      )}

      <section className="admin-form-card">
        <header className="admin-department-heading">
          <div><h2>Membership applications</h2><p>Approve an application to create an account, or reject it without issuing access.</p></div>
          <span className="admin-feature-count">{applications.length} awaiting review</span>
        </header>
        {applicationError && <button className="text-link" onClick={() => setReloadToken((value) => value + 1)} type="button">Retry loading applications</button>}
        {!applicationError && applications.length === 0 && (
          <p className="admin-muted">There are no membership applications awaiting review.</p>
        )}
        <div className="admin-application-list">
          {applications.map((application) => (
            <article className="admin-application-card" key={application.id}>
              <div>
                <h3>{application.display_name}</h3>
                <p>{application.email || 'No email'} <span>·</span> {application.phone || 'No phone'}</p>
                {application.message && <p className="admin-application-message">{application.message}</p>}
                <time>{new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(application.created_at))}</time>
              </div>
              <form className="admin-application-actions" onSubmit={(event) => reviewApplication(event, application, 'approve')}>
                <label className="admin-field">
                  <span>Account role</span>
                  <SearchableSelect
                    ariaLabel="Account role"
                    name="role"
                    defaultValue="member"
                    options={accountRoleOptions}
                  />
                </label>
                <button className="button button-primary" disabled={busyId === application.id} type="submit">
                  {busyId === application.id ? 'Processing…' : 'Approve & create account'}
                </button>
                <button
                  className="admin-remove-button"
                  disabled={busyId === application.id}
                  onClick={(event) => reviewApplication(event, application, 'reject')}
                  type="button"
                >
                  Reject
                </button>
              </form>
            </article>
          ))}
        </div>
      </section>

      <form className="admin-search-form" onSubmit={(event) => {
        event.preventDefault()
        setQuery(search.trim())
      }}>
        <label className="admin-field admin-search-field">
          <span>Search all accounts</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, email, phone, or worker ID"
            maxLength={80}
          />
        </label>
        <button className="button button-primary" type="submit">Search</button>
      </form>

      <div className="admin-member-tabs" role="group" aria-label="Filter directory by account type">
        <button
          className={`admin-member-tab${accountType === 'all' ? ' is-active' : ''}`}
          type="button"
          aria-pressed={accountType === 'all'}
          onClick={() => setAccountType('all')}
        >
          <span className="admin-member-tab-count">{members.length}</span>
          <span>All members</span>
        </button>
        <button
          className={`admin-member-tab${accountType === 'members' ? ' is-active' : ''}`}
          type="button"
          aria-pressed={accountType === 'members'}
          onClick={() => setAccountType('members')}
        >
          <span className="admin-member-tab-count">{memberAccounts.length}</span>
          <span>Members</span>
        </button>
        <button
          className={`admin-member-tab${accountType === 'workers' ? ' is-active' : ''}`}
          type="button"
          aria-pressed={accountType === 'workers'}
          onClick={() => setAccountType('workers')}
        >
          <span className="admin-member-tab-count">{workerAccounts.length}</span>
          <span>Workers</span>
        </button>
        <button
          className={`admin-member-tab${accountType === 'pastoral-team' ? ' is-active' : ''}`}
          type="button"
          aria-pressed={accountType === 'pastoral-team'}
          onClick={() => setAccountType('pastoral-team')}
        >
          <span className="admin-member-tab-count">{pastoralTeamAccounts.length}</span>
          <span>Pastoral team</span>
        </button>
      </div>

      {loadError && <div className="admin-retry-row">
        <button className="text-link" onClick={() => setReloadToken((value) => value + 1)}>Retry loading members</button>
      </div>}
      {loading ? <p className="dashboard-loading" role="status">Loading member directory…</p> : null}
      {!loading && !loadError && visibleMembers.length === 0 && (
        <IllustratedEmptyState
          icon="community"
          title={accountType === 'workers'
            ? 'No workers found'
            : accountType === 'pastoral-team'
              ? 'No pastoral team accounts found'
              : accountType === 'all'
                ? 'No accounts found'
                : 'No members found'}
          description={accountType === 'workers'
            ? 'Try a different name, email, phone number, or worker ID.'
            : accountType === 'pastoral-team'
              ? 'Try a different pastoral team name.'
              : accountType === 'all'
                ? 'Try a different name, email, phone number, or worker ID.'
                : 'Try a different member name, email, or phone number.'}
        />
      )}

      <div className="admin-member-list">
        {visibleMembers.map((member) => {
          const protectedAccount = member.role === 'admin' || member.id === user.id
          const selectedRole = roleSelections[member.id] ?? member.role
          const birthdayDaysUntil = getDaysUntilBirthday(member.birthDate)
          const birthdayLabel = birthdayDaysUntil === null
            ? ''
            : birthdayDaysUntil === 0
              ? 'Birthday today'
              : `In ${birthdayDaysUntil} day${birthdayDaysUntil === 1 ? '' : 's'}`
          const whatsappLink = getWhatsAppLink(
            member.phone,
            `Hello ${cleanDisplayName(member.displayName)}, welcome to RCCG Daystar Parish.\n\nUsername: ${member.email || member.phone || member.workerId || 'Daystar member'}${member.workerId ? `\nWorker ID: ${member.workerId}` : ''}\nLogin: ${window.location.origin}/app/signin\n\nIf you do not yet have a temporary password, please contact the parish administration securely.`,
          )
          const callLink = getCallLink(member.phone)
          return (
            <details className="admin-member-card" key={member.id}>
              <summary
                className="admin-member-summary"
                onClick={(event) => {
                  event.preventDefault()
                  openMemberProfile(member)
                }}
              >
                <div className="admin-member-details">
                  <span className="admin-member-avatar">
                    {member.avatarUrl
                      ? <img src={member.avatarUrl} alt="" />
                      : cleanDisplayName(member.displayName)?.[0]?.toUpperCase() || 'M'}
                  </span>
                  <div>
                    <h2>{cleanDisplayName(member.displayName)}</h2>
                    <p>{member.email || 'No email on file'} <span>·</span> {member.phone || 'No phone on file'}</p>
                    {member.workerId && <p className="admin-worker-id">Worker ID <code>{member.workerId}</code></p>}
                    <span className={`admin-status-pill admin-status-${member.status}`}>{member.status}</span>
                    <span
                      className={`admin-member-presence${member.isOnline ? ' is-online' : ' is-offline'}`}
                      aria-label={member.isOnline ? 'Online now' : 'Offline'}
                    >
                      <span aria-hidden="true" />
                      {member.isOnline
                        ? 'Online now'
                        : member.lastSeenAt
                          ? `Offline · last seen ${formatActivityTime(member.lastSeenAt)}`
                          : 'Offline · never seen'}
                    </span>
                  </div>
                </div>
                <div className="admin-member-summary-actions">
                  {member.birthDate && birthdayLabel && (
                    <span className={`admin-member-birthday${birthdayDaysUntil === 0 ? ' is-today' : ''}`}>
                      <strong>{birthdayLabel}</strong>
                      <small>{formatBirthdayDate(member.birthDate)}</small>
                    </span>
                  )}
                  <span className="admin-member-manage-label">{protectedAccount ? 'View profile' : 'Manage profile'}</span>
                </div>
              </summary>
              <div className="admin-member-contact-actions" aria-label={`Contact ${cleanDisplayName(member.displayName)}`}>
                {whatsappLink ? (
                  <a
                    className="button button-whatsapp"
                    href={whatsappLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp
                  </a>
                ) : (
                  <button className="button button-whatsapp" disabled type="button">WhatsApp unavailable</button>
                )}
                {callLink ? (
                  <a className="button button-outline" href={callLink}>Call</a>
                ) : (
                  <button className="button button-outline" disabled type="button">Call unavailable</button>
                )}
                {member.birthDate && member.phone && member.status === 'active' && ['member', 'worker'].includes(member.role) && (
                  <button
                    className="button button-outline"
                    disabled={birthdaySmsBusyId === member.id}
                    onClick={() => {
                      setActionError('')
                      setNotice('')
                      setBirthdaySmsConfirmMember(member)
                    }}
                    type="button"
                  >
                    {birthdaySmsBusyId === member.id ? 'Sending SMS…' : 'Send birthday SMS'}
                  </button>
                )}
                <small>WhatsApp opens a message draft; call opens your device’s dialer. Birthday SMS requires the member’s opt-in.</small>
              </div>
              {protectedAccount ? (
                <p className="admin-protected-note">
                  {member.role === 'admin' ? 'Senior pastor profile is protected.' : 'Your own profile cannot be changed here.'}
                </p>
              ) : (
                <>
                <form className="admin-member-edit" onSubmit={(event) => saveMember(event, member)}>
                  <label className="admin-field">
                    <span>Display name</span>
                    <input name="displayName" required minLength={2} maxLength={80} defaultValue={cleanDisplayName(member.displayName)} />
                  </label>
                  <label className="admin-field">
                    <span>Phone number</span>
                    <input
                      name="phone"
                      type="tel"
                      maxLength={24}
                      autoComplete="tel"
                      placeholder="+234…"
                      defaultValue={member.phone || ''}
                    />
                  </label>
                  <label className="admin-field">
                    <span>Account role</span>
                    <SearchableSelect
                      ariaLabel={`Role for ${member.displayName}`}
                      name="role"
                      value={selectedRole}
                      onChange={(role) => {
                        setRoleSelections((current) => ({ ...current, [member.id]: role }))
                        if (role !== 'worker') {
                          setDepartmentSelections((current) => ({ ...current, [member.id]: '' }))
                        }
                      }}
                      options={accountRoleOptions}
                    />
                  </label>
                  {selectedRole === 'worker' && (
                    <label className="admin-field">
                      <span>Department affiliation</span>
                      <SearchableSelect
                        ariaLabel={`Department affiliation for ${member.displayName}`}
                        name="departmentId"
                        value={departmentSelections[member.id] || ''}
                        onChange={(departmentId) => setDepartmentSelections((current) => ({
                          ...current,
                          [member.id]: departmentId,
                        }))}
                        placeholder="Choose a department"
                        options={[
                          { value: '', label: 'Choose a department', disabled: true },
                          ...departments.map((department) => ({
                            value: department.id,
                            label: department.name,
                          })),
                        ]}
                        disabled={Boolean(departmentLoadError) || departments.length === 0}
                      />
                      {departmentLoadError
                        ? <small className="admin-field-help">Departments could not be loaded. Retry the page before saving.</small>
                        : departments.length === 0
                          ? <small className="admin-field-help">Create a department first. A department Head will review the affiliation.</small>
                          : <small className="admin-field-help">The department Head must approve this affiliation.</small>}
                    </label>
                  )}
                  <label className="admin-field">
                    <span>Status</span>
                    <SearchableSelect
                      ariaLabel={`Status for ${member.displayName}`}
                      name="status"
                      defaultValue={member.status}
                      options={[
                        { value: 'active', label: 'Active' },
                        { value: 'suspended', label: 'Suspended' },
                      ]}
                    />
                  </label>
                  <label className="admin-field">
                    <span>Birthday (private)</span>
                    <input
                      name="birthDate"
                      type="date"
                      max={new Date().toISOString().slice(0, 10)}
                      defaultValue={member.birthDate || ''}
                    />
                  </label>
                  <button className="button button-primary" disabled={busyId === member.id} type="submit">
                    {busyId === member.id ? 'Saving…' : 'Save profile'}
                  </button>
                </form>
                </>
              )}
            </details>
          )
        })}
      </div>
      {selectedProfile && (
        <div className="admin-member-profile-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeMemberProfile()
        }}>
          <section className="admin-member-profile-modal" role="dialog" aria-modal="true" aria-labelledby="member-profile-title">
            <header className="admin-member-profile-header">
              <div className="admin-member-profile-person">
                <span className="admin-member-profile-avatar">
                  {selectedProfile.avatarUrl
                    ? <img src={selectedProfile.avatarUrl} alt="" />
                    : cleanDisplayName(selectedProfile.displayName)?.[0]?.toUpperCase() || 'M'}
                </span>
                <div>
                  <p className="admin-member-profile-kicker">
                    {selectedProfile.role === 'admin'
                      ? 'Senior pastor profile'
                      : selectedProfile.role === 'worker'
                      ? 'Worker profile'
                      : selectedProfile.role === 'pastoral_team'
                        ? 'Pastoral team profile'
                        : 'Member profile'}
                  </p>
                  <h2 id="member-profile-title">{cleanDisplayName(selectedProfile.displayName)}</h2>
                  <p>{selectedProfile.workerId ? `Worker ID · ${selectedProfile.workerId}` : 'Daystar member'}</p>
                  {(() => {
                    const activeSession = getActiveSession(memberDetails?.activitySessions)
                    return activeSession
                      ? <p className="admin-member-profile-active"><span /> Active now · {activeSession.current_page || 'Using the app'} · seen {formatActivityTime(activeSession.last_seen_at)}</p>
                      : <p className="admin-member-profile-status">Offline · last seen {memberDetails?.activitySessions?.[0]?.last_seen_at ? formatActivityTime(memberDetails.activitySessions[0].last_seen_at) : 'not recorded'}</p>
                  })()}
                </div>
              </div>
              <div className="admin-member-profile-header-actions">
                <div className="admin-profile-completion" aria-label={`${getProfileCompletion(selectedProfile, memberDetails?.submission)}% profile complete`}>
                  <span>{getProfileCompletion(selectedProfile, memberDetails?.submission)}%</span>
                  <small>Complete</small>
                </div>
                <button className="admin-member-profile-close" type="button" aria-label="Close profile" onClick={closeMemberProfile}>×</button>
              </div>
            </header>

            <nav className="admin-member-profile-tabs" aria-label="Member profile sections">
              <button className={profileTab === 'profile' ? 'is-active' : ''} type="button" onClick={() => setProfileTab('profile')}>Profile</button>
              {selectedProfile.role === 'worker' && (
                <>
                  <button className={profileTab === 'department' ? 'is-active' : ''} type="button" onClick={() => setProfileTab('department')}>Department</button>
                  <button className={profileTab === 'reports' ? 'is-active' : ''} type="button" onClick={() => setProfileTab('reports')}>Reports</button>
                </>
              )}
              <button className={profileTab === 'track' ? 'is-active' : ''} type="button" onClick={() => setProfileTab('track')}>Track log</button>
              <button className={profileTab === 'prayer' ? 'is-active' : ''} type="button" onClick={() => setProfileTab('prayer')}>Prayer requests</button>
            </nav>

            <div className="admin-member-profile-body">
              {memberDetailsLoading ? <p className="dashboard-loading" role="status">Loading member profile…</p> : null}
              {memberDetailsError && <p className="admin-message admin-message-error">{memberDetailsError}</p>}

              {profileTab === 'profile' && (
                <>
                  {!memberDetailsLoading && (
                    <>
                      <div className="admin-member-profile-section-heading">
                        <div>
                          <h3>Profile information</h3>
                          <p>Structured member registration details</p>
                        </div>
                        <button
                          className="button button-outline"
                          type="button"
                          onClick={() => setProfileEditing((editing) => !editing)}
                        >
                          {profileEditing ? 'Cancel edit' : 'Edit profile'}
                        </button>
                      </div>
                      {!profileEditing ? (
                        <div className="admin-member-profile-fields">
                          {[
                            ['Username / email', selectedProfile.email || 'Not provided'],
                            ['Phone number', selectedProfile.phone || 'Not provided'],
                            ['Full name', memberDetails?.submission?.fullName || selectedProfile.displayName],
                            ['Gender', memberDetails?.submission?.gender || 'Not provided'],
                            ['Birth date', memberDetails?.submission?.birthDate || selectedProfile.birthDate || 'Not provided'],
                            ['Occupation', memberDetails?.submission?.occupation || 'Not provided'],
                            ['Marital status', memberDetails?.submission?.maritalStatus || 'Not provided'],
                            ['Address', memberDetails?.submission?.residentialAddress || 'Not provided'],
                            ['Emergency contact', memberDetails?.submission?.emergencyContact || 'Not provided'],
                            ['Qualifications', memberDetails?.submission?.qualifications || 'Not provided'],
                            ['Spiritual milestones', memberDetails?.submission?.spiritualMilestones || 'Not provided'],
                            ['Next of kin', memberDetails?.submission?.nextOfKin || 'Not provided'],
                          ].map(([label, value]) => (
                            <div className="admin-member-profile-field" key={label}>
                              <span>{label}</span>
                              <strong>{value}</strong>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <form className="admin-member-profile-edit" onSubmit={saveMemberDetails}>
                          <label className="admin-field">
                            <span>Username / email</span>
                            <input value={selectedProfile.email || ''} readOnly />
                          </label>
                          <label className="admin-field">
                            <span>Full name</span>
                            <input name="fullName" required defaultValue={memberDetails?.submission?.fullName || selectedProfile.displayName} />
                          </label>
                          <label className="admin-field">
                            <span>Phone / SMS number</span>
                            <input name="smsPhone" defaultValue={memberDetails?.submission?.smsPhone || selectedProfile.phone || ''} />
                          </label>
                          <label className="admin-field">
                            <span>Gender</span>
                            <input name="gender" defaultValue={memberDetails?.submission?.gender || ''} />
                          </label>
                          <label className="admin-field">
                            <span>Birth date</span>
                            <input name="birthDate" type="date" max={new Date().toISOString().slice(0, 10)} defaultValue={memberDetails?.submission?.birthDate || selectedProfile.birthDate || ''} />
                          </label>
                          <label className="admin-field">
                            <span>Occupation</span>
                            <input name="occupation" defaultValue={memberDetails?.submission?.occupation || ''} />
                          </label>
                          <label className="admin-field">
                            <span>Marital status</span>
                            <input name="maritalStatus" defaultValue={memberDetails?.submission?.maritalStatus || ''} />
                          </label>
                          <label className="admin-field admin-field-wide">
                            <span>Residential address</span>
                            <input name="residentialAddress" defaultValue={memberDetails?.submission?.residentialAddress || ''} />
                          </label>
                          <label className="admin-field admin-field-wide">
                            <span>Emergency contact</span>
                            <textarea name="emergencyContact" defaultValue={memberDetails?.submission?.emergencyContact || ''} />
                          </label>
                          <label className="admin-field admin-field-wide">
                            <span>Qualifications</span>
                            <textarea name="qualifications" defaultValue={memberDetails?.submission?.qualifications || ''} />
                          </label>
                          <label className="admin-field admin-field-wide">
                            <span>Spiritual milestones</span>
                            <textarea name="spiritualMilestones" defaultValue={memberDetails?.submission?.spiritualMilestones || ''} />
                          </label>
                          <label className="admin-field admin-field-wide">
                            <span>Next of kin</span>
                            <textarea name="nextOfKin" defaultValue={memberDetails?.submission?.nextOfKin || ''} />
                          </label>
                          <div className="admin-member-profile-edit-actions">
                            <button className="button button-primary" type="submit" disabled={busyId === selectedProfile.id}>
                              {busyId === selectedProfile.id ? 'Saving…' : 'Save changes'}
                            </button>
                          </div>
                        </form>
                      )}
                    </>
                  )}
                  {selectedProfile.role !== 'admin' && selectedProfile.id !== user.id && (
                    <AdminMemberCredentialControls
                      member={selectedProfile}
                      accessToken={accessToken}
                      departments={departments}
                      departmentLoadError={departmentLoadError}
                      memberships={memberDetails?.memberships}
                      onAssigned={refreshSelectedProfile}
                      onRoleChanged={updateSelectedProfileRole}
                    />
                  )}
                </>
              )}

              {profileTab === 'department' && selectedProfile.role === 'worker' && (
                <div className="admin-member-profile-content">
                  <div className="admin-member-profile-section-heading">
                    <div><h3>Department history</h3><p>Current and previous affiliations</p></div>
                  </div>
                  {memberDetails?.memberships?.length ? (
                    <div className="admin-member-history-list">
                      {memberDetails.memberships.map((membership) => (
                        <div className="admin-member-history-item" key={membership.id}>
                          <span className="admin-member-history-icon">D</span>
                          <div><strong>{membership.department?.name || 'Department'}</strong><small>{membership.position || 'Member'} · {membership.created_at ? new Date(membership.created_at).toLocaleDateString() : 'Date unavailable'}</small></div>
                        </div>
                      ))}
                    </div>
                  ) : <p className="admin-muted">No department history is available for this worker.</p>}
                </div>
              )}

              {profileTab === 'reports' && selectedProfile.role === 'worker' && (
                <div className="admin-member-profile-content">
                  <div className="admin-member-profile-section-heading">
                    <div><h3>Evangelism reports</h3><p>Recent weekly submissions</p></div>
                  </div>
                  {memberDetails?.reports?.length ? (
                    <div className="admin-member-history-list">
                      {memberDetails.reports.map((report) => (
                        <div className="admin-member-report-item" key={report.id}>
                          <div><strong>Week of {report.week_start}</strong><span className={`admin-status-pill admin-status-${report.status}`}>{report.status}</span></div>
                          <p>{report.no_activity ? 'No outreach activity reported.' : `${report.people_contacted || 0} people contacted · ${report.first_time_decisions || 0} decisions · ${report.follow_ups || 0} follow-ups`}</p>
                          {report.notes && <small>{report.notes}</small>}
                        </div>
                      ))}
                    </div>
                  ) : <p className="admin-muted">No Evangelism reports have been submitted.</p>}
                </div>
              )}

              {profileTab === 'track' && (
                <div className="admin-member-profile-content">
                  <div className="admin-member-profile-section-heading">
                    <div><h3>Activity track log</h3><p>Sign-in sessions, visited pages, duration, location, and device</p></div>
                  </div>
                  {memberDetails?.activitySessions?.length ? (
                    <>
                      <div className="admin-member-history-list">
                        {memberDetails.activitySessions.map((session) => {
                          const location = session.location || {}
                          const locationLabel = location.label === 'Precise browser location'
                            ? `${Number(location.latitude).toFixed(4)}, ${Number(location.longitude).toFixed(4)}`
                            : [location.city, location.country, location.label].filter(Boolean).join(', ') || 'Location unavailable'
                          const duration = Number(session.duration_seconds) || 0
                          const durationLabel = duration >= 3600
                            ? `${Math.floor(duration / 3600)}h ${Math.floor((duration % 3600) / 60)}m`
                            : duration >= 60
                              ? `${Math.floor(duration / 60)}m ${duration % 60}s`
                              : `${duration}s`
                          return (
                            <article className="admin-member-track-item" key={session.id}>
                              <div className="admin-member-track-top">
                                <div>
                                  <strong className={!session.ended_at && Date.now() - new Date(session.last_seen_at).getTime() < 2 * 60 * 1000 ? 'admin-member-track-active' : ''}>
                                    {!session.ended_at && Date.now() - new Date(session.last_seen_at).getTime() < 2 * 60 * 1000 ? 'Active now' : session.ended_at ? 'Signed off' : 'Inactive'}
                                  </strong>
                                  <small>{new Date(session.started_at).toLocaleString()} → {session.ended_at ? new Date(session.ended_at).toLocaleString() : 'Still active'}</small>
                                </div>
                                <span className="admin-member-track-duration">{durationLabel}</span>
                              </div>
                              <dl>
                                <div><dt>Location</dt><dd>{locationLabel}</dd></div>
                                <div><dt>Device</dt><dd>{session.device_type} · {session.browser} · {session.operating_system}</dd></div>
                                <div><dt>Last page</dt><dd>{session.current_page || 'Not recorded'}</dd></div>
                              </dl>
                              {Array.isArray(session.visited_pages) && session.visited_pages.length > 0 && (
                                <div className="admin-member-visited-pages">
                                  <span>Visited pages</span>
                                  {session.visited_pages.map((page, index) => (
                                    <span key={`${page.page}-${index}`}>{page.page} <small>{Math.max(0, Number(page.seconds) || 0)}s</small></span>
                                  ))}
                                </div>
                              )}
                            </article>
                          )
                        })}
                      </div>
                      <div className="admin-member-track-pagination">
                        <button className="button button-outline" type="button" disabled={activityPage <= 1 || memberDetailsLoading} onClick={() => loadActivityPage(activityPage - 1)}>Previous</button>
                        <span>Page {activityPage}</span>
                        <button className="button button-outline" type="button" disabled={!memberDetails?.activityHasMore || memberDetailsLoading} onClick={() => loadActivityPage(activityPage + 1)}>Next</button>
                      </div>
                    </>
                  ) : <p className="admin-muted">No activity sessions have been recorded for this member.</p>}
                </div>
              )}

              {profileTab === 'prayer' && (
                <div className="admin-member-profile-content">
                  <div className="admin-member-profile-section-heading">
                    <div><h3>Prayer requests</h3><p>{selectedProfile.role === 'worker' ? 'Requests submitted by this worker' : 'Requests submitted by this member'}</p></div>
                  </div>
                  {memberDetails?.prayerRequests?.length ? (
                    <div className="admin-member-history-list">
                      {memberDetails.prayerRequests.map((request) => (
                        <div className="admin-member-report-item" key={request.id}>
                          <div><strong>{request.is_anonymous ? 'Anonymous request' : 'Prayer request'}</strong><span className={`admin-status-pill admin-status-${request.status}`}>{request.status}</span></div>
                          <p>{request.request}</p>
                          {request.prayer_note && <small>Prayer note: {request.prayer_note}</small>}
                        </div>
                      ))}
                    </div>
                  ) : <p className="admin-muted">No prayer requests have been submitted.</p>}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
      {birthdaySmsConfirmMember && (
        <BirthdaySmsConfirmDialog
          member={birthdaySmsConfirmMember}
          busy={birthdaySmsBusyId === birthdaySmsConfirmMember.id}
          onCancel={() => setBirthdaySmsConfirmMember(null)}
          onConfirm={() => sendBirthdaySms(birthdaySmsConfirmMember)}
        />
      )}
    </section>
  )
}

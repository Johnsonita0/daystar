const apiBaseUrl = (
  import.meta.env.PROD
    ? '/api/v1'
    : import.meta.env.VITE_API_BASE_URL || '/api/v1'
).replace(/\/$/, '')

async function request(path, { method = 'GET', body, signal, accessToken } = {}) {
  const headers = {}
  if (body) headers['content-type'] = 'application/json'
  if (accessToken) headers.authorization = `Bearer ${accessToken}`

  let response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      signal,
      headers: Object.keys(headers).length ? headers : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('Unable to reach Daystar Connect. Check your connection and try again.')
  }

  const contentType = response.headers.get('content-type') || ''
  if (!contentType.toLowerCase().includes('application/json')) {
    if (!response.ok) {
      throw new Error(`The API endpoint is unavailable (HTTP ${response.status}). Check the backend deployment.`)
    }
    throw new Error('The API returned an unexpected response. Check the backend deployment.')
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error('The API returned invalid JSON. Check the backend deployment.')
  }

  if (!response.ok) {
    const error = new Error(payload.error || `Request failed with status ${response.status}.`)
    error.status = response.status
    throw error
  }

  return payload.data
}

export function signIn({ identifier, password }) {
  return request('/auth/login', {
    method: 'POST',
    body: { identifier, password },
  })
}

export function requestSignInCode(identifier) {
  return request('/auth/send-code', {
    method: 'POST',
    body: { identifier },
  })
}

export function verifySignInCode(identifier, code) {
  return request('/auth/verify-code', {
    method: 'POST',
    body: { identifier, code },
  })
}

export function submitMemberApplication(application) {
  return request('/member-applications', {
    method: 'POST',
    body: application,
  })
}

export function changeFirstPassword(newPassword, accessToken) {
  return request('/auth/change-password', {
    method: 'POST',
    body: { newPassword },
    accessToken,
  })
}

export function completePasswordSetup(token, newPassword) {
  return request('/auth/password-setup', {
    method: 'POST',
    body: { token, newPassword },
  })
}

export function fetchLockPinStatus(accessToken, { signal } = {}) {
  return request('/auth/lock-pin', { accessToken, signal })
}

export function saveLockPin(pin, currentPin, accessToken) {
  return request('/auth/lock-pin', {
    method: 'POST',
    body: { pin, ...(currentPin ? { currentPin } : {}) },
    accessToken,
  })
}

export function resetLockPin(pin, currentPassword, accessToken) {
  return request('/auth/lock-pin/reset', {
    method: 'POST',
    body: { pin, currentPassword },
    accessToken,
  })
}

export function verifyLockPin(pin, accessToken) {
  return request('/auth/lock-pin/verify', {
    method: 'POST',
    body: { pin },
    accessToken,
  })
}

export function fetchPushConfiguration({ signal } = {}) {
  return request('/push/config', { signal })
}

export function savePushSubscription(subscription, accessToken) {
  return request('/push/subscription', {
    method: 'POST',
    body: subscription,
    accessToken,
  })
}

export function removePushSubscription(endpoint, accessToken) {
  return request('/push/subscription', {
    method: 'DELETE',
    body: { endpoint },
    accessToken,
  })
}

export function sendPushTest(accessToken) {
  return request('/push/test', {
    method: 'POST',
    body: {},
    accessToken,
  })
}

export function fetchMemberFormDetails(accessToken, { signal } = {}) {
  return request('/profile/form-details', { accessToken, signal })
}

export function updateMemberFormDetails(details, accessToken) {
  return request('/profile/form-details', {
    method: 'PATCH',
    body: details,
    accessToken,
  })
}

export function fetchAppNotifications(accessToken, { signal } = {}) {
  return request('/notifications', { accessToken, signal })
}

export function markAppNotificationRead(notificationId, accessToken) {
  return request(`/notifications/${encodeURIComponent(notificationId)}`, {
    method: 'PATCH',
    accessToken,
  })
}

export function markAllAppNotificationsRead(accessToken) {
  return request('/notifications', {
    method: 'PATCH',
    accessToken,
  })
}

export function updateAccountPassword(currentPassword, newPassword, accessToken) {
  return request('/auth/update-password', {
    method: 'POST',
    body: { currentPassword, newPassword },
    accessToken,
  })
}

function imageFileDetails(file) {
  return { fileName: file.name, mimeType: file.type, size: file.size }
}

export async function uploadSignedImage(upload, file) {
  let response
  try {
    response = await fetch(upload.uploadUrl, {
      method: 'PUT',
      headers: {
        apikey: upload.publicApiKey,
        Authorization: `Bearer ${upload.publicApiKey}`,
        'Content-Type': upload.mimeType,
        'x-upsert': 'false',
      },
      body: file,
    })
  } catch {
    throw new Error('The photo could not be uploaded. Check your connection and try again.')
  }
  if (!response.ok) throw new Error(`The photo upload failed (HTTP ${response.status}).`)
}

export function createProfilePhotoUploadUrl(file, accessToken) {
  return request('/profile/photo-upload-url', {
    method: 'POST',
    body: imageFileDetails(file),
    accessToken,
  })
}

export function saveProfilePhoto(objectPath, mimeType, accessToken) {
  return request('/profile', {
    method: 'PATCH',
    body: { objectPath, mimeType },
    accessToken,
  })
}

export function saveProfileBirthday(birthDate, accessToken) {
  return request('/profile/birthday', {
    method: 'PATCH',
    body: { birthDate },
    accessToken,
  })
}

export function createBirthdayPhotoUploadUrl(file, accessToken) {
  return request('/profile/birthday-photo-upload-url', {
    method: 'POST',
    body: imageFileDetails(file),
    accessToken,
  })
}

export function saveBirthdayPhoto(objectPath, mimeType, accessToken) {
  return request('/profile/birthday-photo', {
    method: 'PATCH',
    body: { objectPath, mimeType },
    accessToken,
  })
}

export function fetchSmsPreference(accessToken, { signal } = {}) {
  return request('/profile/sms-preference', { accessToken, signal })
}

export function saveSmsPreference(smsOptIn, accessToken) {
  return request('/profile/sms-preference', {
    method: 'PATCH',
    body: { smsOptIn },
    accessToken,
  })
}

export function fetchTodayBirthdayCelebrants(accessToken, { signal } = {}) {
  return request('/birthdays/today', { accessToken, signal })
}

export function fetchUpcomingBirthdayCelebrants(accessToken, { signal } = {}) {
  return request('/birthdays/upcoming', { accessToken, signal })
}

export function fetchRealtimeConfig({ signal } = {}) {
  return request('/realtime/config', { signal })
}

export function fetchBirthdayCommunity(celebrantId, accessToken, { signal } = {}) {
  return request(`/birthdays/${encodeURIComponent(celebrantId)}/community`, { accessToken, signal })
}

export function fetchRecentBirthdayComments(accessToken, { signal } = {}) {
  return request('/birthdays/comments/recent', { accessToken, signal })
}

export function createBirthdayComment(celebrantId, content, parentCommentId, accessToken) {
  return request(`/birthdays/${encodeURIComponent(celebrantId)}/comments`, {
    method: 'POST',
    body: { content, parentCommentId },
    accessToken,
  })
}

export function updateBirthdayPostReaction(celebrantId, reaction, accessToken) {
  return request(`/birthdays/${encodeURIComponent(celebrantId)}/reactions`, {
    method: reaction ? 'PUT' : 'DELETE',
    ...(reaction ? { body: { reaction } } : {}),
    accessToken,
  })
}

export function updateBirthdayCommentReaction(celebrantId, commentId, reaction, accessToken) {
  return request(
    `/birthdays/${encodeURIComponent(celebrantId)}/comments/${encodeURIComponent(commentId)}/reactions`,
    {
      method: reaction ? 'PUT' : 'DELETE',
      ...(reaction ? { body: { reaction } } : {}),
      accessToken,
    },
  )
}

export function fetchCurrentEvangelismReport(accessToken, { signal } = {}) {
  return request('/worker/evangelism-report', { accessToken, signal })
}

export function saveCurrentEvangelismReport(report, accessToken) {
  return request('/worker/evangelism-report', { method: 'POST', body: report, accessToken })
}

export function fetchMyDepartmentWorkspaces(accessToken, { signal } = {}) {
  return request('/departments/mine', { accessToken, signal })
}

export function fetchDepartmentOperations(departmentId, menuItem, accessToken, { signal } = {}) {
  const query = new URLSearchParams({ menuItem })
  return request(`/departments/${encodeURIComponent(departmentId)}/operations?${query}`, {
    accessToken,
    signal,
  })
}

export function createDepartmentOperation(departmentId, operation, accessToken) {
  return request(`/departments/${encodeURIComponent(departmentId)}/operations`, {
    method: 'POST',
    body: operation,
    accessToken,
  })
}

export function updateDepartmentOperation(departmentId, operationId, changes, accessToken) {
  return request(`/departments/${encodeURIComponent(departmentId)}/operations/${encodeURIComponent(operationId)}`, {
    method: 'PATCH',
    body: changes,
    accessToken,
  })
}

export function deleteDepartmentOperation(departmentId, operationId, accessToken) {
  return request(`/departments/${encodeURIComponent(departmentId)}/operations/${encodeURIComponent(operationId)}`, {
    method: 'DELETE',
    accessToken,
  })
}

export function fetchPrayerRequests(accessToken, { signal } = {}) {
  return request('/prayer-requests', { accessToken, signal })
}

export function createPrayerRequest(requestText, isAnonymous, accessToken) {
  return request('/prayer-requests', {
    method: 'POST',
    body: { request: requestText, isAnonymous },
    accessToken,
  })
}

export function updatePrayerRequest(requestId, status, prayerNote, accessToken) {
  return request(`/prayer-requests/${encodeURIComponent(requestId)}`, {
    method: 'PATCH',
    body: { status, prayerNote },
    accessToken,
  })
}

export function editPrayerRequest(requestId, requestText, isAnonymous, accessToken) {
  return request(`/prayer-requests/${encodeURIComponent(requestId)}`, {
    method: 'PATCH',
    body: { request: requestText, isAnonymous },
    accessToken,
  })
}

export function deletePrayerRequest(requestId, accessToken) {
  return request(`/prayer-requests/${encodeURIComponent(requestId)}`, {
    method: 'DELETE',
    accessToken,
  })
}

export function fetchMemberGallery(accessToken, { signal } = {}) {
  return request('/profile/gallery', { accessToken, signal })
}

export function fetchOwnIdCard(accessToken, { signal } = {}) {
  return request('/profile/id-card', { accessToken, signal })
}

export function createMemberGalleryUploadUrl(file, accessToken) {
  return request('/profile/gallery/upload-url', {
    method: 'POST',
    body: imageFileDetails(file),
    accessToken,
  })
}

export function createMemberGalleryPhoto(photo, accessToken) {
  return request('/profile/gallery', { method: 'POST', body: photo, accessToken })
}

export function fetchServicePhotos(accessToken, { signal } = {}) {
  return request('/service-photos', { accessToken, signal })
}

export function fetchSavedServicePhotos(accessToken, { signal } = {}) {
  return request('/service-photos/saved', { accessToken, signal })
}

export function createServicePhotoUploadUrl(file, accessToken) {
  return request('/service-photos/upload-url', {
    method: 'POST',
    body: imageFileDetails(file),
    accessToken,
  })
}

export function publishServicePhoto(photo, accessToken) {
  return request('/service-photos', { method: 'POST', body: photo, accessToken })
}

export function updateServicePhotoSaved(photoId, isSaved, accessToken) {
  return request(`/service-photos/${encodeURIComponent(photoId)}/save`, {
    method: isSaved ? 'DELETE' : 'POST',
    accessToken,
  })
}

export function fetchSignedInUser(accessToken) {
  return request('/auth/me', { accessToken })
}

export function fetchOfferingAccounts({ signal } = {}) {
  return request('/offering/accounts', { signal })
}

export function fetchOfferingStatus({ signal } = {}) {
  return request('/offering/status', { signal })
}

export function fetchPaystackBanks(accessToken, { signal } = {}) {
  return request('/offering/banks', { accessToken, signal })
}

export function verifyOfferingAccount(bankCode, accountNumber, accessToken) {
  return request('/offering/verify-account', {
    method: 'POST',
    body: { bankCode, accountNumber },
    accessToken,
  })
}

export function fetchAdminOfferingAccounts(accessToken, { signal } = {}) {
  return request('/admin/offering/accounts', { accessToken, signal })
}

export function saveAdminOfferingAccount(account, accessToken) {
  return request('/admin/offering/accounts', {
    method: 'POST',
    body: account,
    accessToken,
  })
}

export function updateAdminOfferingAccount(accountId, changes, accessToken) {
  return request(`/admin/offering/accounts/${encodeURIComponent(accountId)}`, {
    method: 'PATCH',
    body: changes,
    accessToken,
  })
}

export function refreshSession(refreshToken) {
  return request('/auth/refresh', {
    method: 'POST',
    body: { refreshToken },
  })
}

export function signOut(accessToken) {
  return request('/auth/logout', { method: 'POST', accessToken })
}

export function startActivitySession(details, accessToken) {
  return request('/activity/session', { method: 'POST', body: details, accessToken })
}

export function heartbeatActivitySession(details, accessToken) {
  return request('/activity/session/heartbeat', { method: 'POST', body: details, accessToken })
}

export function fetchDashboard({ signal } = {}) {
  return request('/dashboard', { signal })
}

export function fetchLandingContent({ signal } = {}) {
  return request('/landing-content', { signal })
}

export function fetchAdminLandingContent(accessToken, { signal } = {}) {
  return request('/admin/landing-content', { accessToken, signal })
}

export function saveAdminLandingContent(content, accessToken) {
  return request('/admin/landing-content', {
    method: 'PUT',
    body: content,
    accessToken,
  })
}

export function createLandingMediaUploadUrl(file, accessToken) {
  return request('/admin/landing-media-upload-url', {
    method: 'POST',
    body: imageFileDetails(file),
    accessToken,
  })
}

export function submitVisitorPlan(plan) {
  return request('/visitor-plans', { method: 'POST', body: plan })
}

export function fetchAdminVisitorPlans(accessToken, { signal } = {}) {
  return request('/admin/visitor-plans', { accessToken, signal })
}

export function replyToVisitorPlan(id, reply, accessToken) {
  return request(`/admin/visitor-plans/${encodeURIComponent(id)}/reply`, {
    method: 'POST',
    body: reply,
    accessToken,
  })
}

export function updateVisitorPlanStatus(id, status, accessToken) {
  return request(`/admin/visitor-plans/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { status },
    accessToken,
  })
}

export function fetchAdvertisements({ signal } = {}) {
  return request('/advertisements', { signal })
}

export function fetchBusinesses({ search = '', category = '', signal } = {}) {
  const query = new URLSearchParams()
  if (search.trim()) query.set('search', search.trim())
  if (category && category !== 'All') query.set('category', category)
  const suffix = query.size ? `?${query.toString()}` : ''
  return request(`/businesses${suffix}`, { signal })
}

export function submitBusinessListing({ name, category, description, accessToken }) {
  return request('/business-submissions', {
    method: 'POST',
    body: { name, category, description },
    accessToken,
  })
}

export function fetchAdminDashboard(accessToken, { signal, period = 'month' } = {}) {
  return request(`/admin/dashboard?period=${encodeURIComponent(period)}`, { accessToken, signal })
}

export function fetchAdminBirthdays(accessToken, { signal } = {}) {
  return request('/admin/birthdays', { accessToken, signal })
}

export function fetchBirthdaySmsSettings(accessToken, { signal } = {}) {
  return request('/admin/birthday-sms/settings', { accessToken, signal })
}

export function saveBirthdaySmsSettings(settings, accessToken) {
  return request('/admin/birthday-sms/settings', { method: 'PUT', body: settings, accessToken })
}

export function fetchBulkSmsPreview(accessToken, { signal } = {}) {
  return request('/admin/bulk-sms', { accessToken, signal })
}

export function sendBulkSmsToMembers({
  message,
  audienceMode,
  selectedRecipientIds,
  expectedRecipientCount,
}, accessToken) {
  return request('/admin/bulk-sms', {
    method: 'POST',
    body: { message, audienceMode, selectedRecipientIds, expectedRecipientCount, confirm: true },
    accessToken,
  })
}

export function fetchSeasonalEmailPreview(accessToken, { signal } = {}) {
  return request('/admin/seasonal-email', { accessToken, signal })
}

export function sendSeasonalEmail(expectedRecipientCount, accessToken) {
  return request('/admin/seasonal-email', {
    method: 'POST',
    body: { expectedRecipientCount, confirm: true },
    accessToken,
  })
}

export function sendMemberBirthdaySms(profileId, accessToken) {
  return request(`/admin/members/${encodeURIComponent(profileId)}/birthday-sms`, {
    method: 'POST',
    accessToken,
  })
}

export function fetchAdminEvangelismReports(weekStart, accessToken, { signal } = {}) {
  const query = weekStart ? `?weekStart=${encodeURIComponent(weekStart)}` : ''
  return request(`/admin/evangelism-reports${query}`, { accessToken, signal })
}

export function reviewAdminEvangelismReport(reportId, review, accessToken) {
  return request(`/admin/evangelism-reports/${encodeURIComponent(reportId)}`, {
    method: 'PATCH',
    body: review,
    accessToken,
  })
}

export function sendWorkerReportSms(profileId, message, accessToken) {
  return request(`/admin/evangelism-reports/workers/${encodeURIComponent(profileId)}/sms`, {
    method: 'POST',
    body: { message },
    accessToken,
  })
}

export function reviewBusinessAd(id, status, accessToken) {
  return request(`/admin/business-submissions/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
    accessToken,
  })
}

export function fetchAdminMembers({ search = '', limit = 30, accessToken, signal } = {}) {
  const query = new URLSearchParams({ limit: String(limit) })
  if (search.trim()) query.set('search', search.trim())
  return request(`/admin/members?${query}`, { accessToken, signal })
}

export function fetchAdminMemberDetails(id, accessToken, { signal, activityPage = 1, activityLimit = 10 } = {}) {
  const query = new URLSearchParams({
    activityPage: String(activityPage),
    activityLimit: String(activityLimit),
  })
  return request(`/admin/members/${encodeURIComponent(id)}/details?${query}`, { accessToken, signal })
}

export function updateAdminMemberDetails(id, details, accessToken) {
  return request(`/admin/members/${encodeURIComponent(id)}/details`, {
    method: 'PATCH',
    body: details,
    accessToken,
  })
}

export function updateAdminMember(id, changes, accessToken) {
  return request(`/admin/members/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: changes,
    accessToken,
  })
}

export function setAdminMemberPassword(id, password, accessToken) {
  return request(`/admin/members/${encodeURIComponent(id)}/password`, {
    method: 'PUT',
    body: { password },
    accessToken,
  })
}

export function generateAdminMemberTemporaryPassword(id, accessToken) {
  return request(`/admin/members/${encodeURIComponent(id)}/temporary-password`, {
    method: 'POST',
    body: {},
    accessToken,
  })
}

export function setAdminMemberPin(id, pin, accessToken) {
  return request(`/admin/members/${encodeURIComponent(id)}/pin`, {
    method: 'PUT',
    body: { pin },
    accessToken,
  })
}

export function createAdminMember(member, accessToken) {
  return request('/admin/members', { method: 'POST', body: member, accessToken })
}

export function importGoogleSheetMembers(dryRun, accessToken) {
  return request('/admin/members/import-google-sheet', {
    method: 'POST',
    body: { dryRun },
    accessToken,
  })
}

export function importAdminMembers(members, accessToken) {
  return request('/admin/members/import', {
    method: 'POST',
    body: { members },
    accessToken,
  })
}

export function fetchMemberApplications(accessToken, { signal } = {}) {
  return request('/admin/member-applications', { accessToken, signal })
}

export function reviewMemberApplication(id, review, accessToken) {
  return request(`/admin/member-applications/${encodeURIComponent(id)}/review`, {
    method: 'PATCH',
    body: review,
    accessToken,
  })
}

export function fetchAdminDepartments(accessToken, { signal } = {}) {
  return request('/admin/departments', { accessToken, signal })
}

export function createAdminDepartment(department, accessToken) {
  return request('/admin/departments', { method: 'POST', body: department, accessToken })
}

export function updateAdminDepartment(departmentId, department, accessToken) {
  return request(`/admin/departments/${encodeURIComponent(departmentId)}`, {
    method: 'PATCH',
    body: department,
    accessToken,
  })
}

export function assignDepartmentMember(departmentId, profileId, position, accessToken) {
  return request(
    `/admin/departments/${encodeURIComponent(departmentId)}/members/${encodeURIComponent(profileId)}`,
    { method: 'PATCH', body: { position }, accessToken },
  )
}

export function removeDepartmentMember(departmentId, profileId, accessToken) {
  return request(
    `/admin/departments/${encodeURIComponent(departmentId)}/members/${encodeURIComponent(profileId)}`,
    { method: 'DELETE', accessToken },
  )
}

export function fetchInventory(accessToken, { signal } = {}) {
  return request('/inventory', { accessToken, signal })
}

export function createInventoryItem(item, accessToken) {
  return request('/inventory/items', { method: 'POST', body: item, accessToken })
}

export function createInventoryUpdate(update, accessToken) {
  return request('/inventory/updates', { method: 'POST', body: update, accessToken })
}

export function createInventoryRequisition(requisition, accessToken) {
  return request('/inventory/requisitions', { method: 'POST', body: requisition, accessToken })
}

export function reviewInventoryUpdate(requestId, review, accessToken) {
  return request(`/inventory/updates/${encodeURIComponent(requestId)}`, {
    method: 'PATCH',
    body: review,
    accessToken,
  })
}

export function reviewInventoryRequisition(requestId, review, accessToken) {
  return request(`/inventory/requisitions/${encodeURIComponent(requestId)}`, {
    method: 'PATCH',
    body: review,
    accessToken,
  })
}

export function fetchFinanceEntries(accessToken, { signal } = {}) {
  return request('/finance', { accessToken, signal })
}

export function createFinanceEntry(entry, accessToken) {
  return request('/finance', { method: 'POST', body: entry, accessToken })
}

export function sendFinanceReport(startDate, endDate, accessToken) {
  return request('/finance/send-report', {
    method: 'POST',
    body: { startDate, endDate },
    accessToken,
  })
}

export function requestDepartmentAffiliation(departmentId, profileId, accessToken) {
  return request(
    `/admin/departments/${encodeURIComponent(departmentId)}/affiliation-requests/${encodeURIComponent(profileId)}`,
    { method: 'POST', accessToken },
  )
}

export function fetchManagedDepartments(accessToken, { signal } = {}) {
  return request('/departments/managed', { accessToken, signal })
}

export function fetchCommunityRooms(accessToken, { signal } = {}) {
  return request('/community/rooms', { accessToken, signal })
}

export function fetchCommunityRoomMembers(roomId, { accessToken, limit = 50, offset = 0, signal } = {}) {
  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  return request(
    `/admin/community/rooms/${encodeURIComponent(roomId)}/members?${query}`,
    { accessToken, signal },
  )
}

export function fetchCommunityMessages(roomId, accessToken, { signal } = {}) {
  return request(`/community/rooms/${encodeURIComponent(roomId)}/messages`, { accessToken, signal })
}

export function sendCommunityMessage(roomId, message, accessToken) {
  return request(`/community/rooms/${encodeURIComponent(roomId)}/messages`, {
    method: 'POST',
    body: { message },
    accessToken,
  })
}

export function deleteCommunityMessage(roomId, messageId, accessToken) {
  return request(
    `/community/rooms/${encodeURIComponent(roomId)}/messages/${encodeURIComponent(messageId)}`,
    { method: 'DELETE', accessToken },
  )
}

export function updateCommunityRoomMember(roomId, profileId, shouldAdd, accessToken) {
  return request(
    `/admin/community/rooms/${encodeURIComponent(roomId)}/members/${encodeURIComponent(profileId)}`,
    { method: shouldAdd ? 'POST' : 'DELETE', accessToken },
  )
}

export function reviewDepartmentAffiliation(departmentId, requestId, decision, accessToken) {
  return request(
    `/departments/${encodeURIComponent(departmentId)}/affiliations/${encodeURIComponent(requestId)}`,
    { method: 'PATCH', body: { decision }, accessToken },
  )
}

export function updateManagedDepartmentMember(departmentId, profileId, position, accessToken) {
  return request(
    `/departments/${encodeURIComponent(departmentId)}/members/${encodeURIComponent(profileId)}`,
    { method: 'PATCH', body: { position }, accessToken },
  )
}

export function removeManagedDepartmentMember(departmentId, profileId, accessToken) {
  return request(
    `/departments/${encodeURIComponent(departmentId)}/members/${encodeURIComponent(profileId)}`,
    { method: 'DELETE', accessToken },
  )
}

export function fetchAdminAds(accessToken, { signal } = {}) {
  return request('/admin/ads', { accessToken, signal })
}

export function createAdminAd(ad, accessToken) {
  return request('/admin/ads', { method: 'POST', body: ad, accessToken })
}

export function updateAdminAdStatus(id, status, accessToken) {
  return request(`/admin/ads/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
    accessToken,
  })
}

export function fetchAdminContent(contentType, accessToken, { signal } = {}) {
  const query = contentType ? `?type=${encodeURIComponent(contentType)}` : ''
  return request(`/admin/content${query}`, { accessToken, signal })
}

export function createAdminContent(content, accessToken) {
  return request('/admin/content', { method: 'POST', body: content, accessToken })
}

export function updateAdminContent(id, content, accessToken) {
  return request(`/admin/content/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: content,
    accessToken,
  })
}

export function deleteAdminContent(id, accessToken) {
  return request(`/admin/content/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    accessToken,
  })
}

export function createSermonUploadUrl(file, mediaType, accessToken) {
  return request('/admin/sermon-upload', {
    method: 'POST',
    body: { fileName: file.name, mimeType: file.type, mediaType, size: file.size },
    accessToken,
  })
}

export function updateAdminContentStatus(id, status, accessToken) {
  return request(`/admin/content/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
    accessToken,
  })
}

export function fetchAdminLiveStream(accessToken, { signal } = {}) {
  return request('/admin/live-stream', { accessToken, signal })
}

export function updateAdminLiveStream(stream, accessToken) {
  return request('/admin/live-stream', { method: 'PATCH', body: stream, accessToken })
}

export function stopLiveStream(accessToken) {
  return request('/live-stream/stop', { method: 'POST', accessToken })
}

export function fetchPublishedContent(contentType, { signal } = {}) {
  return request(`/content?type=${encodeURIComponent(contentType)}`, { signal })
}

export function fetchLiveStream({ signal } = {}) {
  return request('/live-stream', { signal })
}

export function fetchBibleTranslations({ signal } = {}) {
  return request('/bible/translations', { signal })
}

export function fetchBiblePreference(accessToken, { signal } = {}) {
  return request('/bible/preferences', { accessToken, signal })
}

export function saveBiblePreference(defaultTranslationId, accessToken) {
  return request('/bible/preferences', {
    method: 'PUT',
    body: { defaultTranslationId },
    accessToken,
  })
}

export function fetchBibleBooks(translationId, { signal } = {}) {
  return request(`/bible/translations/${encodeURIComponent(translationId)}/books`, { signal })
}

export function fetchBibleChapters(translationId, bookId, { signal } = {}) {
  return request(
    `/bible/translations/${encodeURIComponent(translationId)}/books/${encodeURIComponent(bookId)}/chapters`,
    { signal },
  )
}

export function fetchBibleChapter(translationId, bookId, chapterId, { signal } = {}) {
  return request(
    `/bible/translations/${encodeURIComponent(translationId)}/books/${encodeURIComponent(bookId)}/chapters/${encodeURIComponent(chapterId)}`,
    { signal },
  )
}

export function fetchBibleNotes({ translationId, bookId, chapterId, accessToken, signal }) {
  const query = new URLSearchParams()
  if (translationId) query.set('translationId', translationId)
  if (bookId) query.set('bookId', bookId)
  if (chapterId) query.set('chapterId', chapterId)
  const queryString = query.toString()
  return request(`/bible/notes${queryString ? `?${queryString}` : ''}`, { accessToken, signal })
}

export function saveBibleNote(note, accessToken) {
  return request('/bible/notes', { method: 'PUT', body: note, accessToken })
}

export function deleteBibleNote({ translationId, bookId, chapterId, verseNumber, accessToken }) {
  const query = new URLSearchParams({
    translationId,
    bookId,
    chapterId,
    verseNumber: String(verseNumber),
  })
  return request(`/bible/notes?${query}`, { method: 'DELETE', accessToken })
}

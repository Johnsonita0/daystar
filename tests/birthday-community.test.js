import assert from 'node:assert/strict'
import test from 'node:test'
import { formatBirthdayTimestamp } from '../src/utils/birthdayCommunity.js'

const now = Date.parse('2026-03-10T12:00:00.000Z')

test('birthday timestamps progress from seconds through minutes, hours, and days', () => {
  assert.equal(formatBirthdayTimestamp('2026-03-10T11:59:59.000Z', now), 'Just now')
  assert.equal(formatBirthdayTimestamp('2026-03-10T11:59:50.000Z', now), '10 sec ago')
  assert.equal(formatBirthdayTimestamp('2026-03-10T11:40:00.000Z', now), '20 min ago')
  assert.equal(formatBirthdayTimestamp('2026-03-10T09:00:00.000Z', now), '3 hr ago')
  assert.equal(formatBirthdayTimestamp('2026-03-09T12:00:00.000Z', now), '1 day ago')
})

test('birthday timestamps switch to a calendar date after one week', () => {
  assert.equal(formatBirthdayTimestamp('2026-03-02T12:00:00.000Z', now), '2 Mar 2026')
  assert.equal(formatBirthdayTimestamp('not-a-date', now), 'Date unavailable')
})

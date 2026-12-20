import assert from 'node:assert/strict'
import test from 'node:test'
import { parseMemberCsv } from '../src/utils/memberCsv.js'

test('CSV member rows support quoted commas and default roles', () => {
  assert.deepEqual(
    parseMemberCsv('displayName,email,phone,role\r\n"Ada, Grace",ada@example.com,+2348012345678,worker\r\nJohn,,+2348012345679,'),
    [
      {
        rowNumber: 2,
        displayName: 'Ada, Grace',
        email: 'ada@example.com',
        phone: '+2348012345678',
        role: 'worker',
      },
      {
        rowNumber: 3,
        displayName: 'John',
        email: '',
        phone: '+2348012345679',
        role: 'member',
      },
    ],
  )
})

test('CSV member rows support pastoral team accounts', () => {
  assert.deepEqual(
    parseMemberCsv('displayName,email,phone,role\r\nPastoral Team,pastoral@example.com,+2348012345678,pastoral_team'),
    [
      {
        rowNumber: 2,
        displayName: 'Pastoral Team',
        email: 'pastoral@example.com',
        phone: '+2348012345678',
        role: 'pastoral_team',
      },
    ],
  )
})

test('CSV member imports reject missing contact data, malformed quotes, and oversized batches', () => {
  assert.throws(
    () => parseMemberCsv('name,email,phone\nAda,,'),
    /needs an email address or phone number/,
  )
  assert.throws(
    () => parseMemberCsv('name,email\n"Ada,ada@example.com'),
    /unclosed quoted field/,
  )
  const csv = `name,email\n${Array.from({ length: 51 }, (_, index) => `Member ${index},person${index}@example.com`).join('\n')}`
  assert.throws(() => parseMemberCsv(csv), /no more than 50 members/)
})

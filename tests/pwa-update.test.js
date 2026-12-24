import assert from 'node:assert/strict'
import test from 'node:test'
import { checkForPwaUpdate } from '../src/pwa/updateServiceWorker.js'

test('PWA update check refreshes the registration and activates a waiting worker', async () => {
  const messages = []
  let updateRequested = false
  const registration = {
    update: async () => {
      updateRequested = true
    },
    waiting: {
      postMessage: (message) => messages.push(message),
    },
  }

  const result = await checkForPwaUpdate({
    getRegistration: async (scope) => {
      assert.equal(scope, '/')
      return registration
    },
  })

  assert.equal(result, true)
  assert.equal(updateRequested, true)
  assert.deepEqual(messages, [{ type: 'SKIP_WAITING' }])
})

test('PWA update check does nothing when service workers are unavailable', async () => {
  assert.equal(await checkForPwaUpdate(null), false)
  assert.equal(await checkForPwaUpdate({ getRegistration: async () => null }), false)
})

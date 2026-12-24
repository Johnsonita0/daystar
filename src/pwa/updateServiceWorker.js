export const PWA_SERVICE_WORKER_URL = '/service-worker.js?v=38'

export async function checkForPwaUpdate(serviceWorkerContainer) {
  if (!serviceWorkerContainer?.getRegistration) return false

  const registration = await serviceWorkerContainer.getRegistration('/')
  if (!registration) return false

  await registration.update()
  registration.waiting?.postMessage({ type: 'SKIP_WAITING' })
  return true
}

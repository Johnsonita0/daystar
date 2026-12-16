import QRCode from 'qrcode'

export function getCarolProgrammeUrl() {
  return new URL('/carol', window.location.origin).toString()
}

export function createCarolProgrammeQrCode(width = 192) {
  return QRCode.toDataURL(getCarolProgrammeUrl(), {
    errorCorrectionLevel: 'H',
    margin: 2,
    width,
    color: { dark: '#173a2a', light: '#ffffff' },
  })
}

async function loadImageDataUrl(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Could not load ${url}`)
  const blob = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export async function downloadCarolProgrammeQrFlyer() {
  const carolProgrammeUrl = getCarolProgrammeUrl()
  const qrCode = await createCarolProgrammeQrCode(512)
  const { jsPDF } = await import('jspdf')
  const document = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  try {
    const logo = await loadImageDataUrl('/logo/logo%201.png')
    document.addImage(logo, 'PNG', 88, 10, 34, 34)
  } catch {
    // The flyer remains usable if the logo asset cannot be loaded.
  }

  document.setTextColor(28, 73, 48)
  document.setFont('helvetica', 'bold')
  document.setFontSize(14)
  document.text('RCCG DAYSTAR PARISH', 105, 53, { align: 'center' })
  document.setFontSize(28)
  document.text('Cultural Carol 2026', 105, 68, { align: 'center' })
  document.setFont('helvetica', 'bold')
  document.setFontSize(13)
  document.text('Scan this code to open the Carol programme.', 105, 80, { align: 'center' })
  document.addImage(qrCode, 'PNG', 65, 92, 80, 80)
  document.setFont('helvetica', 'bold')
  document.setFontSize(13)
  document.text(carolProgrammeUrl, 105, 185, { align: 'center', maxWidth: 170 })
  document.setDrawColor(221, 231, 222)
  document.line(35, 196, 175, 196)
  document.setFont('helvetica', 'bold')
  document.setTextColor(28, 73, 48)
  document.setFontSize(14)
  document.text('Sunday, 20 December 2026 · 9:00 AM', 105, 208, { align: 'center' })
  document.save('daystar-carol-programme-qr.pdf')
}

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

export async function downloadCarolProgrammeQrFlyer() {
  const carolProgrammeUrl = getCarolProgrammeUrl()
  const qrCode = await createCarolProgrammeQrCode(512)
  const { jsPDF } = await import('jspdf')
  const document = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  document.setTextColor(28, 73, 48)
  document.setFontSize(12)
  document.text('RCCG DAYSTAR PARISH', 105, 38, { align: 'center' })
  document.setFontSize(25)
  document.text('Cultural Carol 2026', 105, 55, { align: 'center' })
  document.setTextColor(83, 97, 88)
  document.setFontSize(12)
  document.text('Scan this code to open the Carol programme.', 105, 67, { align: 'center' })
  document.addImage(qrCode, 'PNG', 65, 83, 80, 80)
  document.setFontSize(10)
  document.text(carolProgrammeUrl, 105, 177, { align: 'center', maxWidth: 170 })
  document.setDrawColor(221, 231, 222)
  document.line(35, 190, 175, 190)
  document.setFontSize(11)
  document.text('Sunday, 20 December 2026 · 9:00 AM', 105, 202, { align: 'center' })
  document.save('daystar-carol-programme-qr.pdf')
}

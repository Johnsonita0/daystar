import QRCode from 'qrcode'

export function getMembershipFormUrl() {
  return new URL('/register', window.location.origin).toString()
}

export function createMembershipQrCode(width = 256) {
  return QRCode.toDataURL(getMembershipFormUrl(), {
    errorCorrectionLevel: 'H',
    margin: 2,
    width,
    color: { dark: '#172d3a', light: '#ffffff' },
  })
}

export async function downloadMembershipQrFlyer() {
  const membershipFormUrl = getMembershipFormUrl()
  const qrCode = await createMembershipQrCode(512)
  const { jsPDF } = await import('jspdf')
  const document = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  document.setTextColor(28, 73, 48)
  document.setFontSize(12)
  document.text('RCCG DAYSTAR PARISH', 105, 38, { align: 'center' })
  document.setFontSize(25)
  document.text('Apply for membership', 105, 55, { align: 'center' })
  document.setTextColor(83, 97, 88)
  document.setFontSize(12)
  document.text('Scan this code to open the Daystar membership form.', 105, 67, { align: 'center' })
  document.addImage(qrCode, 'PNG', 65, 83, 80, 80)
  document.setFontSize(10)
  document.text(membershipFormUrl, 105, 177, { align: 'center', maxWidth: 170 })
  document.setDrawColor(221, 231, 222)
  document.line(35, 190, 175, 190)
  document.setFontSize(11)
  document.text('We look forward to welcoming you to the family.', 105, 202, { align: 'center' })
  document.save('daystar-membership-form-qr.pdf')
}
export const MAX_MEMBER_IMPORT_ROWS = 50
export const MAX_MEMBER_IMPORT_BYTES = 64 * 1024

function parseCsvRows(text) {
  const rows = []
  let fields = []
  let field = ''
  let quoted = false
  let rowNumber = 1

  function finishRow() {
    rows.push({ rowNumber, fields: [...fields, field] })
    fields = []
    field = ''
    rowNumber += 1
  }

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]

    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"'
        index += 1
      } else if (character === '"') {
        quoted = false
      } else {
        field += character
      }
      continue
    }

    if (character === '"' && field.length === 0) {
      quoted = true
    } else if (character === '"') {
      throw new Error(`CSV row ${rowNumber} contains a misplaced quote.`)
    } else if (character === ',') {
      fields.push(field)
      field = ''
    } else if (character === '\n' || character === '\r') {
      finishRow()
      if (character === '\r' && text[index + 1] === '\n') index += 1
    } else {
      field += character
    }
  }

  if (quoted) throw new Error('The CSV file contains an unclosed quoted field.')
  if (fields.length || field.length) finishRow()
  return rows
}

function findColumn(headers, acceptedNames, description, required = false) {
  const matches = headers
    .map((header, index) => ({ header, index }))
    .filter(({ header }) => acceptedNames.includes(header))
  if (matches.length > 1) throw new Error(`Use only one ${description} column in the CSV.`)
  if (required && matches.length === 0) throw new Error(`The CSV must include a ${description} column.`)
  return matches[0]?.index ?? -1
}

export function parseMemberCsv(text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('Choose a non-empty CSV file.')
  if (new TextEncoder().encode(text).byteLength > MAX_MEMBER_IMPORT_BYTES) {
    throw new Error('CSV files must be 64 KB or smaller.')
  }

  const rows = parseCsvRows(text)
  const headerRow = rows[0]
  if (!headerRow) throw new Error('The CSV file must include a header row.')
  const headers = headerRow.fields.map((value) => value
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ''))
  const nameColumn = findColumn(headers, ['displayname', 'name'], 'full name', true)
  const emailColumn = findColumn(headers, ['email'], 'email')
  const phoneColumn = findColumn(headers, ['phone'], 'phone')
  const roleColumn = findColumn(headers, ['role'], 'role')

  if (emailColumn < 0 && phoneColumn < 0) {
    throw new Error('The CSV must include an email or phone column.')
  }

  const records = rows.slice(1).filter((row) => row.fields.some((value) => value.trim()))
  if (!records.length) throw new Error('The CSV file contains no member rows.')
  if (records.length > MAX_MEMBER_IMPORT_ROWS) {
    throw new Error(`Import no more than ${MAX_MEMBER_IMPORT_ROWS} members at a time.`)
  }

  return records.map(({ rowNumber, fields }) => {
    const cell = (column) => column < 0 ? '' : (fields[column] || '').trim()
    const member = {
      rowNumber,
      displayName: cell(nameColumn),
      email: cell(emailColumn),
      phone: cell(phoneColumn),
      role: cell(roleColumn) || 'member',
    }
    if (!member.displayName) throw new Error(`CSV row ${rowNumber} is missing a full name.`)
    if (!member.email && !member.phone) {
      throw new Error(`CSV row ${rowNumber} needs an email address or phone number.`)
    }
    if (!['member', 'worker', 'pastoral_team'].includes(member.role.toLowerCase())) {
      throw new Error(`CSV row ${rowNumber} role must be member, worker, or pastoral team.`)
    }
    member.role = member.role.toLowerCase()
    return member
  })
}

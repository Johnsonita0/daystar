export function isPastoralTeamDepartment(department) {
  return department?.name?.trim().toLowerCase() === 'pastoral team'
}

export function getDepartmentPositionOptions(department, role = 'member') {
  if (isPastoralTeamDepartment(department)) {
    if (role !== 'pastoral_team') {
      return [{ value: 'member', label: 'Member' }]
    }
    return [
      { value: 'member', label: 'Member' },
      { value: 'senior_pastor', label: 'Senior Pastor' },
      { value: 'assistant_pastor', label: 'Assistant Pastor' },
      { value: 'deacon', label: 'Deacon' },
      { value: 'deaconess', label: 'Deaconess' },
      { value: 'secretary', label: 'Secretary' },
      { value: 'financial_secretary', label: 'Financial Secretary' },
      { value: 'treasurer', label: 'Treasurer' },
    ]
  }

  if (!['worker', 'pastoral_team', 'admin'].includes(role)) {
    return [{ value: 'member', label: 'Member' }]
  }

  return [
    { value: 'member', label: 'Member' },
    { value: 'assistant', label: 'Assistant' },
    { value: 'executive', label: 'Executive' },
    { value: 'head', label: 'Head of department' },
  ]
}

export function getDepartmentPositionLabel(position) {
  const labels = {
    head: 'Head of department',
    senior_pastor: 'Senior Pastor',
    assistant: 'Assistant pastor',
    assistant_pastor: 'Assistant Pastor',
    executive: 'Executive',
    deacon: 'Deacon',
    deaconess: 'Deaconess',
    secretary: 'Secretary',
    financial_secretary: 'Financial Secretary',
    treasurer: 'Treasurer',
    member: 'Member',
  }
  return labels[position] || position
}

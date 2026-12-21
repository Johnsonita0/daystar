const sourceUrl = 'https://www.rccg.org/our-structure/'

const departmentTips = {
  Evangelism: {
    'Weekly reports': {
      purpose: 'Track weekly outreach activity and follow-up outcomes.',
      steps: ['Record the outreach date and location.', 'Enter contacts, decisions, and follow-ups.', 'Submit the report before the weekly deadline.'],
      digitalUse: 'Use the dedicated Evangelism report screen for weekly submissions.',
    },
    'Outreach planning': {
      purpose: 'Plan evangelism visits, street outreach, and follow-up routes.',
      steps: ['Choose a date and location.', 'Assign workers and prepare contact materials.', 'Record the plan and review the outcome after outreach.'],
      digitalUse: 'Create a planned operation, assign a due date, and mark it done after the outreach.',
    },
    'Follow-ups': {
      purpose: 'Keep new contacts and first-time visitors from being missed.',
      steps: ['Record the person or contact group.', 'Set a follow-up date.', 'Note the response and the next contact step.'],
      digitalUse: 'Use the operation log as a follow-up queue and update the status as calls or visits are completed.',
    },
  },
  Ushering: {
    'Service roster': {
      purpose: 'Prepare a clear ushering team for each service.',
      steps: ['Set the service date.', 'Assign welcome, seating, offering, and exit roles.', 'Confirm attendance before the service starts.'],
      digitalUse: 'Create one roster operation per service with names and responsibilities in the details.',
    },
    'Guest welcome': {
      purpose: 'Give guests a warm, consistent welcome and capture follow-up needs.',
      steps: ['Welcome guests at the entrance.', 'Offer seating and a service guide.', 'Record any prayer or follow-up request.'],
      digitalUse: 'Create a guest-welcome operation and update it with the number of guests and follow-up actions.',
    },
  },
  'Choir & Music': {
    Rehearsals: {
      purpose: 'Coordinate rehearsals, songs, and team readiness.',
      steps: ['Choose the rehearsal date and songs.', 'Assign vocal, instrument, and choir leads.', 'Record attendance and practice notes.'],
      digitalUse: 'Create a rehearsal operation with the song list and preparation notes.',
    },
    'Service assignments': {
      purpose: 'Assign choir and music roles for worship services.',
      steps: ['Confirm the service programme.', 'Assign worship leads and instruments.', 'Share the final roster before rehearsal.'],
      digitalUse: 'Use one operation per service and mark it done when the roster is confirmed.',
    },
  },
  Prayer: {
    'Prayer meetings': {
      purpose: 'Coordinate prayer meetings and prayer points.',
      steps: ['Set the meeting date and focus.', 'Assign prayer leaders.', 'Record answered prayers and next prayer points.'],
      digitalUse: 'Create a prayer-meeting operation and keep the focus and follow-up notes in the details.',
    },
    'Prayer requests': {
      purpose: 'Ensure requests are reviewed and followed up with care.',
      steps: ['Review new requests.', 'Assign a prayer contact where appropriate.', 'Record the follow-up and close the request when completed.'],
      digitalUse: 'Create an operation for urgent or recurring requests and track the status.',
    },
  },
  Welfare: {
    'Care requests': {
      purpose: 'Organize member care needs and welfare support.',
      steps: ['Record the need and urgency.', 'Assign a care contact.', 'Document the support provided and follow-up date.'],
      digitalUse: 'Create a care operation and keep sensitive details brief and appropriate.',
    },
    Visits: {
      purpose: 'Plan member visits for care, encouragement, and support.',
      steps: ['Choose the member and visit date.', 'Assign visitors and prepare the purpose.', 'Record the visit outcome and next step.'],
      digitalUse: 'Create a visit operation and mark it done after the visit.',
    },
  },
  'Follow-up': {
    'Newcomer follow-ups': {
      purpose: 'Help newcomers feel connected and move into parish life.',
      steps: ['Review newcomer information.', 'Assign a follow-up contact.', 'Schedule a call or visit and record the response.'],
      digitalUse: 'Use the operation log as a newcomer follow-up queue.',
    },
    Visits: {
      purpose: 'Coordinate visits to newcomers and returning members.',
      steps: ['Plan the visit and visitor team.', 'Confirm the date and purpose.', 'Record the outcome and next connection step.'],
      digitalUse: 'Create a visit operation and update the status after completion.',
    },
  },
  'Sunday School & Children': {
    'Class attendance': {
      purpose: 'Track class attendance and identify children needing follow-up.',
      steps: ['Record the class date and teacher.', 'Enter attendance totals and notable needs.', 'Follow up on repeated absences.'],
      digitalUse: 'Create an attendance operation for each class date.',
    },
    'Lesson planning': {
      purpose: 'Prepare age-appropriate lessons and classroom resources.',
      steps: ['Choose the lesson theme and date.', 'Assign the teacher and materials.', 'Record preparation and feedback after the class.'],
      digitalUse: 'Create a lesson-plan operation and mark it done when the lesson is ready.',
    },
  },
  'Media & Technical': {
    'Service media': {
      purpose: 'Coordinate audio, video, screens, photography, and livestream support.',
      steps: ['Confirm the service programme.', 'Assign media and technical roles.', 'Test equipment and record any issues.'],
      digitalUse: 'Create a service-media operation for each programme and track readiness.',
    },
    'Publishing calendar': {
      purpose: 'Plan announcements, sermon posts, photos, and official updates.',
      steps: ['Choose the publication date.', 'Assign the content owner.', 'Review, publish, and record the final link.'],
      digitalUse: 'Use a publishing operation for every scheduled post.',
    },
  },
  Protocol: {
    'Service assignments': {
      purpose: 'Coordinate protocol support for ministers and service flow.',
      steps: ['Review the service programme.', 'Assign protocol officers.', 'Confirm arrival, seating, and departure arrangements.'],
      digitalUse: 'Create a service assignment operation and mark it done after briefing.',
    },
    'Event planning': {
      purpose: 'Prepare protocol arrangements for parish programmes.',
      steps: ['Confirm the event schedule and guests.', 'Assign protocol roles.', 'Review logistics and follow-up actions.'],
      digitalUse: 'Create an event operation with the programme and assigned responsibilities.',
    },
  },
  Hospitality: {
    'Welcome roster': {
      purpose: 'Arrange hospitality and guest welcome coverage.',
      steps: ['Set the service date.', 'Assign welcome and refreshment roles.', 'Confirm supplies and attendance.'],
      digitalUse: 'Create a welcome-roster operation for each service.',
    },
    'Guest follow-ups': {
      purpose: 'Follow up guests and connect them with parish care.',
      steps: ['Record the guest or group.', 'Assign a follow-up contact.', 'Schedule the next connection and note the outcome.'],
      digitalUse: 'Use operation logs to track guest follow-up tasks.',
    },
  },
  'Facilities & Sanctuary': {
    Maintenance: {
      purpose: 'Plan repairs and routine facilities maintenance.',
      steps: ['Describe the issue and location.', 'Assign a responsible person.', 'Record the repair date and completion note.'],
      digitalUse: 'Create a maintenance operation and update it to done after repair.',
    },
    'Service preparation': {
      purpose: 'Prepare the sanctuary and facilities before worship.',
      steps: ['Review the service checklist.', 'Assign cleaning, seating, and equipment tasks.', 'Confirm readiness before members arrive.'],
      digitalUse: 'Create a service-preparation operation for each programme.',
    },
  },
}

const genericTip = {
  purpose: 'Coordinate this department task clearly and keep a shared record.',
  steps: ['Define the task and responsibility.', 'Set a due date.', 'Update the status and close it when completed.'],
  digitalUse: 'Create an operation, assign a due date, and track it through planned, in progress, and done.',
}

export function getDepartmentTips(departmentName, menuItem) {
  const department = departmentTips[departmentName?.trim()]
  return department?.[menuItem?.trim()] || genericTip
}

export function getDepartmentTipsSource() {
  return sourceUrl
}

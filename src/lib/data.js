// Static hardware metadata only. Clinic records are loaded from the backend.
export const DEVICE = {
  id: 'CPM-2041',
  model: 'ELBOW CPM Mk II',
  firmware: 'v2.4.1',
  battery: 87,
  serial: 'EC-2041-0937',
  calibrated: '12 Oct 2026'
}

// Compatibility exports for any older page imports; these contain no fixtures.
export const THERAPIST = null
export const DEFAULT_DOCTORS = []
export const INITIAL_PATIENTS = []
export const INITIAL_SESSION_LOG = []
export const NOTIFICATIONS = []
export const WEEK_THERAPIST = []
export const MONTH_THERAPIST = []
export const QUARTER_THERAPIST = []
export const WEEK_PATIENT = []
export const MONTH_PATIENT = []
export const ALL_PATIENT = []
export const ROM_HISTORY = []
export const MOTOR_STATES = { idle: 'Standby', running: 'Driving', paused: 'Holding', estop: 'Locked' }

import { Navigate, Route, Routes } from 'react-router-dom'
import { CPMProvider } from './lib/store'
import { ThemeProvider } from './lib/theme'
import { PatientLayout, TherapistLayout, Toasts } from './components/Layouts'
import Login from './pages/Login'
import Landing from './pages/Landing'
import { TherapistDashboard, Patients, DeviceControl, Monitoring, Sessions, Reports, SettingsPage, TherapistProfile } from './pages/therapist'
import { PatientHome, PatientRehab, PatientSession, PatientProgress, PatientProfile } from './pages/patient'
import Billing from './pages/Billing'

export default function App() {
  return (
    <ThemeProvider>
      <CPMProvider>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/therapist" element={<TherapistLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<TherapistDashboard />} />
            <Route path="patients" element={<Patients />} />
            <Route path="device-control" element={<DeviceControl />} />
            <Route path="monitoring" element={<Monitoring />} />
            <Route path="sessions" element={<Sessions />} />
            <Route path="billing" element={<Billing />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="profile" element={<TherapistProfile />} />
          </Route>
          <Route path="/patient" element={<PatientLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<PatientHome />} />
            <Route path="rehabilitation" element={<PatientRehab />} />
            <Route path="session" element={<PatientSession />} />
            <Route path="progress" element={<PatientProgress />} />
            <Route path="profile" element={<PatientProfile />} />
            <Route path="billing" element={<Billing />} />
          </Route>
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        <Toasts />
      </CPMProvider>
    </ThemeProvider>
  )
}


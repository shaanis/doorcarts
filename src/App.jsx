import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import { Route, Routes } from 'react-router-dom'
import Auth from './pages/Auth'
import UserListingPage from './pages/UserListingpage'
import DirectorsBoard from './pages/DirectorBoard'
import BoardDirectorsScreen from './pages/BoardDirectorsScreen'
import AddNewStaffForm from './pages/AddNewStaffForm '
import EditStaffForm from './pages/EditStaffForm'
import ScheduleMeetingForm from './pages/ScheduleMeetingForm'
import MeetingsPage from './pages/MeetingsPage'
import AddNewsPage from './pages/AddNewsPage'
import NewsPage from './pages/NewsPage'
import AttendancePage from './pages/AttendancePage'
import StaffDashboard from './pages/Staffdashboard'
import StaffMeetingsPage from './pages/StaffMeetingsPage'
import InvestorDashboard from './pages/InvestorsDashboard'
import TechnicianDashboard from './pages/TechnicianDashboard'
import VotingList from './pages/VotingListing'
import VotingDetails from './pages/VotingDetails'
import AddNewVoting from './pages/AddNewVoting'
import VotingAccess from './pages/VotingAccess'
import EditMeetingForm from './pages/EditMeetingForm '
import EditVoting from './pages/EditVoting'
import DocumentUpload from './pages/DocumentUpload'
import DocumentsLibrary from './pages/DocumentsLibrary'
import EditDocument from './pages/EditDocument'

function App() {

  return (
    <>
      <Routes>
         <Route path="/" element={<Auth/>} />
         <Route path="/ii" element={<UserListingPage/>} />
         <Route path="/admin" element={<DirectorsBoard/>} />
         <Route path="/directors" element={<BoardDirectorsScreen/>} />
         <Route path="/investors" element={<InvestorDashboard/>} />
         <Route path="/technician-dashboard" element={<TechnicianDashboard />} />
         <Route path="/directors/add" element={<AddNewStaffForm/>} />
         <Route path="/edit-staff" element={<EditStaffForm />} />
         <Route path="/add-meeting" element={<ScheduleMeetingForm />} />
         <Route path="/meetings" element={<MeetingsPage />} />
         <Route path="/edit-meeting/:meetingId" element={<EditMeetingForm />} />
         <Route path="/meeting/attendance/:id" element={<AttendancePage />} />
         <Route path="/add-news" element={<AddNewsPage />} />
         <Route path="/news" element={<NewsPage />} />
         <Route path="/staff" element={<StaffDashboard />} />
         <Route path="/staff/meetings" element={<StaffMeetingsPage />} />
         <Route path="/voting/all" element={<VotingList />} />
         <Route path="/voting/:pollId" element={<VotingDetails />} />
         <Route path="/voting/add" element={<AddNewVoting />} />
         <Route path="/edit-voting/:pollId" element={<EditVoting />} />
         <Route path="/voting/access" element={<VotingAccess />} />
         <Route path="/document/add" element={<DocumentUpload />} />
         <Route path="/documents/all" element={<DocumentsLibrary />} />
         <Route path="/document/edit/:docId" element={<EditDocument />} />
      </Routes>
    </>
  )
}

export default App

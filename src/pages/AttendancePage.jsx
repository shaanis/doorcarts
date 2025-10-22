import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle,
  XCircle,
  Link,
  Tag,
  Shield,
  Download,
  Share2,
  AlertCircle,
  UserCheck,
  UserX,
  FileText,
  Edit,
  X,
  Mail,
  Phone
} from "lucide-react";
import { database } from "../firebase";
import { ref, onValue, update } from "firebase/database";
import MeetingMinutesModal from "../components/MeetingMinutesModal";

const AttendancePage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [attendanceStats, setAttendanceStats] = useState({
    present: 0,
    absent: 0,
    pending: 0,
    total: 0,
    attendanceRate: 0,
  });
  const [user, setUser] = useState(null);
  const [isAttending, setIsAttending] = useState(null);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [showMinutesModal, setShowMinutesModal] = useState(false);
  const [minutesLoading, setMinutesLoading] = useState(false);
  const [editingMinutes, setEditingMinutes] = useState(false);
  const [minutesData, setMinutesData] = useState({
    notes: "",
    actionItems: [],
    decisions: [],
    attachments: []
  });

  useEffect(() => {
    // Get user from localStorage
    const userData = JSON.parse(localStorage.getItem("user"));
    setUser(userData);
  }, []);

  useEffect(() => {
    if (!id) return;
    const meetingRef = ref(database, `meetings/${id}`);
    const unsubscribe = onValue(meetingRef, (snapshot) => {
      setLoading(false);
      if (snapshot.exists()) {
        const meetingData = snapshot.val();
        setMeeting(meetingData);
        console.log("Meeting data:", meetingData);

        // Initialize minutes data
        if (meetingData.minutes) {
          setMinutesData(meetingData.minutes);
        }

        // Check if user is admin
        const isAdmin = user?.role === "admin";
        
        // For all users, check if they are attending this meeting - REMOVED ADMIN BYPASS
        if (meetingData.attendees && Array.isArray(meetingData.attendees) && user) {
          const userAttendee = meetingData.attendees.find(attendee => 
            attendee.id === user.uid || attendee.name?.toLowerCase() === user.fullName?.toLowerCase()
          );
          setIsAttending(!!userAttendee);
        } else {
          setIsAttending(false);
        }

        // Calculate stats - ADD NULL CHECK
        if (meetingData.attendees && Array.isArray(meetingData.attendees)) {
          const present = meetingData.attendees.filter(a => 
            a.attendance === "present" || a.present === true
          ).length;
          
          const absent = meetingData.attendees.filter(a => 
            a.attendance === "absent" || a.present === false
          ).length;
          
          const pending = meetingData.attendees.filter(a => 
            (a.attendance === undefined || a.attendance === null || a.attendance === "pending") &&
            (a.present === undefined || a.present === null)
          ).length;
          
          const total = meetingData.attendees.length;
          const attendanceRate = total > 0 ? Math.round((present / total) * 100) : 0;

          setAttendanceStats({ present, absent, pending, total, attendanceRate });
        } else {
          // Handle case where attendees is undefined or not an array
          setAttendanceStats({ present: 0, absent: 0, pending: 0, total: 0, attendanceRate: 0 });
        }
      } else {
        setMeeting(null);
      }
    });
    return () => unsubscribe();
  }, [id, user]);

  // Check if current time is during meeting time
  const isDuringMeetingTime = () => {
    if (!meeting) return false;
    
    const now = new Date();
    const meetingDate = new Date(meeting.date);
    const [hours, minutes] = meeting.time.split(":");
    
    // Set meeting start time
    const meetingStart = new Date(meetingDate);
    meetingStart.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    // Set meeting end time (start time + duration)
    const meetingEnd = new Date(meetingStart);
    meetingEnd.setMinutes(meetingEnd.getMinutes() + parseInt(meeting.duration || 60));
    
    // Check if current time is within meeting time (with 15 minutes buffer before and after)
    const buffer = 15 * 60 * 1000; // 15 minutes in milliseconds
    const meetingStartWithBuffer = new Date(meetingStart.getTime() - buffer);
    const meetingEndWithBuffer = new Date(meetingEnd.getTime() + buffer);
    
    return now >= meetingStartWithBuffer && now <= meetingEndWithBuffer;
  };

  // Check if meeting is today
  const isMeetingToday = () => {
    if (!meeting) return false;
    const today = new Date();
    const meetingDate = new Date(meeting.date);
    return today.toDateString() === meetingDate.toDateString();
  };

  // Check if user can mark attendance
  const canMarkAttendance = () => {
    if (!meeting || !user) return false;
    
    // Admin users cannot mark attendance for themselves (they can manage others)
    if (user.role === "admin") return false;
    
    // For non-admin users, check if they are attending
    if (!isAttending) return false;
    
    // User can mark attendance if:
    // 1. Meeting is scheduled and it's during meeting time today
    // 2. Or meeting is completed but user hasn't marked attendance yet
    if (meeting.status === "scheduled") {
      return isMeetingToday() && isDuringMeetingTime();
    } else if (meeting.status === "completed") {
      const userAttendee = meeting.attendees?.find(attendee => 
        attendee.id === user.uid || attendee.name?.toLowerCase() === user.fullName?.toLowerCase()
      );
      const userStatus = getAttendeeStatus(userAttendee);
      return userStatus === "pending";
    }
    return false;
  };

  // Function to get user's current attendance status
  const getUserAttendanceStatus = () => {
    if (!meeting || !user) return "pending";
    
    // Admin users don't have personal attendance status
    if (user.role === "admin") return "admin";
    
    // Add null checking for attendees array
    if (!meeting.attendees || !Array.isArray(meeting.attendees)) return "pending";
    
    const userAttendee = meeting.attendees.find(attendee => {
      // Add null checking for attendee properties
      if (!attendee) return false;
      
      const attendeeId = attendee.id || "";
      const attendeeName = attendee.name || "";
      const userName = user.fullName || "";
      
      return attendeeId === user.uid || attendeeName.toLowerCase() === userName.toLowerCase();
    });
    
    return getAttendeeStatus(userAttendee);
  };

  // Function to mark attendance
  const markAttendance = async (status) => {
    if (!meeting || !user) return;
    
    setAttendanceLoading(true);
    try {
      const meetingRef = ref(database, `meetings/${id}`);
      
      // ADD NULL CHECK FOR ATTENDEES
      if (!meeting.attendees || !Array.isArray(meeting.attendees)) {
        throw new Error("No attendees found for this meeting");
      }
      
      const updatedAttendees = meeting.attendees.map(attendee => {
        if (attendee.id === user.uid || attendee.name?.toLowerCase() === user.fullName?.toLowerCase()) {
          return {
            ...attendee,
            attendance: status ? "present" : "absent",
            present: status,
            markedAt: new Date().toISOString()
          };
        }
        return attendee;
      });

      await update(meetingRef, {
        attendees: updatedAttendees
      });

      setShowAttendanceModal(false);
      console.log(`Attendance marked as ${status ? 'present' : 'absent'}`);
    } catch (error) {
      console.error("Error marking attendance:", error);
      alert("Failed to mark attendance. Please try again.");
    } finally {
      setAttendanceLoading(false);
    }
  };

  // Function to save meeting minutes
  const saveMeetingMinutes = async () => {
    if (!meeting) return;
    
    setMinutesLoading(true);
    try {
      const meetingRef = ref(database, `meetings/${id}`);
      
      // Update meeting status to completed if it's still scheduled
      const updates = {
        minutes: minutesData
      };
      
      if (meeting.status === "scheduled") {
        updates.status = "completed";
        updates.completedAt = Date.now();
      }

      await update(meetingRef, updates);
      
      setEditingMinutes(false);
      setShowMinutesModal(false);
      alert("Meeting minutes saved successfully!");
    } catch (error) {
      console.error("Error saving minutes:", error);
      alert("Failed to save meeting minutes. Please try again.");
    } finally {
      setMinutesLoading(false);
    }
  };

  // Function to get attendance status with proper fallbacks
  const getAttendeeStatus = (attendee) => {
    if (!attendee) return "pending";
    
    if (attendee.attendance === "present" || attendee.present === true) {
      return "present";
    }
    if (attendee.attendance === "absent" || attendee.present === false) {
      return "absent";
    }
    return "pending";
  };

  // Function to get status display text
  const getStatusText = (status) => {
    switch (status) {
      case "present": return "Present";
      case "absent": return "Absent";
      case "pending": return "Pending";
      case "admin": return "Administrator";
      default: return "Pending";
    }
  };

  // Function to get status color
  const getStatusColor = (status) => {
    switch (status) {
      case "present": return { dot: "bg-green-500", text: "text-green-700", bg: "bg-green-100" };
      case "absent": return { dot: "bg-red-500", text: "text-red-700", bg: "bg-red-100" };
      case "pending": return { dot: "bg-gray-400", text: "text-gray-700", bg: "bg-gray-100" };
      case "admin": return { dot: "bg-purple-500", text: "text-purple-700", bg: "bg-purple-100" };
      default: return { dot: "bg-gray-400", text: "text-gray-700", bg: "bg-gray-100" };
    }
  };

  // Function to get status icon
  const getStatusIcon = (status) => {
    switch (status) {
      case "present": return { icon: CheckCircle, color: "text-green-600" };
      case "absent": return { icon: XCircle, color: "text-red-600" };
      case "pending": return { icon: AlertCircle, color: "text-gray-400" };
      case "admin": return { icon: Shield, color: "text-purple-600" };
      default: return { icon: AlertCircle, color: "text-gray-400" };
    }
  };

  const formatDate = (date) =>
    new Date(date).toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  const formatTime = (time) => {
    const [hours, minutes] = time.split(":");
    const h = parseInt(hours);
    const ampm = h >= 12 ? "PM" : "AM";
    const hr = h % 12 || 12;
    return `${hr}:${minutes} ${ampm}`;
  };

  const getMeetingStatusColor = (status) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800";
      case "completed":
        return "bg-green-100 text-green-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Check if user can edit minutes (organizer or admin)
  const canEditMinutes = () => {
    if (!user || !meeting) return false;
    return user.role === "admin" || meeting.createdBy === user.uid;
  };

  // Check if user is admin
  const isAdmin = () => {
    return user?.role === "admin";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center bg-white rounded-lg shadow-sm p-8 max-w-md w-full">
          <XCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Meeting Not Found</h2>
          <p className="text-gray-600 mb-6">The meeting you're looking for doesn't exist.</p>
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </button>
        </div>
      </div>
    );
  }

  // REMOVED THE ATTENDANCE CHECK BLOCK - EVERYONE CAN SEE THE MEETING DETAILS

  const userAttendanceStatus = getUserAttendanceStatus();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Attendance Modal */}
      {showAttendanceModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Mark Your Attendance</h3>
            <p className="text-gray-600 mb-6">
              Are you currently attending the meeting "<strong>{meeting.title}</strong>"?
            </p>
            
            <div className="flex gap-3 mb-4">
              <button
                onClick={() => markAttendance(true)}
                disabled={attendanceLoading}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 transition-colors"
              >
                {attendanceLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <UserCheck className="w-4 h-4" />
                )}
                Yes, I'm Present
              </button>
              
              <button
                onClick={() => markAttendance(false)}
                disabled={attendanceLoading}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 transition-colors"
              >
                {attendanceLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <UserX className="w-4 h-4" />
                )}
                No, I'm Absent
              </button>
            </div>
            
            <button
              onClick={() => setShowAttendanceModal(false)}
              disabled={attendanceLoading}
              className="w-full px-4 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Meeting Minutes Modal */}
      <MeetingMinutesModal
  meeting={meeting}
  showMinutesModal={showMinutesModal}
  setShowMinutesModal={setShowMinutesModal}
  minutesData={minutesData}
  setMinutesData={setMinutesData}
  editingMinutes={editingMinutes}
  setEditingMinutes={setEditingMinutes}
  minutesLoading={minutesLoading}
  saveMeetingMinutes={saveMeetingMinutes}
  canEditMinutes={canEditMinutes()}
/>

      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate(-1)}
                className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 truncate">
                  {meeting.title}
                </h1>
                <p className="text-sm text-gray-500">Meeting Details & Attendance</p>
                {isAdmin() && (
                  <div className="flex items-center gap-1 mt-1">
                    <Shield className="w-3 h-3 text-purple-600" />
                    <span className="text-xs text-purple-600 font-medium">Administrator View</span>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              {/* Meeting Minutes Button - Show for everyone if meeting is completed or user can edit */}
              {(isAdmin() || meeting.status === "completed" || canEditMinutes()) && (
                <button
                  onClick={() => setShowMinutesModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  Meeting Minutes
                </button>
              )}
              
              {/* Attendance Button - Only show for non-admin users who can mark attendance */}
              {!isAdmin() && canMarkAttendance() && (
                <button
                  onClick={() => setShowAttendanceModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <UserCheck className="w-4 h-4" />
                  Mark Attendance
                </button>
              )}
              
              <button className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors">
                <Share2 className="w-5 h-5 text-gray-600" />
              </button>
              <button className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors">
                <Download className="w-5 h-5 text-gray-600" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* User Status Card - Show for logged-in users who are attending */}
        {user && isAttending && (
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${getStatusColor(userAttendanceStatus).dot}`} />
                <div>
                  <h3 className="font-medium text-gray-900">Your Attendance Status</h3>
                  <p className="text-sm text-gray-600">
                    {getStatusText(userAttendanceStatus)} • {meeting.status === "scheduled" ? "Meeting is upcoming" : "Meeting completed"}
                  </p>
                </div>
              </div>
              {userAttendanceStatus === "pending" && meeting.status === "completed" && (
                <span className="text-sm text-amber-600 font-medium">Please mark your attendance</span>
              )}
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <div className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${getMeetingStatusColor(meeting.status)}`}>
              {meeting.status?.toUpperCase()}
            </div>
            <div className="mt-2">
              <div className="text-2xl font-bold text-gray-900">{attendanceStats.attendanceRate}%</div>
              <div className="text-sm text-gray-600">Attendance Rate</div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <CheckCircle className="w-6 h-6 text-green-600 mx-auto mb-2" />
            <div className="text-xl font-bold text-gray-900">{attendanceStats.present}</div>
            <div className="text-sm text-gray-600">Present</div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <XCircle className="w-6 h-6 text-red-600 mx-auto mb-2" />
            <div className="text-xl font-bold text-gray-900">{attendanceStats.absent}</div>
            <div className="text-sm text-gray-600">Absent</div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <AlertCircle className="w-6 h-6 text-amber-600 mx-auto mb-2" />
            <div className="text-xl font-bold text-gray-900">{attendanceStats.pending}</div>
            <div className="text-sm text-gray-600">Pending</div>
          </div>
        </div>

        {/* Meeting Details Section */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
            <h2 className="text-lg font-semibold text-gray-900">Meeting Information</h2>
            {meeting.priority && (
              <div className="flex items-center gap-2 px-3 py-1 bg-purple-50 border border-purple-200 rounded-full">
                <Shield className="w-4 h-4 text-purple-600" />
                <span className="text-sm font-medium text-purple-700">{meeting.priority} Priority</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <div className="font-medium text-gray-900">{formatDate(meeting.date)}</div>
                  <div className="text-sm text-gray-600">Meeting Date</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <Clock className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <div className="font-medium text-gray-900">
                    {formatTime(meeting.time)} • {meeting.duration} min
                  </div>
                  <div className="text-sm text-gray-600">Duration</div>
                </div>
              </div>

              {meeting.location && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-purple-600" />
                  </div>
                <div>
                    <div className="font-medium text-gray-900">{meeting.location}</div>
                    <div className="text-sm text-gray-600">Location</div>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <div className="font-medium text-gray-900">{attendanceStats.total} People</div>
                  <div className="text-sm text-gray-600">Total Attendees</div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {meeting.description && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-medium text-gray-900 mb-2">Description</h3>
                  <p className="text-gray-700 text-sm leading-relaxed">{meeting.description}</p>
                </div>
              )}

              {meeting.meetingLink && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
                    <Link className="w-4 h-4 text-blue-600" />
                    Meeting Link
                  </h3>
                  <a
                    href={meeting.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium break-all underline"
                  >
                    {meeting.meetingLink}
                  </a>
                </div>
              )}

              {meeting.agenda && meeting.agenda.length > 0 && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-medium text-gray-900 mb-2">Agenda</h3>
                  <ul className="space-y-1">
                    {meeting.agenda.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 flex-shrink-0" />
                        <span className="text-gray-700">{item.topic}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {meeting.tags && meeting.tags.length > 0 && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
                    <Tag className="w-4 h-4 text-gray-600" />
                    Tags
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {meeting.tags.map((tag, idx) => (
                      <span key={idx} className="px-2 py-1 bg-white border border-gray-200 text-gray-700 rounded text-sm">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Attendees Section */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-gray-600" />
              Attendees ({attendanceStats.total})
            </h2>
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full" />
                <span className="text-gray-600">Present</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-red-500 rounded-full" />
                <span className="text-gray-600">Absent</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-gray-400 rounded-full" />
                <span className="text-gray-600">Pending</span>
              </div>
            </div>
          </div>

          {(!meeting.attendees || !Array.isArray(meeting.attendees) || meeting.attendees.length === 0) ? (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Attendees</h3>
              <p className="text-gray-500">No attendees have been added to this meeting.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
              {meeting.attendees && Array.isArray(meeting.attendees) && meeting.attendees.map((attendee, index) => {
                const status = getAttendeeStatus(attendee);
                const statusColor = getStatusColor(status);
                const statusIcon = getStatusIcon(status);
                const StatusIcon = statusIcon.icon;

                return (
                  <div
                    key={index}
                    className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="relative">
                        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                          <span className="text-blue-600 font-semibold text-lg">
                            {attendee.name?.charAt(0).toUpperCase() || "A"}
                          </span>
                        </div>
                        <div className={`absolute -bottom-1 -right-1 w-5 h-5 ${statusColor.bg} rounded-full flex items-center justify-center border-2 border-white`}>
                          <StatusIcon className={`w-3 h-3 ${statusIcon.color}`} />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-900 truncate">{attendee.name || "Unknown"}</h3>
                        {attendee.role && (
                          <p className="text-sm text-gray-600 truncate">{attendee.role}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mb-3">
                      <div className={`w-2 h-2 rounded-full ${statusColor.dot}`} />
                      <span className={`text-xs font-medium ${statusColor.text}`}>
                        {getStatusText(status)}
                      </span>
                    </div>

                    {(attendee.email || attendee.phone) && (
                      <div className="space-y-1 pt-2 border-t border-gray-200">
                        {attendee.email && (
                          <div className="flex items-center gap-2 text-xs text-gray-600">
                            <Mail className="w-3 h-3" />
                            <span className="truncate">{attendee.email}</span>
                          </div>
                        )}
                        {attendee.phone && (
                          <div className="flex items-center gap-2 text-xs text-gray-600">
                            <Phone className="w-3 h-3" />
                            <span>{attendee.phone}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AttendancePage;
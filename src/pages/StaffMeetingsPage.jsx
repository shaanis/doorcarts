import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  Search,
  CheckCircle,
  XCircle,
  AlertCircle,
  Eye,
  Download,
  UserCheck,
} from "lucide-react";
import { database } from "../firebase";
import { ref, onValue, update } from "firebase/database";

const StaffMeetingsPage = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));
  const [staffData] = useState({
    name: user.fullName,
    staffId: user.uid,
    role: user.userType,
  });

  const [meetings, setMeetings] = useState([]);
  const [filteredMeetings, setFilteredMeetings] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [timeFilter, setTimeFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    scheduled: 0,
    completed: 0,
    missed: 0,
  });
  const [attendanceLoading, setAttendanceLoading] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(null);

  // Fetch meetings
  useEffect(() => {
    const meetingsRef = ref(database, "meetings");
    const unsubscribe = onValue(meetingsRef, (snapshot) => {
      setLoading(false);
      if (snapshot.exists()) {
        const data = snapshot.val();
        const allMeetings = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));

        const staffMeetings = allMeetings
          .filter((meeting) =>
            meeting.attendees?.some(
              (attendee) =>
                attendee.id === staffData.staffId ||
                attendee.name?.toLowerCase() === staffData.name.toLowerCase()
            )
          )
          .map((meeting) => {
            const attendee = meeting.attendees?.find(
              (a) =>
                a.id === staffData.staffId ||
                a.name?.toLowerCase() === staffData.name.toLowerCase()
            );
            
            // Fix attendance status mapping
            let myAttendanceStatus = null;
            if (attendee?.attendance === "present") myAttendanceStatus = true;
            else if (attendee?.attendance === "absent") myAttendanceStatus = false;

            return {
              ...meeting,
              myAttendanceStatus,
              myAvailability: attendee?.availability || "tentative",
              // Store the actual attendee object for easier updates
              myAttendeeData: attendee,
            };
          })
          .sort(
            (a, b) =>
              new Date(`${b.date}T${b.time}`) - new Date(`${a.date}T${a.time}`)
          );

        setMeetings(staffMeetings);
        setFilteredMeetings(staffMeetings);
        calculateStats(staffMeetings);
      } else {
        setMeetings([]);
        setFilteredMeetings([]);
        calculateStats([]);
      }
    });

    return () => unsubscribe();
  }, [staffData.staffId, staffData.name]);

  // Filters
  useEffect(() => {
    let filtered = [...meetings];

    if (searchTerm) {
      filtered = filtered.filter(
        (m) =>
          m.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          m.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          m.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((m) => m.status === statusFilter);
    }

    if (timeFilter !== "all") {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);
      const thisWeek = new Date(today);
      thisWeek.setDate(today.getDate() - 7);

      filtered = filtered.filter((m) => {
        const meetingDate = new Date(m.date);
        switch (timeFilter) {
          case "today":
            return meetingDate.toDateString() === today.toDateString();
          case "tomorrow":
            return meetingDate.toDateString() === tomorrow.toDateString();
          case "thisWeek":
            return meetingDate >= thisWeek;
          case "upcoming":
            return meetingDate >= today && m.status === "scheduled";
          default:
            return true;
        }
      });
    }

    setFilteredMeetings(filtered);
  }, [searchTerm, statusFilter, timeFilter, meetings]);

  // Stats calculation - FIXED
  const calculateStats = (meetings) => {
    const scheduled = meetings.filter((m) => m.status === "scheduled").length;
    const completed = meetings.filter((m) => m.status === "completed").length;
    const missed = meetings.filter(
      (m) => m.status === "completed" && m.myAttendanceStatus === false
    ).length;

    setStats({
      total: meetings.length,
      scheduled,
      completed,
      missed,
    });
  };

  // Function to mark attendance - IMPROVED
  const markAttendance = async (meetingId, isPresent) => {
    setAttendanceLoading(meetingId);
    try {
      const meetingRef = ref(database, `meetings/${meetingId}`);
      const meeting = meetings.find((m) => m.id === meetingId);
      if (!meeting) throw new Error("Meeting not found");

      // Create updated attendees array
      const updatedAttendees = meeting.attendees.map((attendee) => {
        const isCurrentUser = 
          attendee.id === staffData.staffId ||
          attendee.name?.toLowerCase() === staffData.name.toLowerCase();
        
        if (isCurrentUser) {
          return {
            ...attendee,
            attendance: isPresent ? "present" : "absent",
            // Ensure availability is set to available when marking attendance
            availability: "available"
          };
        }
        return attendee;
      });

      await update(meetingRef, { attendees: updatedAttendees });

      // Update local state
      setMeetings((prev) =>
        prev.map((m) =>
          m.id === meetingId
            ? { 
                ...m, 
                myAttendanceStatus: isPresent, 
                attendees: updatedAttendees,
                myAvailability: "available"
              }
            : m
        )
      );

      // Recalculate stats after attendance update
      calculateStats(meetings.map(m => 
        m.id === meetingId 
          ? { ...m, myAttendanceStatus: isPresent, myAvailability: "available" }
          : m
      ));

    } catch (error) {
      console.error("Error marking attendance:", error);
      alert("Failed to mark attendance. Please try again.");
    } finally {
      setAttendanceLoading(null);
    }
  };

  // Function to update availability - IMPROVED
  const updateAvailability = async (meetingId, availability) => {
    setAvailabilityLoading(meetingId);
    try {
      const meetingRef = ref(database, `meetings/${meetingId}`);
      const meeting = meetings.find((m) => m.id === meetingId);
      if (!meeting) throw new Error("Meeting not found");

      const updatedAttendees = meeting.attendees.map((attendee) => {
        const isCurrentUser = 
          attendee.id === staffData.staffId ||
          attendee.name?.toLowerCase() === staffData.name.toLowerCase();
        
        if (isCurrentUser) {
          return {
            ...attendee,
            availability: availability
          };
        }
        return attendee;
      });

      await update(meetingRef, { attendees: updatedAttendees });

      setMeetings((prev) =>
        prev.map((m) =>
          m.id === meetingId
            ? { 
                ...m, 
                myAvailability: availability, 
                attendees: updatedAttendees 
              }
            : m
        )
      );

    } catch (error) {
      console.error("Error updating availability:", error);
      alert("Failed to update availability. Please try again.");
    } finally {
      setAvailabilityLoading(null);
    }
  };

  // Check if attendance can be marked - IMPROVED
  const canMarkAttendance = (meeting) => {
    // Only allow marking attendance for scheduled meetings that have started
    if (meeting.status !== "scheduled") {
      return false;
    }

    // Check if meeting time has arrived
    const now = new Date();
    const meetingDateTime = new Date(`${meeting.date}T${meeting.time}`);
    
    // Allow marking attendance 15 minutes before meeting time and anytime after
    const fifteenMinutesBefore = new Date(meetingDateTime.getTime() - 15 * 60000);
    
    return now >= fifteenMinutesBefore;
  };

  // Check if availability buttons should be shown - IMPROVED
  const canShowAvailability = (meeting) => {
    if (meeting.status === "completed" || meeting.status === "cancelled") {
      return false;
    }
    
    const now = new Date();
    const meetingDateTime = new Date(`${meeting.date}T${meeting.time}`);
    
    // Don't show availability options after meeting has started
    if (now >= meetingDateTime) {
      return false;
    }
    
    // Only show if current availability is tentative
    return meeting.myAvailability === "tentative";
  };

  // NEW: Check if attendance buttons should be shown - Only when availability is "available"
  const canShowAttendanceButtons = (meeting) => {
    // First check if attendance can be marked normally
    if (!canMarkAttendance(meeting)) {
      return false;
    }
    
    // Additional requirement: only show if availability is "available"
    return meeting.myAvailability === "available";
  };

  // Format date function
  const formatDate = (date) => {
    const d = new Date(date);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    if (d.toDateString() === today.toDateString()) return "Today";
    if (d.toDateString() === tomorrow.toDateString()) return "Tomorrow";
    return d.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  // Format time function
  const formatTime = (time) => {
    const [hours, minutes] = time.split(":");
    const h = parseInt(hours);
    const ampm = h >= 12 ? "PM" : "AM";
    const hr = h % 12 || 12;
    return `${hr}:${minutes} ${ampm}`;
  };

  const getStatusColor = (status) => {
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

  const getAttendanceIcon = (status, attendanceStatus) => {
    if (status !== "completed") return null;
    if (attendanceStatus === true)
      return <CheckCircle className="w-4 h-4 text-green-600" />;
    if (attendanceStatus === false)
      return <XCircle className="w-4 h-4 text-red-600" />;
    return <AlertCircle className="w-4 h-4 text-amber-600" />;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate(-1)}
                className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                  My Meetings
                </h1>
                <p className="text-sm text-gray-500">
                  {staffData.name} • {staffData.staffId}
                </p>
              </div>
            </div>
            <button className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors">
              <Download className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
            <div className="text-sm text-gray-600">Total</div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">
              {stats.scheduled}
            </div>
            <div className="text-sm text-gray-600">Scheduled</div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <div className="text-2xl font-bold text-green-600">
              {stats.completed}
            </div>
            <div className="text-sm text-gray-600">Completed</div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <div className="text-2xl font-bold text-red-600">{stats.missed}</div>
            <div className="text-sm text-gray-600">Missed</div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search meetings..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Status</option>
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="tomorrow">Tomorrow</option>
              <option value="thisWeek">This Week</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </div>
        </div>

        {/* Meetings List */}
        {filteredMeetings.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No meetings found
            </h3>
            <p className="text-gray-500">
              {searchTerm || statusFilter !== "all" || timeFilter !== "all"
                ? "Try adjusting your filters"
                : "You don't have any meetings yet"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredMeetings.map((meeting) => (
              <div
                key={meeting.id}
                className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div
                    className="flex-1 cursor-pointer"
                    onClick={() => navigate(`/meeting/attendance/${meeting.id}`)}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {meeting.title}
                      </h3>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                          meeting.status
                        )}`}
                      >
                        {meeting.status}
                      </span>
                      {getAttendanceIcon(
                        meeting.status,
                        meeting.myAttendanceStatus
                      )}
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-3">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {formatDate(meeting.date)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {formatTime(meeting.time)} ({meeting.duration} min)
                      </div>
                      {meeting.location && (
                        <div className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {meeting.location}
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {meeting.attendees?.length || 0} attendees
                      </div>
                    </div>
                    {meeting.description && (
                      <p className="text-gray-700 text-sm line-clamp-2">
                        {meeting.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 items-end">
                    {/* Attendance Info */}
                    {meeting.status === "completed" && (
                      <div className="text-right">
                        <div className="text-xs text-gray-500">
                          My Attendance
                        </div>
                        <div
                          className={`text-sm font-medium ${
                            meeting.myAttendanceStatus === true
                              ? "text-green-600"
                              : meeting.myAttendanceStatus === false
                              ? "text-red-600"
                              : "text-amber-600"
                          }`}
                        >
                          {meeting.myAttendanceStatus === true
                            ? "Present"
                            : meeting.myAttendanceStatus === false
                            ? "Absent"
                            : "Not Recorded"}
                        </div>
                      </div>
                    )}

                    {/* Attendance Buttons - UPDATED: Only show when availability is "available" */}
                    {canShowAttendanceButtons(meeting) && (
                      <div className="flex flex-col gap-2">
                        <div className="text-xs text-gray-500 text-center">
                          Mark Attendance
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => markAttendance(meeting.id, true)}
                            disabled={attendanceLoading === meeting.id}
                            className="flex items-center gap-1 px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600 disabled:opacity-50"
                          >
                            {attendanceLoading === meeting.id ? (
                              <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <UserCheck className="w-3 h-3" />
                            )}
                            Present
                          </button>
                          <button
                            onClick={() => markAttendance(meeting.id, false)}
                            disabled={attendanceLoading === meeting.id}
                            className="flex items-center gap-1 px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600 disabled:opacity-50"
                          >
                            {attendanceLoading === meeting.id ? (
                              <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <UserCheck className="w-3 h-3" />
                            )}
                            Absent
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Availability Section */}
                    {canShowAvailability(meeting) && (
                      <div className="flex flex-col gap-2">
                        <div className="text-xs text-gray-500 text-center">
                          Confirm Availability
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() =>
                              updateAvailability(meeting.id, "available")
                            }
                            disabled={availabilityLoading === meeting.id}
                            className="flex items-center gap-1 px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600 disabled:opacity-50"
                          >
                            {availabilityLoading === meeting.id ? (
                              <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                              "Available"
                            )}
                          </button>
                          <button
                            onClick={() =>
                              updateAvailability(meeting.id, "unavailable")
                            }
                            disabled={availabilityLoading === meeting.id}
                            className="flex items-center gap-1 px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600 disabled:opacity-50"
                          >
                            Unavailable
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Show current availability status */}
                    {!canShowAvailability(meeting) && meeting.myAvailability !== "tentative" && (
                      <div className="text-right">
                        <div className="text-xs text-gray-500">
                          My Availability
                        </div>
                        <div
                          className={`text-sm font-medium ${
                            meeting.myAvailability === "available"
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {meeting.myAvailability.charAt(0).toUpperCase() +
                            meeting.myAvailability.slice(1)}
                        </div>
                      </div>
                    )}

                    {/* View Meeting Button */}
                    <button
                      onClick={() => navigate(`/meeting/attendance/${meeting.id}`)}
                      className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
                      title="View Meeting Details"
                    >
                      <Eye className="w-4 h-4 text-gray-600" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StaffMeetingsPage;
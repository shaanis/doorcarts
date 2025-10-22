import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar,
  Clock,
  Users,
  TrendingUp,
  Bell,
  Search,
  Settings,
  User,
  BarChart3,
  CalendarDays,
  Timer,
  Award,
  Vote,
  LogOut,
} from "lucide-react";
import { database } from "../firebase";
import { ref, onValue, query, orderByChild, equalTo } from "firebase/database";

const StaffDashboard = () => {
  const navigate = useNavigate();
  const [staffData, setStaffData] = useState(null);
  const [meetings, setMeetings] = useState([]);
  const [stats, setStats] = useState({
    todayMeetings: 0,
    weekMeetings: 0,
    totalMeetings: 0,
    attendanceRate: 0,
    upcomingMeetings: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load staff data from localStorage
  useEffect(() => {
    try {
      const storedStaff = localStorage.getItem("user");
      if (storedStaff) {
        const parsed = JSON.parse(storedStaff);
        if (!parsed.uid) parsed.uid = parsed.id; // fallback if uid missing
        setStaffData(parsed);
      } else {
        setLoading(false);
        setError("User data not found. Please log in again.");
      }
    } catch (err) {
      console.error("Failed to parse staff data from localStorage", err);
      setLoading(false);
      setError("Failed to load user data.");
    }
  }, []);

useEffect(() => {
  if (!staffData?.uid) return;

  setLoading(true);

  const staffMeetingsRef = ref(database, `meetingsByStaff/${staffData.uid}`);

  const unsubscribeStaffMeetings = onValue(
    staffMeetingsRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const staffMeetings = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));
        setMeetings(staffMeetings);
        calculateStats(staffMeetings, staffData.uid);
        setLoading(false);
      } else {
        // ✅ important: stop loading and fallback
        fetchAllMeetings();
      }
    },
    (err) => {
      console.error("Error fetching staff-specific meetings:", err);
      fetchAllMeetings();
    }
  );

  // Function to fetch all meetings and filter by attendee
  const fetchAllMeetings = () => {
    const allMeetingsRef = ref(database, "meetings");

    const unsubscribeAll = onValue(
      allMeetingsRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const allMeetings = Object.keys(data).map((key) => ({
            id: key,
            ...data[key],
          }));

          const staffMeetings = allMeetings.filter((meeting) =>
            meeting.attendees &&
            meeting.attendees.some(
              (attendee) =>
                attendee.id === staffData.uid ||
                attendee.email === staffData.email
            )
          );

          setMeetings(staffMeetings);
          calculateStats(staffMeetings, staffData.uid);
        } else {
          setMeetings([]);
          calculateStats([], staffData.uid);
        }
        setLoading(false); // ✅ stop spinner
      },
      (err) => {
        setError("Failed to fetch meetings. Please check your connection.");
        console.error("Firebase fetch error:", err);
        setLoading(false);
      }
    );

    // cleanup
    return unsubscribeAll;
  };

  // cleanup both listeners
  return () => {
    unsubscribeStaffMeetings();
  };
}, [staffData]);


  // Calculate stats
  const calculateStats = (meetings, staffId) => {
    const today = new Date();
    const todayString = today.toDateString();
    
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const todayMeetings = meetings.filter(
      (m) => new Date(m.date).toDateString() === todayString
    ).length;

    const weekMeetings = meetings.filter(
      (m) => new Date(m.date) >= oneWeekAgo
    ).length;

    const upcomingMeetings = meetings
      .filter((m) => {
        const meetingDateTime = new Date(`${m.date}T${m.time}`);
        return meetingDateTime > new Date() && m.status !== "completed";
      })
      .sort(
        (a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`)
      )
      .slice(0, 5);

    const completedMeetings = meetings.filter((m) => m.status === "completed");
    const attendedMeetings = completedMeetings.filter((m) =>
      (m.attendees || []).some((a) => 
        (a.id === staffId || a.email === staffData?.email) && 
        a.attendance === "present"
      )
    );

    const attendanceRate =
      completedMeetings.length > 0
        ? Math.round((attendedMeetings.length / completedMeetings.length) * 100)
        : 0;

    setStats({
      todayMeetings,
      weekMeetings,
      totalMeetings: meetings.length,
      attendanceRate,
      upcomingMeetings,
    });
  };

  const formatTime = (time) => {
    if (!time) return "N/A";
    const [hours, minutes] = time.split(":");
    const h = parseInt(hours);
    const ampm = h >= 12 ? "PM" : "AM";
    const hr = h % 12 || 12;
    return `${hr}:${minutes} ${ampm}`;
  };

  const formatDate = (date) => {
    if (!date) return "N/A";
    const d = new Date(date);
    if (isNaN(d.getTime())) return "Invalid Date";
    
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    if (d.toDateString() === today.toDateString()) return "Today";
    if (d.toDateString() === tomorrow.toDateString()) return "Tomorrow";
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };

  if (loading)
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );

  if (error)
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center p-8 bg-white rounded-lg shadow-md">
          <p className="text-xl font-semibold text-red-600 mb-4">Error</p>
          <p className="text-gray-700">{error}</p>
          <button
            onClick={() => navigate("/login")}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go to Login
          </button>
        </div>
      </div>
    );

  if (!staffData)
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center p-8 bg-white rounded-lg shadow-md">
          <p className="text-xl font-semibold text-gray-900 mb-4">Access Denied</p>
          <p className="text-gray-700">No staff data found. Please log in.</p>
          <button
            onClick={() => navigate("/login")}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go to Login
          </button>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <User className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                  Welcome back, {staffData.fullName}
                </h1>
                <p className="text-sm text-gray-500">
                  {staffData.userType || "Staff"} • {staffData.email}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {/* <button className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors relative">
                <Bell className="w-5 h-5 text-gray-600" />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></div>
              </button>
              <button className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors">
                <Search className="w-5 h-5 text-gray-600" />
              </button> */}
              <button className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors">
                <LogOut onClick={()=>{
                  localStorage.removeItem("user");
                  navigate("/");
                }} className="w-5 h-5 text-gray-600" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats & Meetings */}
      <div className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Today's Meetings" value={stats.todayMeetings} icon={<Calendar className="w-6 h-6 text-blue-600" />} color="blue" />
          <StatCard title="This Week" value={stats.weekMeetings} icon={<CalendarDays className="w-6 h-6 text-green-600" />} color="green" />
          <StatCard title="Total Meetings" value={stats.totalMeetings} icon={<BarChart3 className="w-6 h-6 text-purple-600" />} color="purple" />
          <StatCard title="Attendance Rate" value={`${stats.attendanceRate}%`} icon={<Award className="w-6 h-6 text-amber-600" />} color="amber" />
        </div>

        {/* Upcoming Meetings + Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Upcoming Meetings */}
          <UpcomingMeetings 
            upcomingMeetings={stats.upcomingMeetings} 
            formatDate={formatDate} 
            formatTime={formatTime} 
            navigate={navigate} 
          />

          {/* Quick Actions + Performance */}
          <QuickActions stats={stats} navigate={navigate} />
        </div>
      </div>
    </div>
  );
};

// Reusable Stat Card
const StatCard = ({ title, value, icon, color }) => {
  const colorClasses = {
    blue: "bg-blue-100 text-blue-600",
    green: "bg-green-100 text-green-600",
    purple: "bg-purple-100 text-purple-600",
    amber: "bg-amber-100 text-amber-600"
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`w-12 h-12 ${colorClasses[color]} rounded-lg flex items-center justify-center`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

// Upcoming Meetings Component
const UpcomingMeetings = ({ upcomingMeetings, formatDate, formatTime, navigate }) => (
  <div className="lg:col-span-2 bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
    <div className="flex items-center justify-between mb-6">
      <h2 className="text-lg font-semibold text-gray-900">Upcoming Meetings</h2>
      <button
        onClick={() => navigate("/staff/meetings")}
        className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors"
      >
        View All
      </button>
    </div>

    {upcomingMeetings.length === 0 ? (
      <div className="text-center py-8">
        <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No Upcoming Meetings</h3>
        <p className="text-gray-500">You're all caught up for now!</p>
      </div>
    ) : (
      <div className="space-y-4">
        {upcomingMeetings.map((meeting) => (
          <div
            key={meeting.id}
            className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer border border-gray-200"
            onClick={() => navigate(`/staff/meetings`)}
          >
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-medium text-gray-900 truncate">{meeting.title || "Untitled Meeting"}</h3>
                <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {formatDate(meeting.date)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {formatTime(meeting.time)}
                  </span>
                </div>
              </div>
            </div>
            {meeting.status === "scheduled" && (
              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full whitespace-nowrap">
                Scheduled
              </span>
            )}
            {meeting.status === "completed" && (
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full whitespace-nowrap">
                Completed
              </span>
            )}
          </div>
        ))}
      </div>
    )}
  </div>
);

// Quick Actions Component
const QuickActions = ({ stats, navigate }) => (
  <div className="space-y-6">
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
      <div className="space-y-3">
        <button
          onClick={() => navigate("/staff/meetings")}
          className="w-full flex items-center justify-between p-3 text-left bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200"
        >
          <div className="flex items-center space-x-3">
            <Calendar className="w-5 h-5 text-blue-600" />
            <span className="font-medium text-gray-900">View All Meetings</span>
          </div>
        </button>
        <button 
          onClick={() => navigate("/voting/access")}
          className="w-full flex items-center justify-between p-3 text-left bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200"
        >
          <div className="flex items-center space-x-3">
            <Vote className="w-5 h-5 text-green-600" />
            <span className="font-medium text-gray-900">Polls</span>
          </div>
        </button>
        {/* <button 
          onClick={() => navigate("/staff/reports")}
          className="w-full flex items-center justify-between p-3 text-left bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200"
        >
          <div className="flex items-center space-x-3">
            <BarChart3 className="w-5 h-5 text-purple-600" />
            <span className="font-medium text-gray-900">My Reports</span>
          </div>
        </button> */}
      </div>
    </div>

    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Performance Summary</h2>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">Total Meetings</span>
          <span className="font-semibold text-gray-900">{stats.totalMeetings}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">This Week</span>
          <span className="font-semibold text-blue-600">{stats.weekMeetings}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">Attendance Rate</span>
          <span className={`font-semibold ${stats.attendanceRate >= 80 ? 'text-green-600' : stats.attendanceRate >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
            {stats.attendanceRate}%
          </span>
        </div>
        <div className="pt-2 border-t border-gray-200">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Overall Performance</span>
            <span className={`flex items-center gap-1 ${
              stats.attendanceRate >= 80 ? 'text-green-600' : 
              stats.attendanceRate >= 60 ? 'text-yellow-600' : 'text-red-600'
            }`}>
              <TrendingUp className="w-4 h-4" />
              {stats.attendanceRate >= 80 ? 'Excellent' : 
               stats.attendanceRate >= 60 ? 'Good' : 'Needs Improvement'}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

export default StaffDashboard;
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  Trash2,
  Edit,
  Plus,
  Search,
  Filter,
  Link as LinkIcon,
  Tag,
  Shield,
} from "lucide-react";
import { database } from "../firebase";
import { ref, onValue, remove, update } from "firebase/database";

const MeetingsPage = () => {
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState([]);
  const [filteredMeetings, setFilteredMeetings] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);

  const [runningTimers, setRunningTimers] = useState({});
  const runningTimersRef = useRef(runningTimers);

  useEffect(() => {
    runningTimersRef.current = runningTimers;
  }, [runningTimers]);

  // Function to check if a meeting should be expired
  const shouldBeExpired = (meeting) => {
    // Only mark as expired if status is "scheduled" and date/time has passed
    if (meeting.status !== "scheduled") {
      return false;
    }
    
    const meetingDateTime = new Date(`${meeting.date}T${meeting.time}`);
    const now = new Date();
    
    // Check if meeting date/time has passed
    return meetingDateTime < now;
  };

  // Function to update expired meetings
  const updateExpiredMeetings = async (meetingsList) => {
    const updates = {};
    let hasUpdates = false;

    meetingsList.forEach((meeting) => {
      if (shouldBeExpired(meeting)) {
        updates[`meetings/${meeting.id}/status`] = "expired";
        hasUpdates = true;
      }
    });

    if (hasUpdates) {
      try {
        await update(ref(database), updates);
      } catch (error) {
        console.error("Error updating expired meetings:", error);
      }
    }
  };

  useEffect(() => {
    const meetingsRef = ref(database, "meetings");
    const unsubscribe = onValue(meetingsRef, (snapshot) => {
      setLoading(false);
      if (snapshot.exists()) {
        const data = snapshot.val();
        const meetingsList = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));

        // Update expired meetings
        updateExpiredMeetings(meetingsList);

        const now = new Date();
        meetingsList.sort((a, b) => {
          // Sort expired meetings to the bottom
          if (a.status === "expired" && b.status !== "expired") return 1;
          if (b.status === "expired" && a.status !== "expired") return -1;
          
          if (a.status === "completed" && b.status !== "completed") return 1;
          if (b.status === "completed" && a.status !== "completed") return -1;
          
          const aDate = new Date(`${a.date}T${a.time}`);
          const bDate = new Date(`${b.date}T${b.time}`);
          const aExpired = aDate < now && a.status !== "completed";
          const bExpired = bDate < now && b.status !== "completed";
          if (aExpired && !bExpired) return 1;
          if (bExpired && !aExpired) return -1;
          return aDate - bDate;
        });
        
        setMeetings(meetingsList);
        setFilteredMeetings(meetingsList);

        const currentTime = Date.now();
        const restoredTimers = {};
        meetingsList.forEach((meeting) => {
          if (meeting.status === "in progress" && isDateToday(meeting.date)) {
            const savedStart = localStorage.getItem(`meeting_timer_${meeting.id}`);
            if (savedStart) {
              const elapsed = Math.floor((currentTime - parseInt(savedStart, 10)) / 1000);
              if (elapsed >= 0) restoredTimers[meeting.id] = elapsed;
            }
          }
        });
        if (Object.keys(restoredTimers).length > 0) setRunningTimers(restoredTimers);
      } else {
        setMeetings([]);
        setFilteredMeetings([]);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let filtered = meetings;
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
    setFilteredMeetings(filtered);
  }, [searchTerm, statusFilter, meetings]);

  useEffect(() => {
    if (Object.keys(runningTimers).length === 0) return;
    const timerId = setInterval(() => {
      setRunningTimers((prev) => {
        const newTimers = { ...prev };
        Object.keys(newTimers).forEach((id) => (newTimers[id] += 1));
        return newTimers;
      });
    }, 1000);
    return () => clearInterval(timerId);
  }, [runningTimers]);

  const handleDelete = async (id) => {
    try {
      await remove(ref(database, `meetings/${id}`));
      setShowDeleteConfirm(null);
      setMeetings((prev) => prev.filter((m) => m.id !== id));
      setFilteredMeetings((prev) => prev.filter((m) => m.id !== id));
      setRunningTimers((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      localStorage.removeItem(`meeting_timer_${id}`);
    } catch (e) {
      alert("Failed to delete meeting");
    }
  };

  const completeMeeting = async (id) => {
    setRunningTimers((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    localStorage.removeItem(`meeting_timer_${id}`);
    await update(ref(database, `meetings/${id}`), { status: "completed" });
  };

  const startMeeting = async (id) => {
    if (!(id in runningTimers)) {
      const now = Date.now();
      localStorage.setItem(`meeting_timer_${id}`, now.toString());
      setRunningTimers((prev) => ({ ...prev, [id]: 0 }));
      await update(ref(database, `meetings/${id}`), { status: "in progress" });
    }
  };

  const isDateToday = (date) => {
    const now = new Date();
    const d = new Date(date);
    return now.getFullYear() === d.getFullYear() && now.getMonth() === d.getMonth() && now.getDate() === d.getDate();
  };

  const formatDate = (date) =>
    new Date(date).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

  const formatTime = (time) => {
    const [hours, minutes] = time.split(":");
    const h = parseInt(hours);
    const ampm = h >= 12 ? "PM" : "AM";
    const hr = h % 12 || 12;
    return `${hr}:${minutes} ${ampm}`;
  };

  const formatSeconds = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const navigateToAttendance = (id) => {
    
    navigate(`/meeting/attendance/${id}`);
  };

  return (
    <div className="bg-gray-50 min-h-screen w-full relative">
      <header className="flex items-center justify-between px-4 md:px-8 py-3 bg-white shadow-sm">
        <div className="flex items-center gap-3">
          <ArrowLeft onClick={() => navigate(-1)} className="cursor-pointer w-6 h-6 text-gray-700" />
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center">
            <span className="text-white font-bold text-lg select-none">DB</span>
          </div>
          <div>
            <h1 className="text-base md:text-xl font-semibold text-gray-900">Meetings</h1>
            <p className="text-gray-500 text-sm md:text-base">Dorecart Inc.</p>
          </div>
        </div>
        <button
          onClick={() => navigate("/add-meeting")}
          className="inline-flex items-center px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700"
        >
          <Plus className="w-4 h-4 mr-2" /> New
        </button>
      </header>

      <section className="mt-6 px-4 md:px-8">
        <div className="rounded-md bg-white p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 text-gray-400" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search meetings"
              className="w-full rounded-md border border-gray-300 pl-10 pr-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-500" />
            <select
              className="rounded-md border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="scheduled">Scheduled</option>
              <option value="in progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
            </select>
          </div>
        </div>
      </section>

      <main className="mt-6 px-4 md:px-8 pb-8">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-12 h-12 border-4 border-blue-600 rounded-full animate-spin border-t-transparent" />
          </div>
        ) : filteredMeetings.length === 0 ? (
          <div className="text-center py-12 px-6">
            <Calendar className="mx-auto w-16 h-16 text-gray-300 mb-4" />
            <h2 className="text-xl mb-2 text-gray-700">No meetings found</h2>
            <p className="mb-6 text-gray-500">Try adjusting your filters or add a new meeting</p>
            <button
              onClick={() => navigate("/add-meeting")}
              className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              Add meeting
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5">
            {filteredMeetings.map((meeting) => {
              const isToday = isDateToday(meeting.date);
              const isRunning = runningTimers.hasOwnProperty(meeting.id);
              const exceeded = isRunning && runningTimers[meeting.id] >= meeting.duration * 60;

              return (
                <article
                  key={meeting.id}
                  className="border border-gray-200 rounded-md shadow-md p-6 flex flex-col md:flex-row gap-4"
                >
                  <div onClick={() => navigateToAttendance(meeting.id)} className="flex-1 min-w-0 cursor-pointer">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <h3 title={meeting.title} className="truncate text-lg font-semibold">
                        {meeting.title}
                      </h3>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold uppercase ${getBadgeColors(
                          meeting.status
                        )}`}
                      >
                        {meeting.status}
                      </span>
                      {isToday && !isRunning && meeting.status === "scheduled" && (
                        <span className="px-2 py-1 rounded-full text-xs font-semibold uppercase bg-yellow-100 text-yellow-800 select-none">
                          Starts soon
                        </span>
                      )}
                      {isToday && isRunning && meeting.status === "in progress" && (
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-semibold uppercase bg-green-100 text-green-800 select-none`}
                        >
                          In progress
                        </span>
                      )}
                      {exceeded && (
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-semibold uppercase bg-red-100 text-red-800 select-none`}
                        >
                          Time over
                        </span>
                      )}
                      {meeting.priority && (
                        <span className="px-2 py-1 rounded-full text-xs font-semibold uppercase bg-purple-100 text-purple-800 select-none flex items-center gap-1">
                          <Shield className="w-4 h-4" />
                          {meeting.priority}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-4 text-gray-600 text-sm">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-5 h-5" />
                        {formatDate(meeting.date)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-5 h-5" />
                        {formatTime(meeting.time)}
                        <span>{` (${meeting.duration} mins)`}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-5 h-5" />
                        {meeting.location}
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="w-5 h-5" />
                        {`${meeting.attendees?.length || 0} attendees`}
                      </div>
                      {meeting.meetingLink && (
                        <div className="flex items-center gap-1 text-blue-600">
                          <LinkIcon className="w-5 h-5" />
                          <a href={meeting.meetingLink} className="truncate max-w-xs underline" target="_blank" rel="noreferrer">
                            {meeting.meetingLink}
                          </a>
                        </div>
                      )}
                      {meeting.tags?.length > 0 && (
                        <div className="flex items-center gap-1">
                          <Tag className="w-5 h-5" />
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {meeting.tags.map((tag, index) => (
                              <span key={index} className="rounded bg-gray-200 px-2 py-1 text-xs">
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    {meeting.description && <p className="mt-4 text-gray-700">{meeting.description}</p>}
                    {meeting.agenda && meeting.agenda.length > 0 && (
                      <div className="mt-4">
                        <h4 className="font-semibold">Agenda</h4>
                        <ul className="list-disc list-inside">
                          {meeting.agenda.map((item, index) => (
                            <li key={index}>{item.topic}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {meeting.attendees && meeting.attendees.length > 0 && (
                      <div className="mt-4">
                        <h4 className="font-semibold">Attendees</h4>
                        <div className="flex flex-wrap gap-2">
                          {meeting.attendees.map((attendee, index) => (
                            <span key={index} className="rounded bg-gray-200 px-3 py-1 text-xs">
                              {attendee.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-4 items-center min-w-[95px]">
                    {isToday && meeting.status === "scheduled" && (
                      <button
                        onClick={() => startMeeting(meeting.id)}
                        className="rounded bg-green-700 px-4 py-2 text-white hover:bg-green-800"
                      >
                        Start
                      </button>
                    )}
                    {meeting.status === "in progress" && (
                      <>
                        <div className="mb-2 font-mono text-center select-none">{formatSeconds(runningTimers[meeting.id])}</div>
                        <button
                          onClick={() => completeMeeting(meeting.id)}
                          className="rounded bg-red-700 px-4 py-2 text-white hover:bg-red-800"
                        >
                          Stop
                        </button>
                      </>
                    )}
                    {meeting.status !== "completed" && meeting.status !== "expired" && (
                      <button
                        onClick={() => navigate(`/edit-meeting/${meeting.id}`)}
                        className="rounded p-2 text-blue-600 hover:bg-blue-100"
                      >
                        <Edit className="w-5 h-5" />
                      </button>
                    )}
                    <button
                      onClick={() => setShowDeleteConfirm(meeting.id)}
                      className="rounded p-2 text-red-600 hover:bg-red-100"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {showDeleteConfirm && (
        <div
          className="fixed inset-0 backdrop-blur-sm bg-opacity-25 z-20 flex items-center justify-center"
        >
          <div className="bg-white border border-gray-200 rounded shadow-lg p-6 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
            <p className="text-lg font-semibold mb-4">Are you sure you want to delete this meeting?</p>
            <div className="flex justify-end gap-2 mt-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="border border-gray-300 rounded px-4 py-2 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(showDeleteConfirm)}
                className="bg-red-600 hover:bg-red-700 text-white rounded px-4 py-2"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function getBadgeColors(status) {
  switch (status) {
    case "scheduled":
      return "bg-blue-100 text-blue-800";
    case "in progress":
      return "bg-green-100 text-green-800";
    case "completed":
      return "bg-green-100 text-green-800";
    case "cancelled":
      return "bg-red-100 text-red-800";
    case "expired":
      return "bg-orange-100 text-orange-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

export default MeetingsPage;
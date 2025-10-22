import {
  Users,
  Calendar,
  FileText,
  Megaphone,
  Plus,
  UserPlus,
  Book,
  LogOut,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { database } from "../firebase";
import { ref, onValue, off } from "firebase/database";

const DirectorsBoardUI = () => {
  const navigate = useNavigate();

  // 🔹 Local state for counts
  const [counts, setCounts] = useState({
    directors: 0,
    meetings: 0,
    polls: 0,
    news: 0,
    documents: 0,
  });

  // 🔹 Fetch data from Firebase
  useEffect(() => {
    const staffRef = ref(database, "staff");
    const meetingsRef = ref(database, "meetings");
    const votingsRef = ref(database, "votings");
    const newsRef = ref(database, "news");
    const docsRef = ref(database, "documents");

    const staffCb = onValue(staffRef, (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        const directors = Object.values(data).length; // total directors
        setCounts((prev) => ({ ...prev, directors }));
      }
    });

    const meetingsCb = onValue(meetingsRef, (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        const meetings = Object.values(data).filter(
          (m) => m.status === "scheduled"
        ).length;
        setCounts((prev) => ({ ...prev, meetings }));
      }
    });

    const votingsCb = onValue(votingsRef, (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        setCounts((prev) => ({ ...prev, polls: Object.keys(data).length }));
      }
    });

    const newsCb = onValue(newsRef, (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        setCounts((prev) => ({ ...prev, news: Object.keys(data).length }));
      }
    });

    const docsCb = onValue(docsRef, (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        setCounts((prev) => ({
          ...prev,
          documents: Object.keys(data).length,
        }));
      }
    });

    // ✅ cleanup listeners
    return () => {
      off(staffRef, staffCb);
      off(meetingsRef, meetingsCb);
      off(votingsRef, votingsCb);
      off(newsRef, newsCb);
      off(docsRef, docsCb);
    };
  }, []);

  // 🔹 Handlers
  const handleViewDirectors = () => navigate("/directors");
  const handleViewMeetings = () => navigate("/meetings");
  const handleViewVotings = () => navigate("/voting/all");
  const handleViewNews = () => navigate("/news");
  const handleScheduleMeeting = () => navigate("/add-meeting");
  const handleCreateNews = () => navigate("/add-news");
  const handleAddDirector = () => navigate("/directors/add");
  const handleAnalytics = () => navigate("/documents/all");

  return (
    <div className="bg-gray-900 min-h-screen text-gray-100 flex flex-col">
      {/* Header */}
      <header className="flex items-center px-4 py-6 bg-gray-900 border-b border-gray-700 justify-between">
        <div>
          <h1 className="text-xl ps-10 md:text-2xl font-bold">Admin</h1>
          <p className="text-gray-400 ps-10 text-sm md:text-base">Dorecarts Inc.</p>
        </div>
        <button onClick={()=>{
          localStorage.removeItem("user");
          navigate("/");
        }} className="flex items-center text-gray-400 hover:text-white transition-colors">
          <LogOut/>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8">
        {/* Board Overview */}
        <div className="relative p-6 md:p-10 bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl shadow-xl">
          <div className="relative z-10">
            <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-2">
              Welcome to the Boardroom
            </h2>
            <p className="text-gray-300 max-w-prose mb-6">
              Manage all board-related activities, from scheduling meetings to
              viewing key analytics and news.
            </p>
            <div className="flex flex-wrap gap-4">
              <button
                onClick={handleScheduleMeeting}
                className="flex items-center px-6 py-3 bg-purple-600 text-white rounded-full font-semibold hover:bg-purple-700 transition-colors"
              >
                <Plus className="w-5 h-5 mr-2" /> Schedule Meeting
              </button>
              <button
                onClick={handleViewMeetings}
                className="flex items-center px-6 py-3 bg-gray-700 text-gray-300 rounded-full font-semibold hover:bg-gray-600 transition-colors"
              >
                <Calendar className="w-5 h-5 mr-2" /> View Meetings
              </button>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-8">
          {/* Directors */}
          <div
            className="bg-gray-800 rounded-xl p-6 flex flex-col items-start cursor-pointer transition-transform transform hover:scale-105"
            onClick={handleViewDirectors}
          >
            <div className="flex items-center justify-center w-12 h-12 bg-blue-500/20 rounded-xl mb-3">
              <Users className="w-6 h-6 text-blue-400" />
            </div>
            <div className="text-3xl font-bold text-white">{counts.directors}</div>
            <div className="text-gray-400 text-sm mt-1">Total Members</div>
          </div>

          {/* Meetings */}
          <div
            className="bg-gray-800 rounded-xl p-6 flex flex-col items-start cursor-pointer transition-transform transform hover:scale-105"
            onClick={handleViewMeetings}
          >
            <div className="flex items-center justify-center w-12 h-12 bg-green-500/20 rounded-xl mb-3">
              <Calendar className="w-6 h-6 text-green-400" />
            </div>
            <div className="text-3xl font-bold text-white">{counts.meetings}</div>
            <div className="text-gray-400 text-sm mt-1">Meetings</div>
          </div>

          {/* Polls */}
          <div
            className="bg-gray-800 rounded-xl p-6 flex flex-col items-start cursor-pointer transition-transform transform hover:scale-105"
            onClick={handleViewVotings}
          >
            <div className="flex items-center justify-center w-12 h-12 bg-orange-500/20 rounded-xl mb-3">
              <FileText className="w-6 h-6 text-orange-400" />
            </div>
            <div className="text-3xl font-bold text-white">{counts.polls}</div>
            <div className="text-gray-400 text-sm mt-1">Polls</div>
          </div>

          {/* News */}
          <div
            className="bg-gray-800 rounded-xl p-6 flex flex-col items-start cursor-pointer transition-transform transform hover:scale-105"
            onClick={handleViewNews}
          >
            <div className="flex items-center justify-center w-12 h-12 bg-red-500/20 rounded-xl mb-3">
              <Megaphone className="w-6 h-6 text-red-400" />
            </div>
            <div className="text-3xl font-bold text-white">{counts.news}</div>
            <div className="text-gray-400 text-sm mt-1">Latest News</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-12">
          <h3 className="text-xl font-semibold text-white mb-6">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div
              className="bg-gray-800 rounded-xl p-6 text-center cursor-pointer hover:bg-gray-700 transition-colors"
              onClick={handleScheduleMeeting}
            >
              <div className="flex items-center justify-center w-16 h-16 bg-purple-600/20 rounded-full mb-4 mx-auto">
                <Plus className="w-8 h-8 text-purple-400" />
              </div>
              <div className="text-purple-400 font-medium">Schedule Meeting</div>
            </div>

            <div
              className="bg-gray-800 rounded-xl p-6 text-center cursor-pointer hover:bg-gray-700 transition-colors"
              onClick={handleCreateNews}
            >
              <div className="flex items-center justify-center w-16 h-16 bg-green-600/20 rounded-full mb-4 mx-auto">
                <Megaphone className="w-8 h-8 text-green-400" />
              </div>
              <div className="text-green-400 font-medium">Create News</div>
            </div>

            <div
              className="bg-gray-800 rounded-xl p-6 text-center cursor-pointer hover:bg-gray-700 transition-colors"
              onClick={handleAddDirector}
            >
              <div className="flex items-center justify-center w-16 h-16 bg-blue-600/20 rounded-full mb-4 mx-auto">
                <UserPlus className="w-8 h-8 text-blue-400" />
              </div>
              <div className="text-blue-400 font-medium">Add Director</div>
            </div>

            <div
              className="bg-gray-800 rounded-xl p-6 text-center cursor-pointer hover:bg-gray-700 transition-colors"
              onClick={handleAnalytics}
            >
              <div className="flex items-center justify-center w-16 h-16 bg-orange-600/20 rounded-full mb-4 mx-auto">
                <Book className="w-8 h-8 text-orange-400" />
              </div>
              <div className="text-orange-400 font-medium">
                View Documents ({counts.documents})
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default DirectorsBoardUI;

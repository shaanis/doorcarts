import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ref, onValue, off } from "firebase/database";
import { database, auth } from "../firebase";

const VotingDetails = () => {
  const { pollId } = useParams();
  const navigate = useNavigate();
  const [voting, setVoting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [timeRemaining, setTimeRemaining] = useState("");

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Fetch voting details
  useEffect(() => {
    if (!pollId) return;

    const votingRef = ref(database, `votings/${pollId}`);
    const fetchVoting = onValue(votingRef, (snapshot) => {
      try {
        const data = snapshot.val();
        if (data) {
          // Attach voters to options
          const optionsWithVoters = (data.options || []).map((option, idx) => {
            // match against option index (since votes store optionId as string index)
            const voters =
              Object.entries(data.votes || {})
                .filter(([_, v]) => v.optionId === idx.toString())
                .map(([uid, v]) => ({
                  id: uid,
                  name: v.userName,
                  votedAt: v.votedAt,
                })) || [];

            return {
              ...option,
              voters,
            };
          });

          setVoting({
            id: pollId,
            ...data,
            options: optionsWithVoters,
            totalParticipants: Object.keys(data.votes || {}).length,
          });
        } else {
          setVoting(null);
        }
        setLoading(false);
      } catch (error) {
        console.error("Error fetching voting details:", error);
        setLoading(false);
      }
    });

    return () => off(votingRef, "value", fetchVoting);
  }, [pollId]);

  // Calculate time remaining
  useEffect(() => {
    if (!voting || !voting.endsAt) return;

    const calculateTimeRemaining = () => {
      const now = new Date();
      const endDate = new Date(voting.endsAt);
      const timeDiff = endDate - now;

      if (timeDiff > 0) {
        const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
        const hours = Math.floor(
          (timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
        );
        const minutes = Math.floor(
          (timeDiff % (1000 * 60 * 60)) / (1000 * 60)
        );

        if (days > 0) {
          setTimeRemaining(`${days}d ${hours}h ${minutes}m remaining`);
        } else if (hours > 0) {
          setTimeRemaining(`${hours}h ${minutes}m remaining`);
        } else {
          setTimeRemaining(`${minutes}m remaining`);
        }
      } else {
        setTimeRemaining("Poll ended");
      }
    };

    calculateTimeRemaining();
    const interval = setInterval(calculateTimeRemaining, 60000);
    return () => clearInterval(interval);
  }, [voting]);

  const calculatePercentage = (votes, total) => {
    return total > 0 ? Math.round((votes / total) * 100) : 0;
  };

  const getLeadingOption = () => {
    if (!voting || !voting.options) return null;
    return voting.options.reduce((prev, current) =>
      (prev.votes || 0) > (current.votes || 0) ? prev : current
    );
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "participants", label: "Participants", icon: "👥" },
  ];

  const getTotalVotes = () => voting?.totalVotes || 0;
  const getOptions = () => voting?.options || [];

  // Voting option component
  const DetailedVotingOption = ({ option, totalVotes, rank }) => {
    const percentage = calculatePercentage(option.votes || 0, totalVotes);
    const leadingOption = getLeadingOption();
    const isLeading = leadingOption && option.id === leadingOption.id;
    const voters = option.voters || [];

    return (
      <div className="border border-gray-200 rounded-lg p-4 mb-4 hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                isLeading ? "bg-blue-600" : "bg-gray-400"
              }`}
            >
              {rank}
            </div>
            <h4 className="text-lg font-semibold text-gray-900">
              {option.text || "Untitled Option"}
            </h4>
            {isLeading && (
              <span className="px-2 py-1 text-xs font-medium bg-blue-50 text-blue-700 rounded-full border border-blue-200">
                Leading
              </span>
            )}
          </div>
          <div className="text-right">
            <div className="text-xl font-bold text-gray-900">
              {option.votes || 0}
            </div>
            <div className="text-sm text-gray-500">{percentage}%</div>
          </div>
        </div>

        <div className="w-full bg-gray-200 rounded-full h-3 mb-3">
          <div
            className="bg-blue-600 h-3 rounded-full transition-all duration-500"
            style={{ width: `${percentage}%` }}
          />
        </div>

        <div className="text-sm text-gray-600">
          Recent voters:{" "}
          {voters.length > 0
            ? voters
                .slice(0, 3)
                .map((voter) => voter?.name || "Anonymous")
                .join(", ") +
              (voters.length > 3 ? ` and ${voters.length - 3} others` : "")
            : "No voters yet"}
        </div>
      </div>
    );
  };

  const ParticipantsList = () => {
    const allVoters = getOptions()
      .flatMap((option) =>
        (option.voters || []).map((voter) => ({
          ...voter,
          choice: option.text || "Unknown Option",
        }))
      )
      .sort((a, b) => new Date(b.votedAt) - new Date(a.votedAt));

    if (allVoters.length === 0) {
      return (
        <div className="text-center py-8 text-gray-500">No participants yet</div>
      );
    }

    return (
      <div className="space-y-3">
        {allVoters.map((voter, index) => (
          <div
            key={index}
            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
          >
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-sm font-medium text-blue-600">
                  {(voter.name || "A").charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <p className="font-medium text-gray-900">
                  {voter.name || "Anonymous"}
                </p>
                
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">{voter.choice}</p>
              <p className="text-xs text-gray-500">
                {new Date(voter.votedAt).toLocaleString()}
              </p>
            </div>
          </div>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading voting details...</p>
        </div>
      </div>
    );
  }

  if (!voting) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Poll not found
          </h3>
          <p className="text-gray-500 mb-6">
            The requested voting poll could not be found.
          </p>
          <button
            onClick={() => navigate("/voting")}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const totalVotes = getTotalVotes();
  const options = getOptions();
  const totalParticipants = voting.totalParticipants || 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <button
                    onClick={() => navigate("/voting")}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    ← Back to Dashboard
                  </button>
                  <span className="text-gray-300">|</span>
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      voting.status === "active"
                        ? "bg-green-50 text-green-700 border border-green-200"
                        : "bg-gray-50 text-gray-700 border border-gray-200"
                    }`}
                  >
                    {voting.status === "active" ? "Active" : "Completed"}
                  </span>
                </div>
                <h1 className="text-3xl font-bold text-gray-900 mb-3">
                  {voting.title || "Untitled Poll"}
                </h1>
                <p className="text-gray-600 text-lg leading-relaxed mb-4">
                  {voting.description || "No description provided"}
                </p>

                <div className="flex items-center space-x-6 text-sm text-gray-500">
                  <span className="flex items-center space-x-1">
                    <span className="font-medium text-gray-900">
                      {totalVotes}
                    </span>
                    <span>total votes</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <span className="font-medium text-gray-900">
                      {totalParticipants}
                    </span>
                    <span>participants</span>
                  </span>
                  <span>
                    Created by {voting.author || voting.createdBy || "Unknown"}
                  </span>
                  <span className="font-medium text-blue-600">
                    {timeRemaining}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                <span className="flex items-center space-x-2">
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                </span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "overview" && (
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Voting Results
            </h3>
            <div className="space-y-4">
              {options
                .sort((a, b) => (b.votes || 0) - (a.votes || 0))
                .map((option, index) => (
                  <DetailedVotingOption
                    key={option.id || index}
                    option={option}
                    totalVotes={totalVotes}
                    rank={index + 1}
                  />
                ))}
            </div>
          </div>
        )}

        {activeTab === "participants" && (
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">
              Participants ({totalParticipants})
            </h3>
            <ParticipantsList />
          </div>
        )}
      </div>
    </div>
  );
};

export default VotingDetails;

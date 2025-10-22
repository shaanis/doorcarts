import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ref, onValue, off, update, push, set } from 'firebase/database'; 
import { onAuthStateChanged } from 'firebase/auth';
import { auth, database } from '../firebase'; 

const VotingAccess = () => {
  const [votings, setVotings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [selectedVoting, setSelectedVoting] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [voteSuccess, setVoteSuccess] = useState(false);
  const navigate = useNavigate();

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        navigate('/auth');
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  // Fetch all active votings from Firebase
  useEffect(() => {
    if (!user) return;

    const votingsRef = ref(database, 'votings');
    
    const fetchVotings = onValue(votingsRef, (snapshot) => {
      try {
        const data = snapshot.val();
        if (data) {
          const votingList = Object.keys(data).map(key => ({
            id: key,
            ...data[key]
          })).filter(voting => 
            voting.status === 'active' && 
            new Date(voting.endsAt) > new Date() // Only show active, non-expired polls
          );
          
          // Check if user has voted in each poll
          const votingsWithVoteStatus = votingList.map(voting => ({
            ...voting,
            userHasVoted: voting.votes && voting.votes[user.uid] !== undefined
          }));
          
          setVotings(votingsWithVoteStatus);
        } else {
          setVotings([]);
        }
        setLoading(false);
      } catch (error) {
        console.error('Error fetching votings:', error);
        setLoading(false);
      }
    }, (error) => {
      console.error('Error with Firebase listener:', error);
      setLoading(false);
    });

    return () => off(votingsRef, 'value', fetchVotings);
  }, [user]);

  // Handle voting submission
  const handleVote = async () => {
    if (!selectedVoting || !selectedOption || !user) return;

    try {
      const votingRef = ref(database, `votings/${selectedVoting.id}`);
      
      // Update voting data
      const updates = {
        totalVotes: (selectedVoting.totalVotes || 0) + 1,
        [`options/${selectedOption}/votes`]: (selectedVoting.options[selectedOption].votes || 0) + 1,
        [`votes/${user.uid}`]: {
          optionId: selectedOption,
          votedAt: new Date().toISOString(),
          userName: user.displayName || user.email
        }
      };

      await update(votingRef, updates);
      
      // Record vote in user's voting history
const userVoteRef = push(ref(database, `userVotes/${user.uid}`));
await set(userVoteRef, {
  votingId: selectedVoting.id,
  votingTitle: selectedVoting.title,
  optionId: selectedOption,
  optionText: selectedVoting.options[selectedOption].text,
  votedAt: new Date().toISOString()
});


      setVoteSuccess(true);
      setHasVoted(true);
      
      // Update local state
      const updatedVotings = votings.map(voting => 
        voting.id === selectedVoting.id 
          ? { 
              ...voting, 
              userHasVoted: true,
              totalVotes: (voting.totalVotes || 0) + 1,
              options: voting.options.map((opt, index) => 
                index === parseInt(selectedOption) 
                  ? { ...opt, votes: (opt.votes || 0) + 1 }
                  : opt
              )
            }
          : voting
      );
      setVotings(updatedVotings);

      // Reset after 3 seconds
      setTimeout(() => {
        setVoteSuccess(false);
        setSelectedVoting(null);
        setSelectedOption(null);
      }, 3000);

    } catch (error) {
      console.error('Error submitting vote:', error);
      alert('Error submitting vote. Please try again.');
    }
  };

  // Open voting modal
  const openVotingModal = (voting) => {
    if (voting.userHasVoted) {
      setSelectedVoting(voting);
      setHasVoted(true);
    } else {
      setSelectedVoting(voting);
      setSelectedOption(null);
      setHasVoted(false);
      setVoteSuccess(false);
    }
  };

  // Close voting modal
  const closeModal = () => {
    setSelectedVoting(null);
    setSelectedOption(null);
    setHasVoted(false);
    setVoteSuccess(false);
  };

  // Calculate percentage for results
  const calculatePercentage = (votes, totalVotes) => {
    if (totalVotes === 0) return 0;
    return Math.round((votes / totalVotes) * 100);
  };

  // Get unique categories
  const categories = ['all', ...new Set(votings.map(voting => voting.category).filter(Boolean))];

  // Filter and sort votings
  const filteredVotings = votings
    .filter(voting => 
      voting.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
      (filterCategory === 'all' || voting.category === filterCategory)
    )
    .sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'mostVotes') return (b.totalVotes || 0) - (a.totalVotes || 0);
      if (sortBy === 'leastVotes') return (a.totalVotes || 0) - (b.totalVotes || 0);
      return 0;
    });

  // Calculate days remaining
  const getDaysRemaining = (endDate) => {
    const today = new Date();
    const end = new Date(endDate);
    const diffTime = end - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  // Loading component
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading available polls...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-lg shadow-sm border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="mb-6 lg:mb-0">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Available Polls
              </h1>
              <p className="text-slate-600 mt-2">Participate in community voting and make your voice heard</p>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-sm text-slate-600">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <span>Active Polls: {votings.length}</span>
              </div>
              {user && (
                <div className="flex items-center space-x-2 bg-slate-100 px-3 py-2 rounded-lg">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                    {user.displayName ? user.displayName.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-medium text-slate-700">
                    {user.displayName || user.email}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters and Search */}
        <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Search Polls</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search by title..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <svg className="w-5 h-5 text-slate-400 absolute right-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Filter by Category</label>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Categories</option>
                {categories.filter(cat => cat !== 'all').map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>

            {/* Sort Options */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Sort by</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="mostVotes">Most Votes</option>
                <option value="leastVotes">Least Votes</option>
              </select>
            </div>
          </div>
        </div>

        {/* Voting Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVotings.length > 0 ? (
            filteredVotings.map((voting) => (
              <div key={voting.id} className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 hover:shadow-md transition-all duration-300 transform hover:-translate-y-1">
                <div className="p-6">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-slate-900 mb-2 line-clamp-2">{voting.title}</h3>
                      <p className="text-slate-600 text-sm line-clamp-2">{voting.description}</p>
                    </div>
                    {voting.userHasVoted && (
                      <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Voted
                      </span>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="text-center p-2 bg-slate-50 rounded-lg">
                      <div className="text-lg font-bold text-slate-900">{voting.totalVotes || 0}</div>
                      <div className="text-xs text-slate-500">Total Votes</div>
                    </div>
                    <div className="text-center p-2 bg-slate-50 rounded-lg">
                      <div className="text-lg font-bold text-slate-900">{getDaysRemaining(voting.endsAt)}</div>
                      <div className="text-xs text-slate-500">Days Left</div>
                    </div>
                  </div>

                  {/* Progress Bars for Top 2 Options */}
                  {voting.options && voting.options.slice(0, 2).map((option, index) => (
                    <div key={index} className="mb-2">
                      <div className="flex justify-between text-xs text-slate-600 mb-1">
                        <span className="truncate">{option.text}</span>
                        <span>{calculatePercentage(option.votes || 0, voting.totalVotes || 1)}%</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${calculatePercentage(option.votes || 0, voting.totalVotes || 1)}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}

                  {/* Action Button */}
                  <button
                    onClick={() => openVotingModal(voting)}
                    disabled={voting.userHasVoted}
                    className={`w-full mt-4 py-3 rounded-xl font-semibold transition-all duration-200 ${
                      voting.userHasVoted
                        ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white cursor-default '
                        : 'bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white hover:shadow-lg transform hover:-translate-y-0.5'
                    }`}
                  >
                    {voting.userHasVoted ? 'voted' : 'Vote Now'}
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full text-center py-16">
              <div className="max-w-md mx-auto">
                <div className="mx-auto w-24 h-24 bg-gradient-to-br from-slate-100 to-blue-100 rounded-2xl flex items-center justify-center mb-6">
                  <svg className="w-12 h-12 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">No polls available</h3>
                <p className="text-slate-500 mb-6">There are currently no active polls to vote on.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Voting Modal */}
      {selectedVoting && (
        <div className="fixed inset-0  backdrop-blur-lg bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-slate-900">{selectedVoting.title}</h3>
                <button
                  onClick={closeModal}
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
                  </svg>
                </button>
              </div>

              <p className="text-slate-600 mb-6">{selectedVoting.description}</p>

              {/* Vote Success Message */}
              {voteSuccess && (
                <div className="mb-4 p-4 bg-green-100 border border-green-200 rounded-xl">
                  <div className="flex items-center">
                    <svg className="w-5 h-5 text-green-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                    </svg>
                    <span className="text-green-700 font-medium">Vote submitted successfully!</span>
                  </div>
                </div>
              )}

              {/* Voting Options or Results */}
              <div className="space-y-3">
                {hasVoted ? (
                  // Results View
                  <>
                    <h4 className="font-semibold text-slate-900 mb-4">Poll Results</h4>
                    {selectedVoting.options && selectedVoting.options.map((option, index) => (
                      <div key={index} className="p-3 border border-slate-200 rounded-lg">
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-medium text-slate-900">{option.text}</span>
                          <span className="text-sm text-slate-600">
                            {option.votes || 0} votes ({calculatePercentage(option.votes || 0, selectedVoting.totalVotes || 1)}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-3">
                          <div 
                            className="bg-gradient-to-r from-blue-500 to-purple-500 h-3 rounded-full transition-all duration-500"
                            style={{ width: `${calculatePercentage(option.votes || 0, selectedVoting.totalVotes || 1)}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </>
                ) : (
                  // Voting Options
                  <>
                    <h4 className="font-semibold text-slate-900 mb-4">Select your choice:</h4>
                    {selectedVoting.options && selectedVoting.options.map((option, index) => (
                      <button
                        key={index}
                        onClick={() => setSelectedOption(index.toString())}
                        className={`w-full p-4 text-left rounded-xl border transition-all duration-200 ${
                          selectedOption === index.toString()
                            ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                            : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center">
                          <div className={`w-5 h-5 rounded-full border-2 mr-3 ${
                            selectedOption === index.toString()
                              ? 'border-blue-500 bg-blue-500'
                              : 'border-slate-300'
                          }`}></div>
                          <span className="font-medium">{option.text}</span>
                        </div>
                      </button>
                    ))}
                  </>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3 mt-6">
                {!hasVoted && !voteSuccess && (
                  <>
                    <button
                      onClick={closeModal}
                      className="flex-1 py-3 px-4 border border-slate-300 text-slate-700 rounded-xl font-medium hover:bg-slate-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleVote}
                      disabled={!selectedOption}
                      className={`flex-1 py-3 px-4 rounded-xl font-medium text-white transition-all duration-200 ${
                        selectedOption
                          ? 'bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 shadow-lg hover:shadow-xl'
                          : 'bg-slate-300 cursor-not-allowed'
                      }`}
                    >
                      Submit Vote
                    </button>
                  </>
                )}
                {(hasVoted || voteSuccess) && (
                  <button
                    onClick={closeModal}
                    className="flex-1 py-3 px-4 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl font-medium hover:from-blue-600 hover:to-purple-600 transition-all duration-200"
                  >
                    Close
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VotingAccess;
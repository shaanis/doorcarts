import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ref, onValue, off, remove } from 'firebase/database';
import { database } from '../firebase';
import { auth } from '../firebase';

const VotingList = () => {
  const [votings, setVotings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const navigate = useNavigate();

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Fetch votings from Firebase Realtime Database
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const votingsRef = ref(database, 'votings');
    
    const fetchVotings = onValue(votingsRef, (snapshot) => {
      try {
        const data = snapshot.val();
        if (data) {
          const votingList = Object.keys(data).map(key => ({
            id: key,
            ...data[key]
          }))
          console.log(votingList);
          
          
          setVotings(votingList);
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

    // Cleanup listener
    return () => off(votingsRef, 'value', fetchVotings);
  }, [user]);

  // Handle delete voting from Firebase
  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this voting?')) {
      try {
        const votingRef = ref(database, `votings/${id}`);
        await remove(votingRef);
      } catch (error) {
        console.error('Error deleting voting:', error);
        alert('Error deleting voting. Please try again.');
      }
    }
  };

  // Handle edit voting
  const handleEdit = (id) => {
    navigate(`/edit-voting/${id}`);
  };

  // Handle view details
  const handleViewDetails = (id) => {
    navigate(`/voting/${id}`);
  };

  // Calculate days remaining with proper date handling
  const getDaysRemaining = (endDate) => {
    if (!endDate) return 0;
    
    try {
      const today = new Date();
      let end;
      
      // Handle different date formats from your Firebase data
      if (typeof endDate === 'number') {
        end = new Date(endDate);
      } else if (typeof endDate === 'string') {
        end = new Date(endDate);
        // If it's an invalid date, try parsing as timestamp
        if (isNaN(end.getTime())) {
          end = new Date(parseInt(endDate));
        }
      } else {
        return 0;
      }
      
      const diffTime = end.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays > 0 ? diffDays : 0;
    } catch (error) {
      console.error('Error calculating days remaining:', error);
      return 0;
    }
  };

  // Get actual status based on end date
  const getActualStatus = (voting) => {
    if (voting.status === 'completed') return 'completed';
    
    const daysRemaining = getDaysRemaining(voting.endsAt);
    if (daysRemaining <= 0) return 'expired';
    
    return voting.status || 'active';
  };

  // Filter and sort votings
  const filteredVotings = votings
    .filter(voting => {
      if (filterStatus === 'all') return true;
      const actualStatus = getActualStatus(voting);
      return actualStatus === filterStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') {
        return (b.createdAt || 0) - (a.createdAt || 0);
      }
      if (sortBy === 'oldest') {
        return (a.createdAt || 0) - (b.createdAt || 0);
      }
      if (sortBy === 'mostVotes') {
        return (b.totalVotes || 0) - (a.totalVotes || 0);
      }
      if (sortBy === 'leastVotes') {
        return (a.totalVotes || 0) - (b.totalVotes || 0);
      }
      return 0;
    });

  // Format date for display - improved to handle various formats
  const formatDate = (dateValue) => {
    if (!dateValue) return 'N/A';
    
    try {
      let date;
      
      if (typeof dateValue === 'number') {
        date = new Date(dateValue);
      } else if (typeof dateValue === 'string') {
        date = new Date(dateValue);
        // If invalid, try parsing as timestamp
        if (isNaN(date.getTime())) {
          date = new Date(parseInt(dateValue));
        }
      } else {
        return 'Invalid Date';
      }
      
      if (isNaN(date.getTime())) {
        return 'Invalid Date';
      }
      
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Invalid Date';
    }
  };

  // Status badge component
  const StatusBadge = ({ voting }) => {
    const actualStatus = getActualStatus(voting);
    const daysRemaining = getDaysRemaining(voting.endsAt);
    
    const statusConfig = {
      active: {
        bg: 'bg-gradient-to-r from-green-100 to-emerald-100',
        text: 'text-green-700',
        border: 'border border-green-200',
        dot: 'bg-green-500 animate-pulse',
        label: 'Active'
      },
      completed: {
        bg: 'bg-gradient-to-r from-gray-100 to-slate-100',
        text: 'text-gray-700',
        border: 'border border-gray-200',
        dot: 'bg-gray-400',
        label: 'Completed'
      },
      expired: {
        bg: 'bg-gradient-to-r from-red-100 to-orange-100',
        text: 'text-red-700',
        border: 'border border-red-200',
        dot: 'bg-red-500',
        label: 'Expired'
      }
    };

    const config = statusConfig[actualStatus] || statusConfig.completed;

    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.text} ${config.border}`}>
        <span className={`w-2 h-2 rounded-full mr-2 ${config.dot}`}></span>
        {config.label}
        {actualStatus === 'active' && daysRemaining > 0 && (
          <span className="ml-2">({daysRemaining}d left)</span>
        )}
      </span>
    );
  };

  // Action Button Component
  const ActionButton = ({ onClick, icon, label, color }) => (
    <button
      onClick={onClick}
      className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-all duration-200 hover:shadow-md ${color}`}
    >
      {icon}
      <span className="text-sm font-medium">{label}</span>
    </button>
  );

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading your voting polls...</p>
        </div>
      </div>
    );
  }

  // Not authenticated state
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="max-w-md mx-auto">
            <div className="mx-auto w-24 h-24 bg-gradient-to-br from-red-100 to-orange-100 rounded-2xl flex items-center justify-center mb-6">
              <svg className="w-12 h-12 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Authentication Required</h3>
            <p className="text-slate-500 mb-6">Please sign in to view your voting polls.</p>
            <Link to="/login" className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 shadow-lg hover:shadow-xl">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header Section */}
      <div className="bg-white/80 backdrop-blur-lg shadow-sm border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Voting Polls
              </h1>
              <p className="text-slate-600 mt-2">Manage and monitor all your voting polls</p>
            </div>
            <Link to="/voting/add" className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5">
              <span className="flex items-center space-x-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/>
                </svg>
                <span>Create New Poll</span>
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6 hover:shadow-md transition-shadow duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">Total Polls</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">{votings.length}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-xl">
                <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"/>
                </svg>
              </div>
            </div>
          </div>
          
          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6 hover:shadow-md transition-shadow duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">Active Polls</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {votings.filter(v => getActualStatus(v) === 'active').length}
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-xl">
                <svg className="w-6 h-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              </div>
            </div>
          </div>
          
          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6 hover:shadow-md transition-shadow duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">Total Votes</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {votings.reduce((sum, voting) => sum + (voting.totalVotes || 0), 0)}
                </p>
              </div>
              <div className="p-3 bg-purple-100 rounded-xl">
                <svg className="w-6 h-6 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z"/>
                </svg>
              </div>
            </div>
          </div>
          
          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6 hover:shadow-md transition-shadow duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">Completed/Expired</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {votings.filter(v => getActualStatus(v) === 'completed' || getActualStatus(v) === 'expired').length}
                </p>
              </div>
              <div className="p-3 bg-slate-100 rounded-xl">
                <svg className="w-6 h-6 text-slate-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"/>
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Controls */}
        <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex flex-col sm:flex-row sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
              {/* Status Filter */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Filter by Status</label>
                <div className="flex space-x-2">
                  {['all', 'active', 'completed', 'expired'].map((status) => (
                    <button
                      key={status}
                      onClick={() => setFilterStatus(status)}
                      className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                        filterStatus === status
                          ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg'
                          : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
                      }`}
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sort Options */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Sort by</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="mostVotes">Most Votes</option>
                  <option value="leastVotes">Least Votes</option>
                </select>
              </div>
            </div>

            <div className="text-sm text-slate-600">
              Showing <span className="font-semibold text-slate-900">{filteredVotings.length}</span> of{' '}
              <span className="font-semibold text-slate-900">{votings.length}</span> polls
            </div>
          </div>
        </div>

        {/* Voting List */}
        <div className="space-y-4">
          {filteredVotings.length > 0 ? (
            filteredVotings.map((voting) => (
              <div key={voting.id} className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 hover:shadow-md transition-all duration-300 transform hover:-translate-y-0.5">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start space-x-4 flex-1">
                      <div className="p-3 bg-gradient-to-br from-blue-100 to-purple-100 rounded-xl">
                        <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                        </svg>
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-slate-900 mb-1">{voting.title || 'Untitled Poll'}</h3>
                        <p className="text-slate-600 text-sm">{voting.description || 'No description provided'}</p>
                        <div className="flex items-center space-x-4 mt-2">
                          <span className="text-xs text-slate-500">
                            {voting.options ? voting.options.length : 0} options
                          </span>
                          <span className="text-xs text-slate-500">
                            ID: {voting.id}
                          </span>
                        </div>
                      </div>
                    </div>
                    <StatusBadge voting={voting} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="text-center p-3 bg-slate-50 rounded-lg">
                      <div className="text-2xl font-bold text-slate-900">{voting.totalVotes || 0}</div>
                      <div className="text-xs text-slate-500 font-medium">Total Votes</div>
                    </div>
                    <div className="text-center p-3 bg-slate-50 rounded-lg">
                      <div className="text-sm font-semibold text-slate-900">{formatDate(voting.createdAt)}</div>
                      <div className="text-xs text-slate-500 font-medium">Start Date</div>
                    </div>
                    <div className="text-center p-3 bg-slate-50 rounded-lg">
                      <div className="text-sm font-semibold text-slate-900">{formatDate(voting.endsAt)}</div>
                      <div className="text-xs text-slate-500 font-medium">End Date</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <div className="flex items-center space-x-2 text-sm text-slate-500">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd"/>
                      </svg>
                      <span>Created {formatDate(voting.createdAt)}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <ActionButton
                        onClick={() => handleViewDetails(voting.id)}
                        icon={
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                          </svg>
                        }
                        label="View Details"
                        color="text-blue-600 hover:bg-blue-50"
                      />
                      <ActionButton
                        onClick={() => handleEdit(voting.id)}
                        icon={
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                          </svg>
                        }
                        label="Edit"
                        color="text-green-600 hover:bg-green-50"
                      />
                      <ActionButton
                        onClick={() => handleDelete(voting.id)}
                        icon={
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                          </svg>
                        }
                        label="Delete"
                        color="text-red-600 hover:bg-red-50"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-16">
              <div className="max-w-md mx-auto">
                <div className="mx-auto w-24 h-24 bg-gradient-to-br from-blue-100 to-purple-100 rounded-2xl flex items-center justify-center mb-6">
                  <svg className="w-12 h-12 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">No voting polls found</h3>
                <p className="text-slate-500 mb-6">
                  {filterStatus === 'all' 
                    ? "Get started by creating your first voting poll." 
                    : `No ${filterStatus} polls found.`}
                </p>
                <Link to="/voting/add" className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 shadow-lg hover:shadow-xl">
                  Create New Poll
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VotingList;
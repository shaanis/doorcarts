import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ref, get, update } from "firebase/database";
import { database } from "../firebase";
import { auth } from "../firebase";

const EditVoting = () => {
  const { pollId } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    options: ["", ""],
    settings: {
      endDate: "",
      endTime: "23:59",
      allowMultipleVotes: false,
    },
    status: "active",
    totalVotes: 0,
  });

  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [fetchLoading, setFetchLoading] = useState(true);

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Fetch existing poll
  useEffect(() => {
    if (!pollId || !user) return;

    const pollRef = ref(database, `votings/${pollId}`);
    get(pollRef)
      .then((snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          
          // Check if user owns this poll
          if (data.createdBy !== user.uid) {
            navigate("/voting/all");
            return;
          }

          setFormData({
            title: data.title || "",
            description: data.description || "",
            options: data.options?.map((opt) => opt.text) || ["", ""],
            settings: {
              endDate: data.settings?.endDate || "",
              endTime: data.settings?.endTime || "23:59",
              allowMultipleVotes: data.settings?.allowMultipleVotes || false,
            },
            status: data.status || "active",
            totalVotes: data.totalVotes || 0,
          });
        } else {
          navigate("/voting/all");
        }
      })
      .catch((err) => {
        console.error("Error fetching poll:", err);
        setErrors({ fetch: "Failed to load poll data." });
      })
      .finally(() => setFetchLoading(false));
  }, [pollId, navigate, user]);

  // Input handlers
  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleSettingChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      settings: { ...prev.settings, [field]: value },
    }));
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData((prev) => ({ ...prev, options: newOptions }));
    if (errors.options) setErrors((prev) => ({ ...prev, options: "" }));
  };

  const addOption = () => {
    if (formData.options.length < 10) {
      setFormData((prev) => ({
        ...prev,
        options: [...prev.options, ""],
      }));
    }
  };

  const removeOption = (index) => {
    if (formData.options.length > 2) {
      const newOptions = formData.options.filter((_, i) => i !== index);
      setFormData((prev) => ({ ...prev, options: newOptions }));
    }
  };

  // Validation
  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) newErrors.title = "Title is required";
    else if (formData.title.length < 3) newErrors.title = "Title must be at least 3 characters";

    if (!formData.description.trim()) newErrors.description = "Description is required";
    else if (formData.description.length < 10) newErrors.description = "Description must be at least 10 characters";

    const validOptions = formData.options.filter((opt) => opt.trim().length > 0);
    if (validOptions.length < 2) newErrors.options = "At least 2 options are required";

    // Check for duplicate options
    const optionSet = new Set(validOptions.map(opt => opt.toLowerCase().trim()));
    if (optionSet.size !== validOptions.length) newErrors.options = "Options must be unique";

    if (!formData.settings.endDate) newErrors.endDate = "End date is required";
    else {
      const endDateTime = new Date(`${formData.settings.endDate}T${formData.settings.endTime}`);
      if (endDateTime <= new Date()) newErrors.endDate = "End date must be in the future";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Submit updated poll
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setSuccessMessage("");

    try {
      const endsAt = new Date(`${formData.settings.endDate}T${formData.settings.endTime}`).getTime();
      
      const updatedData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        options: formData.options
          .filter((opt) => opt.trim())
          .map((opt, index) => ({
            id: index + 1,
            text: opt.trim(),
            votes: 0,
            color: getOptionColor(index),
          })),
        settings: {
          endDate: formData.settings.endDate,
          endTime: formData.settings.endTime,
          allowMultipleVotes: formData.settings.allowMultipleVotes,
        },
        status: formData.status,
        totalVotes: formData.totalVotes,
        endsAt: endsAt,
        updatedAt: Date.now(),
      };

      const pollRef = ref(database, `votings/${pollId}`);
      await update(pollRef, updatedData);

      setSuccessMessage("Poll updated successfully!");
      setTimeout(() => navigate("/voting/all"), 2000);
    } catch (err) {
      console.error("Error updating poll:", err);
      setErrors({ submit: "Failed to update poll. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const getOptionColor = (index) => {
    const colors = [
      "bg-gradient-to-r from-blue-500 to-blue-600",
      "bg-gradient-to-r from-green-500 to-green-600",
      "bg-gradient-to-r from-red-500 to-red-600",
      "bg-gradient-to-r from-purple-500 to-purple-600",
      "bg-gradient-to-r from-yellow-500 to-yellow-600",
      "bg-gradient-to-r from-indigo-500 to-indigo-600",
      "bg-gradient-to-r from-pink-500 to-pink-600",
      "bg-gradient-to-r from-orange-500 to-orange-600",
      "bg-gradient-to-r from-teal-500 to-teal-600",
      "bg-gradient-to-r from-cyan-500 to-cyan-600",
    ];
    return colors[index % colors.length];
  };

  // Preview component
  const PreviewPoll = () => (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-2xl font-bold text-gray-900">{formData.title || "Poll Title"}</h3>
        <span className="px-4 py-2 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
          Preview Mode
        </span>
      </div>
      <p className="text-gray-600 mb-8 text-lg leading-relaxed">{formData.description || "Poll description..."}</p>
      
      <div className="space-y-4 mb-8">
        {formData.options.filter((opt) => opt.trim()).map((opt, i) => (
          <div key={i} className={`p-4 rounded-xl text-white font-semibold text-lg shadow-md transition-transform hover:scale-105 ${getOptionColor(i)}`}>
            {opt || `Option ${i + 1}`}
          </div>
        ))}
      </div>
      
      <div className="flex items-center justify-between text-sm text-gray-500 border-t border-gray-100 pt-4">
        <span className="bg-gray-100 px-3 py-1 rounded-full">{formData.options.filter(opt => opt.trim()).length} options</span>
        <span className="bg-orange-100 px-3 py-1 rounded-full text-orange-800">
          Ends: {formData.settings.endDate ? new Date(
            `${formData.settings.endDate}T${formData.settings.endTime}`
          ).toLocaleString() : "Not set"}
        </span>
      </div>
    </div>
  );

  // Loading state
  if (fetchLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent mx-auto"></div>
          <p className="mt-6 text-gray-600 text-lg font-medium">Loading poll data...</p>
        </div>
      </div>
    );
  }

  // Not authenticated state
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-4">
          <div className="mx-auto w-20 h-20 bg-red-100 rounded-2xl flex items-center justify-center mb-6 shadow-lg">
            <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-3">Authentication Required</h3>
          <p className="text-gray-600 mb-8">Please sign in to edit voting polls.</p>
          <Link to="/login" className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 py-8">
      {/* Header Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8 border border-gray-100">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="mb-6 lg:mb-0">
              <div className="flex items-center space-x-4 mb-4">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                  </svg>
                </div>
                <div>
                  <h1 className="text-4xl font-bold text-gray-900">Edit Voting Poll</h1>
                  <p className="text-gray-600 mt-2 text-lg">Update your poll details and settings</p>
                </div>
              </div>
            </div>
            <Link 
              to="/voting/all" 
              className="inline-flex items-center px-6 py-3 bg-gray-100 text-gray-700 font-semibold rounded-xl hover:bg-gray-200 transition-all duration-200 shadow-md hover:shadow-lg"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"/>
              </svg>
              Back to Polls
            </Link>
          </div>
        </div>

        {/* Messages */}
        {successMessage && (
          <div className="mb-8 p-6 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-2xl shadow-md">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                </svg>
              </div>
              <span className="text-green-800 font-semibold text-lg">{successMessage}</span>
            </div>
          </div>
        )}

        {errors.submit && (
          <div className="mb-8 p-6 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-2xl shadow-md">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/>
                </svg>
              </div>
              <span className="text-red-800 font-semibold text-lg">{errors.submit}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {/* Form Section */}
          <div className={`transition-all duration-300 ${isPreview ? 'opacity-50' : 'opacity-100'}`}>
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
              <div className="flex items-center space-x-3 mb-8">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-900">Poll Information</h2>
              </div>
              
              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Title Field */}
                <div>
                  <label className="block text-lg font-semibold text-gray-900 mb-3">
                    Poll Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => handleInputChange("title", e.target.value)}
                    className={`w-full px-5 py-4 text-lg rounded-2xl border-2 transition-all duration-200 focus:ring-4 focus:ring-blue-200 focus:border-blue-500 ${
                      errors.title ? 'border-red-300 bg-red-50' : 'border-gray-200'
                    }`}
                    placeholder="Enter a compelling poll title..."
                  />
                  {errors.title && (
                    <p className="mt-3 text-red-600 font-medium flex items-center space-x-2">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"/>
                      </svg>
                      <span>{errors.title}</span>
                    </p>
                  )}
                </div>

                {/* Description Field */}
                <div>
                  <label className="block text-lg font-semibold text-gray-900 mb-3">
                    Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleInputChange("description", e.target.value)}
                    rows={5}
                    className={`w-full px-5 py-4 text-lg rounded-2xl border-2 transition-all duration-200 focus:ring-4 focus:ring-blue-200 focus:border-blue-500 ${
                      errors.description ? 'border-red-300 bg-red-50' : 'border-gray-200'
                    }`}
                    placeholder="Describe what this poll is about..."
                  />
                  {errors.description && (
                    <p className="mt-3 text-red-600 font-medium flex items-center space-x-2">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"/>
                      </svg>
                      <span>{errors.description}</span>
                    </p>
                  )}
                </div>

                {/* Options Field */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <label className="block text-lg font-semibold text-gray-900">
                      Poll Options <span className="text-red-500">*</span>
                    </label>
                    <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                      {formData.options.filter(opt => opt.trim()).length}/10 options
                    </span>
                  </div>
                  
                  <div className="space-y-4">
                    {formData.options.map((opt, i) => (
                      <div key={i} className="flex items-center space-x-4">
                        <div className="flex-1">
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => handleOptionChange(i, e.target.value)}
                            className={`w-full px-5 py-3 text-lg rounded-2xl border-2 transition-all duration-200 focus:ring-4 focus:ring-blue-200 focus:border-blue-500 ${
                              errors.options ? 'border-red-300 bg-red-50' : 'border-gray-200'
                            }`}
                            placeholder={`Option ${i + 1}`}
                          />
                        </div>
                        {formData.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removeOption(i)}
                            className="p-3 text-red-500 hover:bg-red-50 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md"
                          >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
                            </svg>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  
                  {errors.options && (
                    <p className="mt-3 text-red-600 font-medium flex items-center space-x-2">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"/>
                      </svg>
                      <span>{errors.options}</span>
                    </p>
                  )}
                  
                  {formData.options.length < 10 && (
                    <button
                      type="button"
                      onClick={addOption}
                      className="mt-4 flex items-center space-x-3 px-6 py-3 bg-blue-50 text-blue-700 font-semibold rounded-2xl hover:bg-blue-100 transition-all duration-200 shadow-md hover:shadow-lg"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/>
                      </svg>
                      <span className="text-lg">Add Option</span>
                    </button>
                  )}
                </div>

                {/* Date & Time Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-lg font-semibold text-gray-900 mb-3">
                      End Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={formData.settings.endDate}
                      onChange={(e) => handleSettingChange("endDate", e.target.value)}
                      className={`w-full px-5 py-4 text-lg rounded-2xl border-2 transition-all duration-200 focus:ring-4 focus:ring-blue-200 focus:border-blue-500 ${
                        errors.endDate ? 'border-red-300 bg-red-50' : 'border-gray-200'
                      }`}
                    />
                    {errors.endDate && (
                      <p className="mt-3 text-red-600 font-medium flex items-center space-x-2">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"/>
                        </svg>
                        <span>{errors.endDate}</span>
                      </p>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-lg font-semibold text-gray-900 mb-3">
                      End Time
                    </label>
                    <input
                      type="time"
                      value={formData.settings.endTime}
                      onChange={(e) => handleSettingChange("endTime", e.target.value)}
                      className="w-full px-5 py-4 text-lg rounded-2xl border-2 border-gray-200 transition-all duration-200 focus:ring-4 focus:ring-blue-200 focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setIsPreview(!isPreview)}
                    className="flex items-center justify-center space-x-3 px-8 py-4 bg-gray-100 text-gray-700 font-semibold rounded-2xl hover:bg-gray-200 transition-all duration-200 shadow-md hover:shadow-lg flex-1"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                    </svg>
                    <span className="text-lg">{isPreview ? 'Back to Edit' : 'Preview Poll'}</span>
                  </button>
                  
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex items-center justify-center space-x-3 px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold rounded-2xl hover:from-blue-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex-1"
                  >
                    {isLoading ? (
                      <>
                        <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 2v4m0 12v4m8-10h-4M6 12H2m15.364-7.364l-2.828 2.828M7.464 17.536l-2.828 2.828m11.314 0l-2.828-2.828M7.464 6.464L4.636 3.636"/>
                        </svg>
                        <span className="text-lg">Updating Poll...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/>
                        </svg>
                        <span className="text-lg">Update Poll</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Preview Section */}
          <div className={`transition-all duration-300 ${isPreview ? 'opacity-100' : 'opacity-50'}`}>
            <div className="sticky top-8">
              <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl shadow-lg border border-blue-100 p-8 mb-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                    </svg>
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900">Live Preview</h2>
                </div>
                <p className="text-gray-600">See how your poll will appear to voters</p>
              </div>
              
              {isPreview ? (
                <PreviewPoll />
              ) : (
                <div className="bg-gray-100 rounded-2xl p-12 text-center border-2 border-dashed border-gray-300">
                  <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                  </svg>
                  <p className="text-gray-500 text-lg font-medium">Enable preview to see your poll</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditVoting;
import React, { useState } from 'react';
import { ref, push, set, serverTimestamp } from "firebase/database";
import { database } from '../firebase'; // Adjust path to your firebase config
import { getAuth } from 'firebase/auth';

const AddNewVoting = () => {
  const auth = getAuth();
  const user = auth.currentUser;

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    options: ['', ''],
    settings: {
      endDate: '',
      endTime: '23:59',
      allowMultipleVotes: false
    },
    status: 'active',
    createdBy: user ? user.uid : '',
    createdAt: serverTimestamp(),
    totalVotes: 0
  });

  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Handle input changes
  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  // Handle settings changes
  const handleSettingChange = (setting, value) => {
    setFormData(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        [setting]: value
      }
    }));
  };

  // Handle option changes
  const handleOptionChange = (index, value) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData(prev => ({
      ...prev,
      options: newOptions
    }));
  };

  // Add new option
  const addOption = () => {
    if (formData.options.length < 10) {
      setFormData(prev => ({
        ...prev,
        options: [...prev.options, '']
      }));
    }
  };

  // Remove option
  const removeOption = (index) => {
    if (formData.options.length > 2) {
      const newOptions = formData.options.filter((_, i) => i !== index);
      setFormData(prev => ({
        ...prev,
        options: newOptions
      }));
    }
  };

  // Validation
  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Poll title is required';
    } else if (formData.title.length < 5) {
      newErrors.title = 'Title must be at least 5 characters';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Poll description is required';
    } else if (formData.description.length < 10) {
      newErrors.description = 'Description must be at least 10 characters';
    }

    const validOptions = formData.options.filter(option => option.trim());
    if (validOptions.length < 2) {
      newErrors.options = 'At least 2 options are required';
    }

    if (!formData.settings.endDate) {
      newErrors.endDate = 'End date is required';
    } else {
      const endDateTime = new Date(`${formData.settings.endDate}T${formData.settings.endTime || '23:59'}`);
      if (endDateTime <= new Date()) {
        newErrors.endDate = 'End date must be in the future';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Submit form to Firebase
  const handleSubmit = async (e) => {
  e.preventDefault();

  if (!validateForm()) return;

  setIsLoading(true);
  setSuccessMessage("");

  try {
    const votingData = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      options: formData.options
        .filter(option => option.trim())
        .map((option, index) => ({
          id: index + 1,
          text: option.trim(),
          votes: 0,
          color: getOptionColor(index),
        })),
      settings: {
        endDate: formData.settings.endDate,
        endTime: formData.settings.endTime || "23:59",
        allowMultipleVotes: false,
      },
      status: "active",
      createdBy: user ? user.uid : "anonymous",
      createdAt: Date.now(), // or serverTimestamp() if you want Firebase server-side
      totalVotes: 0,
      endsAt: new Date(
        `${formData.settings.endDate}T${formData.settings.endTime || "23:59"}`
      ).toISOString(),
    };

    // Save to Realtime DB
    const newPollRef = push(ref(database, "votings"));
    await set(newPollRef, votingData);

    setSuccessMessage("Poll created successfully!");

    // Reset form
    setFormData({
      title: "",
      description: "",
      options: ["", ""],
      settings: {
        endDate: "",
        endTime: "23:59",
        allowMultipleVotes: false,
      },
      status: "active",
      createdBy: user ? user.uid : "",
      createdAt: Date.now(),
      totalVotes: 0,
    });

    setTimeout(() => {
      window.location.href = "/voting/all";
    }, 2000);
  } catch (error) {
    console.error("Error creating poll:", error);
    setErrors({ submit: "Failed to create poll. Please try again." });
  } finally {
    setIsLoading(false);
  }
};


  // Helper function to get option colors
  const getOptionColor = (index) => {
    const colors = [
      'bg-blue-500', 'bg-green-500', 'bg-red-500', 'bg-purple-500',
      'bg-yellow-500', 'bg-indigo-500', 'bg-pink-500', 'bg-orange-500',
      'bg-teal-500', 'bg-cyan-500'
    ];
    return colors[index % colors.length];
  };

  // Preview component
  const PreviewPoll = () => (
    <div className="bg-gradient-to-br from-white to-blue-50 rounded-2xl border border-blue-100 p-8 shadow-lg">
      <div className="text-center mb-6">
        <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        </div>
        <h3 className="text-2xl font-bold text-gray-900 mb-2">{formData.title || 'Poll Title'}</h3>
        <p className="text-gray-600">{formData.description || 'Poll description will appear here'}</p>
      </div>
      
      <div className="space-y-3 mb-6">
        {formData.options.filter(option => option.trim()).map((option, index) => (
          <div key={index} className="flex items-center p-4 bg-white border border-gray-200 rounded-xl hover:shadow-md transition-shadow">
            <div className={`w-3 h-3 rounded-full ${getOptionColor(index)} mr-4`}></div>
            <span className="text-gray-800 font-medium flex-1">{option || `Option ${index + 1}`}</span>
            <div className="w-6 h-6 border-2 border-gray-300 rounded-full"></div>
          </div>
        ))}
      </div>
      
      <div className="text-center p-3 bg-white rounded-lg">
        <div className="font-semibold text-gray-900">Ends</div>
        <div>{formData.settings.endDate ? 
          new Date(`${formData.settings.endDate}T${formData.settings.endTime || '23:59'}`).toLocaleString() : 
          'Not set'
        }</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-lg border-b border-white/20 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-8 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Create New Poll
              </h1>
              <p className="mt-2 text-slate-600">Design and configure your voting poll</p>
            </div>
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => setIsPreview(!isPreview)}
                className="flex items-center space-x-2 px-4 py-2 text-slate-600 hover:text-slate-800 font-medium transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                </svg>
                <span>{isPreview ? 'Edit Poll' : 'Preview'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {successMessage && (
          <div className="mb-6 p-4 bg-green-100 border border-green-200 rounded-xl text-green-700">
            {successMessage}
          </div>
        )}

        {errors.submit && (
          <div className="mb-6 p-4 bg-red-100 border border-red-200 rounded-xl text-red-700">
            {errors.submit}
          </div>
        )}

        {isPreview ? (
          <div>
            <div className="mb-6 text-center">
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Poll Preview</h2>
              <p className="text-slate-600">This is how your poll will appear to voters</p>
            </div>
            <PreviewPoll />
            <div className="mt-8 flex justify-between">
              <button 
                onClick={() => setIsPreview(false)}
                className="flex items-center space-x-2 px-6 py-3 text-slate-600 hover:text-slate-800 font-medium transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"/>
                </svg>
                <span>Back to Edit</span>
              </button>
              <button 
                onClick={handleSubmit}
                disabled={isLoading}
                className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-8 py-3 rounded-xl font-medium transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50"
              >
                {isLoading ? 'Publishing...' : 'Publish Poll'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Basic Information */}
            <div className="bg-white/80 backdrop-blur-lg rounded-2xl border border-white/50 p-8 shadow-sm">
              <div className="flex items-center space-x-3 mb-6">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"/>
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-slate-900">Basic Information</h2>
              </div>
              
              <div className="space-y-6">
                <div>
                  <label htmlFor="title" className="block text-sm font-medium text-slate-700 mb-3">
                    Poll Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="title"
                    value={formData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    placeholder="What's your favorite programming language?"
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                      errors.title ? 'border-red-300 bg-red-50' : 'border-slate-300'
                    }`}
                    maxLength="100"
                  />
                  {errors.title && (
                    <p className="mt-2 text-sm text-red-600 flex items-center">
                      <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"/>
                      </svg>
                      {errors.title}
                    </p>
                  )}
                  <p className="mt-2 text-sm text-slate-500">{formData.title.length}/100 characters</p>
                </div>

                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-slate-700 mb-3">
                    Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="description"
                    rows="4"
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    placeholder="Provide context and details about your poll. What are you trying to decide?"
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                      errors.description ? 'border-red-300 bg-red-50' : 'border-slate-300'
                    }`}
                    maxLength="500"
                  />
                  {errors.description && (
                    <p className="mt-2 text-sm text-red-600 flex items-center">
                      <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"/>
                      </svg>
                      {errors.description}
                    </p>
                  )}
                  <p className="mt-2 text-sm text-slate-500">{formData.description.length}/500 characters</p>
                </div>
              </div>
            </div>

            {/* Poll Options */}
            <div className="bg-white/80 backdrop-blur-lg rounded-2xl border border-white/50 p-8 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <svg className="w-6 h-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd"/>
                    </svg>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">Poll Options</h2>
                </div>
                <span className="text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                  {formData.options.filter(opt => opt.trim()).length}/10 options
                </span>
              </div>

              <div className="space-y-4">
                {formData.options.map((option, index) => (
                  <div key={index} className="flex items-center space-x-4">
                    <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-blue-100 to-purple-100 rounded-xl flex items-center justify-center">
                      <span className="text-sm font-bold text-blue-600">{index + 1}</span>
                    </div>
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => handleOptionChange(index, e.target.value)}
                      placeholder={`Enter option ${index + 1}`}
                      className="flex-1 px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                      maxLength="100"
                    />
                    {formData.options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeOption(index)}
                        className="flex-shrink-0 p-3 text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
                
                {errors.options && (
                  <p className="text-sm text-red-600 flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"/>
                    </svg>
                    {errors.options}
                  </p>
                )}

                {formData.options.length < 10 && (
                  <button
                    type="button"
                    onClick={addOption}
                    className="flex items-center space-x-3 text-blue-600 hover:text-blue-800 font-medium transition-colors p-3 hover:bg-blue-50 rounded-xl"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                    </svg>
                    <span>Add Another Option</span>
                  </button>
                )}
              </div>
            </div>

            {/* Schedule */}
            <div className="bg-white/80 backdrop-blur-lg rounded-2xl border border-white/50 p-8 shadow-sm">
              <div className="flex items-center space-x-3 mb-6">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <svg className="w-6 h-6 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd"/>
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-slate-900">Schedule</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="endDate" className="block text-sm font-medium text-slate-700 mb-3">
                    End Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    id="endDate"
                    value={formData.settings.endDate}
                    onChange={(e) => handleSettingChange('endDate', e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                      errors.endDate ? 'border-red-300 bg-red-50' : 'border-slate-300'
                    }`}
                  />
                  {errors.endDate && (
                    <p className="mt-2 text-sm text-red-600 flex items-center">
                      <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"/>
                      </svg>
                      {errors.endDate}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="endTime" className="block text-sm font-medium text-slate-700 mb-3">
                    End Time
                  </label>
                  <input
                    type="time"
                    id="endTime"
                    value={formData.settings.endTime}
                    onChange={(e) => handleSettingChange('endTime', e.target.value)}
                    className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  />
                  <p className="mt-2 text-sm text-slate-500">Poll will end at this time</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between pt-6">
              <button
                type="button"
                className="px-6 py-3 text-slate-600 hover:text-slate-800 font-medium transition-colors"
              >
                Cancel
              </button>
              
              <div className="flex items-center space-x-4">
                <button
                  type="button"
                  onClick={() => setIsPreview(true)}
                  className="flex items-center space-x-2 px-6 py-3 border border-slate-300 text-slate-700 hover:border-slate-400 rounded-xl font-medium transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                  </svg>
                  <span>Preview Poll</span>
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-8 py-3 rounded-xl font-medium transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50"
                >
                  {isLoading ? (
                    <span className="flex items-center space-x-2">
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Publishing...</span>
                    </span>
                  ) : (
                    'Publish Poll'
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AddNewVoting;
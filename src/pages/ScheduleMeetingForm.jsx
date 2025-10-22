import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  X,
  Search,
  Check,
  Plus,
  Minus
} from "lucide-react";
import { database } from "../firebase";
import { ref, onValue, push, set } from "firebase/database";

const ScheduleMeetingForm = () => {
  const navigate = useNavigate();

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    date: "",
    time: "",
    duration: "60",
    location: "",
    meetingLink: "",
    description: "",
    attendees: [],
    guests: [],
    priority: "",
    agenda: [],
    tags: [],
    objectives: ""
  });

  const [agendaItem, setAgendaItem] = useState("");
  const [newTag, setNewTag] = useState("");
  const [staffMembers, setStaffMembers] = useState([]);
  const [filteredStaff, setFilteredStaff] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showStaffDropdown, setShowStaffDropdown] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");

  // Load staff members from database
  useEffect(() => {
    const staffRef = ref(database, "staff");
    const unsubscribe = onValue(staffRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const staffList = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));
        const activeStaff = staffList.filter(
          (staff) => staff.status === "Active"
        );
        setStaffMembers(activeStaff);
        setFilteredStaff(activeStaff);
      }
    });
    return () => unsubscribe();
  }, []);

  // Filter staff based on search term
  useEffect(() => {
    if (searchTerm) {
      const filtered = staffMembers.filter(
        (staff) =>
          staff.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          staff.email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredStaff(filtered);
    } else {
      setFilteredStaff(staffMembers);
    }
  }, [searchTerm, staffMembers]);

  // Navigation handlers
  const handleBack = () => navigate(-1);
  const handleCancel = () => navigate("/directors-board");

  // Form input change handler
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: "",
      });
    }
  };

  // Toggle staff selection
  const toggleAttendee = (staff) => {
    const isSelected = formData.attendees.some((a) => a.id === staff.id);
    if (isSelected) {
      setFormData({
        ...formData,
        attendees: formData.attendees.filter((a) => a.id !== staff.id),
      });
    } else {
      setFormData({
        ...formData,
        attendees: [
          ...formData.attendees,
          {
            id: staff.id,
            name: staff.fullName,
            email: staff.email,
            role: staff.role || "",
            phone: staff.phone || "",
            attendance: "pending",
            present: null,
            markedAt: null
          },
        ],
      });
    }
  };

  // Add guest to list
  const handleAddGuest = () => {
    if (!guestName.trim() || !guestEmail.trim()) return;
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(guestEmail)) {
      alert("Please enter a valid email address");
      return;
    }
    
    setFormData({
      ...formData,
      guests: [...formData.guests, { 
        name: guestName, 
        email: guestEmail,
        attendance: "pending",
        present: null,
        markedAt: null
      }],
    });
    setGuestName("");
    setGuestEmail("");
  };

  // Remove guest from list
  const handleRemoveGuest = (idx) => {
    setFormData({
      ...formData,
      guests: formData.guests.filter((_, i) => i !== idx),
    });
  };

  // Agenda handlers
  const handleAddAgenda = () => {
    if (!agendaItem.trim()) return;
    setFormData({
      ...formData,
      agenda: [
        ...formData.agenda,
        { 
          id: Date.now().toString(), 
          topic: agendaItem.trim(),
          duration: 0,
          notes: "",
          completed: false
        },
      ],
    });
    setAgendaItem("");
  };

  const handleRemoveAgenda = (idx) => {
    setFormData({
      ...formData,
      agenda: formData.agenda.filter((_, i) => i !== idx),
    });
  };

  // Tag handlers
  const handleAddTag = () => {
    if (!newTag.trim()) return;
    setFormData({
      ...formData,
      tags: [...formData.tags, newTag.trim()],
    });
    setNewTag("");
  };

  const handleRemoveTag = (idx) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((_, i) => i !== idx),
    });
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    
    // Validation
    if (!formData.title.trim()) newErrors.title = "Title is required";
    if (!formData.date) newErrors.date = "Date is required";
    if (!formData.time) newErrors.time = "Time is required";
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    setLoading(true);
    try {
      // Combine attendees and guests
      const allAttendees = [
        ...formData.attendees,
        ...formData.guests.map(guest => ({
          ...guest,
          id: `guest-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          isGuest: true
        }))
      ];

      const meetingData = {
        title: formData.title,
        date: formData.date,
        time: formData.time,
        duration: formData.duration,
        location: formData.location,
        meetingLink: formData.meetingLink,
        description: formData.description,
        attendees: allAttendees,
        priority: formData.priority,
        agenda: formData.agenda,
        tags: formData.tags,
        objectives: formData.objectives,
        status: "scheduled",
        createdAt: Date.now(),
        createdBy: JSON.parse(localStorage.getItem("user"))?.uid || "unknown",
        minutes: {
          notes: "",
          actionItems: [],
          decisions: [],
          attachments: []
        }
      };

      const meetingsRef = ref(database, "meetings");
      const newMeetingRef = push(meetingsRef);
      await set(newMeetingRef, meetingData);
      
      alert("Meeting scheduled successfully!");
      navigate("/directors-board");
    } catch (error) {
      console.error("Error scheduling meeting:", error);
      alert("Failed to schedule meeting. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen w-full">
      {/* Header */}
      <div className="flex items-center px-4 md:px-8 py-3 bg-white shadow-sm">
        <ArrowLeft
          className="w-6 h-6 text-gray-700 mr-4 cursor-pointer"
          onClick={handleBack}
        />
        <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-800 rounded-full flex items-center justify-center mr-3">
          <div className="text-white font-bold text-lg">DB</div>
        </div>
        <div>
          <h1 className="text-base md:text-xl font-semibold text-gray-900">
            Schedule New Meeting
          </h1>
          <p className="text-gray-500 text-sm md:text-base">Dorecarts Inc.</p>
        </div>
      </div>

      {/* Form Container */}
      <div className="mx-4 md:mx-8 mt-6 bg-white rounded-2xl p-6 md:p-8 shadow-sm">
        <h2 className="text-xl md:text-2xl font-bold text-gray-800 mb-6">
          Meeting Details
        </h2>
        <form onSubmit={handleSubmit}>
          {/* Title */}
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Meeting Title *
            </label>
            <input
              name="title"
              type="text"
              value={formData.title}
              onChange={handleInputChange}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                errors.title ? "border-red-500" : "border-gray-300"
              }`}
              placeholder="Board Meeting Q3 2023"
            />
            {errors.title && (
              <p className="mt-1 text-sm text-red-500">{errors.title}</p>
            )}
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">
                Date *
              </label>
              <div className="relative">
                <input
                  name="date"
                  type="date"
                  value={formData.date}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                    errors.date ? "border-red-500" : "border-gray-300"
                  }`}
                />
                <Calendar className="absolute right-3 top-3.5 h-5 w-5 text-gray-400 pointer-events-none" />
              </div>
              {errors.date && (
                <p className="mt-1 text-sm text-red-500">{errors.date}</p>
              )}
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">
                Time *
              </label>
              <div className="relative">
                <input
                  name="time"
                  type="time"
                  value={formData.time}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                    errors.time ? "border-red-500" : "border-gray-300"
                  }`}
                />
                <Clock className="absolute right-3 top-3.5 h-5 w-5 text-gray-400 pointer-events-none" />
              </div>
              {errors.time && (
                <p className="mt-1 text-sm text-red-500">{errors.time}</p>
              )}
            </div>
          </div>

          {/* Duration */}
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Duration (minutes)
            </label>
            <select
              name="duration"
              value={formData.duration}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="30">30 minutes</option>
              <option value="60">60 minutes</option>
              <option value="90">90 minutes</option>
              <option value="120">120 minutes</option>
              <option value="180">180 minutes</option>
            </select>
          </div>

          {/* Location */}
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Location
            </label>
            <div className="relative">
              <input
                name="location"
                type="text"
                value={formData.location}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Conference Room A or Zoom Meeting"
              />
              <MapPin className="absolute right-3 top-3.5 h-5 w-5 text-gray-400 pointer-events-none" />
            </div>
          </div>

          {/* Meeting Link */}
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Meeting Link (Optional)
            </label>
            <input
              name="meetingLink"
              type="text"
              value={formData.meetingLink}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 border-gray-300"
              placeholder="https://zoom.us/j/123456789"
            />
          </div>

          {/* Priority */}
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Priority (Optional)
            </label>
            <select
              name="priority"
              value={formData.priority}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Select Priority</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>

          {/* Objectives */}
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Meeting Objectives (Optional)
            </label>
            <textarea
              name="objectives"
              value={formData.objectives}
              onChange={handleInputChange}
              rows="3"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="What do you want to achieve in this meeting?"
            ></textarea>
          </div>

          {/* Agenda */}
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Agenda Items (Optional)
            </label>
            <div className="flex mb-2">
              <input
                type="text"
                value={agendaItem}
                onChange={(e) => setAgendaItem(e.target.value)}
                placeholder="Add agenda item..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-l focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddAgenda();
                  }
                }}
              />
              <button
                type="button"
                onClick={handleAddAgenda}
                className="px-4 py-2 bg-blue-500 text-white rounded-r hover:bg-blue-600"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2">
              {formData.agenda.map((item, idx) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded"
                >
                  <span className="flex-1">{item.topic}</span>
                  <button
                    type="button"
                    className="text-red-500 hover:text-red-700 ml-2"
                    onClick={() => handleRemoveAgenda(idx)}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Tags */}
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Tags (Optional)
            </label>
            <div className="flex mb-2">
              <input
                type="text"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                placeholder="Add tag..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-l focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="px-4 py-2 bg-blue-500 text-white rounded-r hover:bg-blue-600"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(idx)}
                    className="ml-2 text-blue-600 hover:text-blue-800"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Attendees */}
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Select Attendees (Optional)
            </label>
            <div className="relative mb-3">
              <div className="relative">
                <Search className="w-5 h-5 text-gray-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onFocus={() => setShowStaffDropdown(true)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Search staff members..."
                />
              </div>
              {showStaffDropdown && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {filteredStaff.length > 0 ? (
                    filteredStaff.map((staff) => (
                      <div
                        key={staff.id}
                        className={`flex items-center p-3 cursor-pointer hover:bg-gray-50 ${
                          formData.attendees.some((a) => a.id === staff.id)
                            ? "bg-blue-50"
                            : ""
                        }`}
                        onClick={() => toggleAttendee(staff)}
                      >
                        <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold mr-3">
                          {staff.fullName?.substring(0, 2).toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-gray-800">
                            {staff.fullName}
                          </div>
                          <div className="text-sm text-gray-500">
                            {staff.email}
                          </div>
                        </div>
                        {formData.attendees.some((a) => a.id === staff.id) && (
                          <Check className="w-5 h-5 text-blue-500" />
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-gray-500">
                      No staff members found
                    </div>
                  )}
                </div>
              )}
            </div>
            {formData.attendees.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Selected Staff Attendees ({formData.attendees.length})
                </h3>
                <div className="space-y-2">
                  {formData.attendees.map((attendee) => (
                    <div
                      key={attendee.id}
                      className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-md"
                    >
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-bold mr-2">
                          {attendee.name?.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-800">
                            {attendee.name}
                          </div>
                          <div className="text-xs text-gray-500">
                            {attendee.email}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleAttendee(attendee)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Guests */}
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Guest Management (Optional)
            </label>
            <div className="flex flex-col sm:flex-row gap-2 mb-2">
              <input
                type="text"
                placeholder="Guest Name"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddGuest();
                  }
                }}
              />
              <input
                type="email"
                placeholder="Guest Email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddGuest();
                  }
                }}
              />
              <button
                type="button"
                className="bg-blue-500 text-white px-3 py-2 rounded hover:bg-blue-600"
                onClick={handleAddGuest}
              >
                Add Guest
              </button>
            </div>
            <div className="mt-2">
              {formData.guests.map((guest, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-md mt-2"
                >
                  <div>
                    <span className="font-medium">{guest.name}</span> (
                    <span className="text-gray-600">{guest.email}</span>)
                  </div>
                  <button
                    type="button"
                    className="text-red-500 hover:text-red-700"
                    onClick={() => handleRemoveGuest(idx)}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="mb-8">
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Description (Optional)
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows="4"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="General remarks, notes, etc."
            ></textarea>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-4">
            <button
              type="button"
              onClick={handleCancel}
              className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-3 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {loading ? "Scheduling..." : "Schedule Meeting"}
            </button>
          </div>
        </form>
      </div>

      {/* Close dropdown on outside click */}
      {showStaffDropdown && (
        <div
          className="fixed inset-0 z-0"
          onClick={() => setShowStaffDropdown(false)}
        />
      )}
      <div className="pb-8"></div>
    </div>
  );
};

export default ScheduleMeetingForm;
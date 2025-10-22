import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  X,
  Search,
  Check,
} from "lucide-react";
import { database } from "../firebase";
import { ref, onValue, update } from "firebase/database";

const EditMeetingForm = () => {
  const { meetingId } = useParams();
  const navigate = useNavigate();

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
    status: "scheduled",
  });

  const [agendaItem, setAgendaItem] = useState("");
  const [staffMembers, setStaffMembers] = useState([]);
  const [filteredStaff, setFilteredStaff] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showStaffDropdown, setShowStaffDropdown] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");

  // Load existing meeting data
  useEffect(() => {
    if (!meetingId) return;
    const meetingRef = ref(database, `meetings/${meetingId}`);
    const unsubscribe = onValue(meetingRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setFormData({
          ...data,
          agenda: Array.isArray(data.agenda) ? data.agenda : [],
          attendees: Array.isArray(data.attendees) ? data.attendees : [],
          guests: Array.isArray(data.guests) ? data.guests : [],
        });
      }
    });
    return () => unsubscribe();
  }, [meetingId]);

  // Load staff members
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
  const handleCancel = () => navigate("/meetings");

  // Input change handler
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
            availability: "tentative",
            attendance: "pending",
            remarks: "",
          },
        ],
      });
    }
  };

  // Guest handlers
  const handleAddGuest = () => {
    if (!guestName.trim() || !guestEmail.trim()) return;
    setFormData({
      ...formData,
      guests: [...(formData.guests || []), { name: guestName, email: guestEmail }],
    });
    setGuestName("");
    setGuestEmail("");
  };

  const handleRemoveGuest = (idx) => {
    setFormData({
      ...formData,
      guests: (formData.guests || []).filter((_, i) => i !== idx),
    });
  };

  // Agenda handlers
  const handleAddAgenda = () => {
    if (!agendaItem.trim()) return;
    setFormData({
      ...formData,
      agenda: [...(formData.agenda || []), { id: Date.now().toString(), topic: agendaItem.trim() }],
    });
    setAgendaItem("");
  };

  const handleRemoveAgenda = (idx) => {
    setFormData({
      ...formData,
      agenda: (formData.agenda || []).filter((_, i) => i !== idx),
    });
  };

  // Save changes
  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!formData.title.trim()) newErrors.title = "Title is required";
    if (!formData.date) newErrors.date = "Date is required";
    if (!formData.time) newErrors.time = "Time is required";
    if (!formData.location.trim()) newErrors.location = "Location is required";
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setLoading(true);
    try {
      const meetingRef = ref(database, `meetings/${meetingId}`);
      await update(meetingRef, {
        ...formData,
        updatedAt: Date.now(),
      });
      navigate("/meetings");
    } catch (error) {
      alert("Failed to update meeting. Please try again.");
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
        <div className="w-12 h-12 bg-gradient-to-br from-green-600 to-green-800 rounded-full flex items-center justify-center mr-3">
          <div className="text-white font-bold text-lg">ED</div>
        </div>
        <div>
          <h1 className="text-base md:text-xl font-semibold text-gray-900">
            Edit Meeting
          </h1>
          <p className="text-gray-500 text-sm md:text-base">Dorecarts Inc.</p>
        </div>
      </div>

      {/* Form container */}
      <div className="mx-4 md:mx-8 mt-6 bg-white rounded-2xl p-6 md:p-8 shadow-sm">
        <h2 className="text-xl md:text-2xl font-bold text-gray-800 mb-6">
          Update Meeting Details
        </h2>

        <form onSubmit={handleSubmit}>
          {/* Title */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600"
            />
            {errors.title && (
              <p className="text-sm text-red-600 mt-1">{errors.title}</p>
            )}
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date
              </label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleInputChange}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600"
              />
              {errors.date && (
                <p className="text-sm text-red-600 mt-1">{errors.date}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Time
              </label>
              <input
                type="time"
                name="time"
                value={formData.time}
                onChange={handleInputChange}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600"
              />
              {errors.time && (
                <p className="text-sm text-red-600 mt-1">{errors.time}</p>
              )}
            </div>
          </div>

          {/* Duration */}
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Duration (minutes)
            </label>
            <input
              type="number"
              name="duration"
              value={formData.duration}
              onChange={handleInputChange}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          {/* Location & Link */}
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Location
            </label>
            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              className="w-full border rounded-lg px-3 py-2"
            />
            {errors.location && (
              <p className="text-sm text-red-600 mt-1">{errors.location}</p>
            )}
          </div>
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Meeting Link
            </label>
            <input
              type="url"
              name="meetingLink"
              value={formData.meetingLink}
              onChange={handleInputChange}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          {/* Description */}
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              className="w-full border rounded-lg px-3 py-2"
              rows="3"
            />
          </div>

          {/* Priority & Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Priority
              </label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleInputChange}
                className="w-full border rounded-lg px-3 py-2"
              >
                <option value="">Select</option>
                <option value="Low">Low</option>
                <option value="Normal">Normal</option>
                <option value="High">High</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                className="w-full border rounded-lg px-3 py-2"
              >
                <option value="scheduled">Scheduled</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          {/* Agenda */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Agenda
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                value={agendaItem}
                onChange={(e) => setAgendaItem(e.target.value)}
                placeholder="Add agenda topic"
                className="flex-1 border rounded-lg px-3 py-2"
              />
              <button
                type="button"
                onClick={handleAddAgenda}
                className="px-4 py-2 bg-green-600 text-white rounded-lg"
              >
                Add
              </button>
            </div>
            <ul className="mt-2 space-y-1">
              {(formData.agenda || []).map((item, idx) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between border rounded-lg px-3 py-2"
                >
                  <span>{item.topic}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveAgenda(idx)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Attendees */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Attendees
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search staff..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={() => setShowStaffDropdown(true)}
                className="w-full border rounded-lg px-3 py-2"
              />
              {showStaffDropdown && (
                <div className="absolute bg-white border rounded-lg mt-1 w-full max-h-40 overflow-y-auto shadow-lg z-10">
                  {filteredStaff.length > 0 ? (
                    filteredStaff.map((staff) => {
                      const isSelected = (formData.attendees || []).some(
                        (a) => a.id === staff.id
                      );
                      return (
                        <div
                          key={staff.id}
                          onClick={() => toggleAttendee(staff)}
                          className="px-3 py-2 cursor-pointer hover:bg-gray-100 flex justify-between"
                        >
                          <span>
                            {staff.fullName} ({staff.email})
                          </span>
                          {isSelected && <Check className="w-4 h-4 text-green-600" />}
                        </div>
                      );
                    })
                  ) : (
                    <p className="px-3 py-2 text-gray-500">No staff found</p>
                  )}
                </div>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {(formData.attendees || []).map((a) => (
                <span
                  key={a.id}
                  className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm flex items-center space-x-1"
                >
                  <span>{a.name}</span>
                  <X
                    className="w-3 h-3 cursor-pointer"
                    onClick={() => toggleAttendee(a)}
                  />
                </span>
              ))}
            </div>
          </div>

          {/* Guests */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Guests
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                placeholder="Guest name"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="flex-1 border rounded-lg px-3 py-2"
              />
              <input
                type="email"
                placeholder="Guest email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                className="flex-1 border rounded-lg px-3 py-2"
              />
              <button
                type="button"
                onClick={handleAddGuest}
                className="px-4 py-2 bg-green-600 text-white rounded-lg"
              >
                Add
              </button>
            </div>
            <ul className="mt-2 space-y-1">
              {(formData.guests || []).map((g, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between border rounded-lg px-3 py-2"
                >
                  <span>
                    {g.name} ({g.email})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveGuest(idx)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-4 mt-6">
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
              className="px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {loading ? "Updating..." : "Update Meeting"}
            </button>
          </div>
        </form>
      </div>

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

export default EditMeetingForm;

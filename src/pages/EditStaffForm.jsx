import { useState, useEffect } from 'react';
import { 
  ArrowLeft, User, Users, Calendar, Mail, Lock, Phone, Star, Eye, EyeOff, ChevronDown, ArrowRight 
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { database } from '../firebase';
import { ref, update } from 'firebase/database';

const EditStaffForm = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    gender: 'Male',
    bloodGroup: 'None',
    dateOfBirth: '',
    email: '',
    password: '',
    phoneNumber: '',
    emergencyContact: '',
    additionalInfo: '',
    userType: 'staff',
    status: 'Active', // ✅ added status to initial state
  });

  const navigate = useNavigate();
  const location = useLocation();
  const { director } = location.state || {};
  const staffId = director?.id;

  // Pre-fill form with existing data
  useEffect(() => {
    if (director) {
      setFormData({
        fullName: director.fullName || '',
        gender: director.gender || 'Male',
        bloodGroup: director.bloodGroup || 'None',
        dateOfBirth: director.dateOfBirth || '',
        email: director.email || '',
        password: director.password || '',
        phoneNumber: director.phoneNumber || '',
        emergencyContact: director.emergencyContact || '',
        additionalInfo: director.additionalInfo || '',
        userType: director.userType || 'staff',
        status: director.status || 'Active', // ✅ prefill status
      });
    }
  }, [director]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!formData.fullName || !formData.email || !formData.phoneNumber) {
      alert('Please fill all required fields.');
      return;
    }

    try {
      const staffRef = ref(database, `staff/${staffId}`);
      
      // Update the staff member
      await update(staffRef, formData);

      alert('Staff updated successfully!');
      navigate(-1);
    } catch (error) {
      console.error('Error updating staff:', error);
      alert('Failed to update staff.');
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen flex flex-col items-center px-2 sm:px-4">
      <div className="w-full">

        {/* Header */}
        <div className="bg-blue-500 px-2 w-full sm:px-4 py-4 text-white flex items-center">
          <ArrowLeft onClick={() => navigate(-1)} className="w-5 sm:w-6 h-5 sm:h-6 mr-3 sm:mr-4 cursor-pointer" />
          <h1 className="text-lg sm:text-xl md:text-2xl font-medium">Edit Staff Member</h1>
        </div>

        {/* Form Content */}
        <div className="px-2 sm:px-4 py-6 space-y-6">
          {/* Basic Info Section */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-200 rounded-full flex items-center justify-center">
              <User className="w-5 sm:w-6 h-5 sm:h-6 text-gray-600" />
            </div>
            <h2 className="text-lg sm:text-xl md:text-2xl font-semibold text-gray-800">Basic Information</h2>
          </div>

          {/* Full Name */}
          <div className="relative">
            <div className="absolute left-3 sm:left-4 top-4 sm:top-4 z-10">
              <User className="w-4 sm:w-5 h-4 sm:h-5 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Full Name *"
              value={formData.fullName}
              onChange={(e) => handleInputChange('fullName', e.target.value)}
              className="w-full pl-10 sm:pl-12 pr-4 py-3 sm:py-4 border-2 border-gray-300 rounded-full text-gray-700 placeholder-gray-400 focus:border-blue-500 focus:outline-none text-sm sm:text-base"
            />
          </div>

          {/* Gender & Blood Group */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Gender */}
            <div className="relative">
              <label className="block text-sm sm:text-base text-gray-600 mb-1 sm:mb-2 ml-3 sm:ml-4">Gender</label>
              <div className="relative">
                <div className="absolute left-3 sm:left-4 top-3 sm:top-4 z-10">
                  <Users className="w-4 sm:w-5 h-4 sm:h-5 text-gray-400" />
                </div>
                <select
                  value={formData.gender}
                  onChange={(e) => handleInputChange('gender', e.target.value)}
                  className="w-full pl-10 sm:pl-12 pr-10 py-3 sm:py-4 border-2 border-gray-300 rounded-full text-gray-700 bg-white focus:border-blue-500 focus:outline-none appearance-none text-sm sm:text-base"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
                <ChevronDown className="absolute right-3 sm:right-4 top-3 sm:top-4 w-4 sm:w-5 h-4 sm:h-5 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {/* Blood Group */}
            <div className="relative">
              <label className="block text-sm sm:text-base text-gray-600 mb-1 sm:mb-2 ml-3 sm:ml-4">Blood Group</label>
              <div className="relative">
                <div className="absolute left-3 sm:left-4 top-3 sm:top-4 z-10">
                  <div className="w-4 sm:w-5 h-4 sm:h-5 bg-gray-400 rounded-full flex items-center justify-center">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                </div>
                <select
                  value={formData.bloodGroup}
                  onChange={(e) => handleInputChange('bloodGroup', e.target.value)}
                  className="w-full pl-10 sm:pl-12 pr-10 py-3 sm:py-4 border-2 border-gray-300 rounded-full text-gray-700 bg-white focus:border-blue-500 focus:outline-none appearance-none text-sm sm:text-base"
                >
                  <option value="None">None</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
                <ChevronDown className="absolute right-3 sm:right-4 top-3 sm:top-4 w-4 sm:w-5 h-4 sm:h-5 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Date of Birth */}
          <div className="relative">
            <label className="block text-sm sm:text-base text-gray-600 mb-1 sm:mb-2 ml-3 sm:ml-4">Date of Birth</label>
            <div className="absolute left-3 sm:left-4 top-12 sm:top-12 z-10">
              <Calendar className="w-4 sm:w-5 h-4 sm:h-5 text-gray-400" />
            </div>
            <input
              type="date"
              value={formData.dateOfBirth}
              onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
              className="w-full pl-10 sm:pl-12 pr-4 py-3 sm:py-4 border-2 border-gray-300 rounded-full text-gray-400 focus:border-blue-500 focus:outline-none text-sm sm:text-base"
            />
          </div>

          {/* Email & Password */}
          <div className="space-y-4">
            {/* Email */}
            <div className="relative">
              <div className="absolute left-3 sm:left-4 top-3 sm:top-4 z-10">
                <Mail className="w-4 sm:w-5 h-4 sm:h-5 text-gray-400" />
              </div>
              <input
                type="email"
                placeholder="Email Address *"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className="w-full pl-10 sm:pl-12 pr-4 py-3 sm:py-4 border-2 border-gray-300 rounded-full text-gray-700 placeholder-gray-400 focus:border-blue-500 focus:outline-none text-sm sm:text-base"
              />
            </div>

            {/* Password */}
            <div className="relative">
              <div className="absolute left-3 sm:left-4 top-3 sm:top-4 z-10">
                <Lock className="w-4 sm:w-5 h-4 sm:h-5 text-gray-400" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password *"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                className="w-full pl-10 sm:pl-12 pr-10 py-3 sm:py-4 border-2 border-gray-300 rounded-full text-gray-700 placeholder-gray-400 focus:border-blue-500 focus:outline-none text-sm sm:text-base"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 sm:right-4 top-3 sm:top-4"
              >
                {showPassword ? (
                  <EyeOff className="w-4 sm:w-5 h-4 sm:h-5 text-gray-400" />
                ) : (
                  <Eye className="w-4 sm:w-5 h-4 sm:h-5 text-gray-400" />
                )}
              </button>
            </div>
          </div>

          {/* Phone & Emergency */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Phone */}
            <div className="relative">
              <div className="absolute left-3 sm:left-4 top-3 sm:top-4 z-10">
                <Phone className="w-4 sm:w-5 h-4 sm:h-5 text-gray-400" />
              </div>
              <input
                type="tel"
                placeholder="Phone Number *"
                value={formData.phoneNumber}
                onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                className="w-full pl-10 sm:pl-12 pr-4 py-3 sm:py-4 border-2 border-gray-300 rounded-full text-gray-700 placeholder-gray-400 focus:border-blue-500 focus:outline-none text-sm sm:text-base"
              />
            </div>

            {/* Emergency */}
            <div className="relative">
              <div className="absolute left-3 sm:left-4 top-3 sm:top-4 z-10">
                <Star className="w-4 sm:w-5 h-4 sm:h-5 text-gray-400" />
              </div>
              <input
                type="tel"
                placeholder="Emergency Contact"
                value={formData.emergencyContact}
                onChange={(e) => handleInputChange('emergencyContact', e.target.value)}
                className="w-full pl-10 sm:pl-12 pr-4 py-3 sm:py-4 border-2 border-gray-300 rounded-full text-gray-700 placeholder-gray-400 focus:border-blue-500 focus:outline-none text-sm sm:text-base"
              />
            </div>
          </div>

          {/* User Type */}
          <div className="relative">
            <label className="block text-sm sm:text-base text-gray-600 mb-1 sm:mb-2 ml-3 sm:ml-4">
              User Type
            </label>
            <div className="relative">
              <div className="absolute left-3 sm:left-4 top-3 sm:top-4 z-10">
                <Users className="w-4 sm:w-5 h-4 sm:h-5 text-gray-400" />
              </div>
              <select
                value={formData.userType}
                onChange={(e) => handleInputChange("userType", e.target.value)}
                className="w-full pl-10 sm:pl-12 pr-10 py-3 sm:py-4 border-2 border-gray-300 rounded-full text-gray-700 bg-white focus:border-blue-500 focus:outline-none appearance-none text-sm sm:text-base"
              >
                <option value="staff">Staff</option>
                <option value="investor">Investor</option>
                <option value="director">Director</option>
                <option value="electrician">Electrician & Plumber</option>
              </select>
              <ChevronDown className="absolute right-3 sm:right-4 top-3 sm:top-4 w-4 sm:w-5 h-4 sm:h-5 text-gray-400 pointer-events-none" />
            </div>
          </div>

          {/* Status */}
          <div className="relative">
            <label className="block text-sm sm:text-base text-gray-600 mb-1 sm:mb-2 ml-3 sm:ml-4">
              Status
            </label>
            <div className="relative">
              <div className="absolute left-3 sm:left-4 top-3 sm:top-4 z-10">
                <Users className="w-4 sm:w-5 h-4 sm:h-5 text-gray-400" />
              </div>
              <select
                value={formData.status}
                onChange={(e) => handleInputChange("status", e.target.value)}
                className="w-full pl-10 sm:pl-12 pr-10 py-3 sm:py-4 border-2 border-gray-300 rounded-full text-gray-700 bg-white focus:border-blue-500 focus:outline-none appearance-none text-sm sm:text-base"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <ChevronDown className="absolute right-3 sm:right-4 top-3 sm:top-4 w-4 sm:w-5 h-4 sm:h-5 text-gray-400 pointer-events-none" />
            </div>
          </div>

          {/* Additional Info */}
          <div className="relative">
            <div className="absolute left-3 sm:left-4 top-3 sm:top-4 z-10">
              <Star className="w-4 sm:w-5 h-4 sm:h-5 text-gray-400" />
            </div>
            <textarea
              placeholder="Additional Information"
              value={formData.additionalInfo}
              onChange={(e) => handleInputChange('additionalInfo', e.target.value)}
              rows={3}
              className="w-full pl-10 sm:pl-12 pr-4 py-3 sm:py-4 border-2 border-gray-300 rounded-2xl text-gray-700 placeholder-gray-400 focus:border-blue-500 focus:outline-none resize-none text-sm sm:text-base"
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="px-2 sm:px-4 pb-6">
          <button
            type="button"
            onClick={handleSubmit}
            className="w-full bg-blue-500 text-white py-3 sm:py-4 rounded-full font-medium flex items-center justify-center space-x-2 hover:bg-blue-600 transition-colors text-sm sm:text-base"
          >
            <ArrowRight className="w-4 sm:w-5 h-4 sm:h-5" />
            <span>Update Staff</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditStaffForm;

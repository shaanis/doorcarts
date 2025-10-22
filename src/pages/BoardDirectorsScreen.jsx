import { useEffect, useState } from "react";
import { 
  ArrowLeft, User, Phone, MoreVertical, Eye, Edit, X, 
  Mail, Calendar, Users, Lock, Star, MapPin 
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { database } from "../firebase";
import { ref, onValue, remove } from "firebase/database";

const BoardDirectorsScreen = () => {
  const navigate = useNavigate();
  const [directors, setDirectors] = useState([]);
  const [showMenu, setShowMenu] = useState(null);
  const [selectedDirector, setSelectedDirector] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const staffRef = ref(database, "staff");
    const unsubscribe = onValue(staffRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const staffList = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));

        // Sort by createdAt (latest first)
        staffList.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        console.log("Sorted Staff List:", staffList);
        
        setDirectors(staffList);
      } else {
        setDirectors([]);
      }
    });

    return () => unsubscribe();
  }, []);

  const toggleMenu = (id) => {
    setShowMenu(showMenu === id ? null : id);
  };

  const handleView = (director) => {
    setShowMenu(null);
    setSelectedDirector(director);
    setShowModal(true);
  };

  const handleEdit = (director) => {
    setShowMenu(null);
    navigate("/edit-staff", { state: { director } });
  };

  const handleDelete = (id) => {
    setShowMenu(null);
    if (window.confirm("Are you sure you want to delete this staff member?")) {
      const staffRef = ref(database, `staff/${id}`);
      remove(staffRef)
        .then(() => {
          alert("Staff member deleted successfully");
        })
        .catch((error) => {
          console.error("Error deleting staff:", error);
          alert("Failed to delete staff member");
        });
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedDirector(null);
  };

  return (
    <div className="bg-gray-50 min-h-screen w-full">
      {/* Header */}
      <div className="bg-slate-600 px-4 sm:px-6 lg:px-8 py-3 sm:py-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <ArrowLeft
              className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 mr-3 sm:mr-4 cursor-pointer"
              onClick={() => navigate(-1)}
            />
            <h1 className="text-base sm:text-lg lg:text-xl font-medium">
              Board Directors
            </h1>
          </div>
          <User className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 cursor-pointer" />
        </div>
      </div>

      {/* Directors List */}
      <div className="space-y-4 sm:space-y-6 lg:space-y-8 mt-6">
        {directors.map((director) => (
          <div
            key={director.id}
            className="bg-white mx-4 sm:mx-6 lg:mx-8 rounded-lg shadow-sm p-3 sm:p-4 lg:p-6 relative"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-3 sm:space-x-4 lg:space-x-6">
                {/* Avatar */}
                <div
                  className={`w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20 ${
                    director.color || "bg-gray-600"
                  } rounded-full flex items-center justify-center text-white font-bold text-lg sm:text-xl lg:text-2xl`}
                >
                  {director.initials || director.fullName?.substring(0, 2)}
                </div>

                {/* Director Info */}
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h2 className="text-base sm:text-lg lg:text-xl font-semibold text-gray-900">
                      {director.fullName}
                    </h2>
                    <span
                      className={`${
                        director.status === "Active"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      } text-[10px] sm:text-xs lg:text-sm font-medium px-2 py-0.5 rounded`}
                    >
                      {director.status}
                    </span>
                  </div>
                  <p className="text-gray-600 text-xs sm:text-sm lg:text-base mb-2 sm:mb-3 capitalize">
                    {director.userType}
                  </p>

                  {/* Phone Number */}
                  <div className="flex items-center text-gray-500">
                    <Phone className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2" />
                    <span className="text-xs sm:text-sm lg:text-base">
                      {director.phoneNumber}
                    </span>
                  </div>
                </div>
              </div>

              {/* More Options */}
              <div className="relative">
                <MoreVertical 
                  className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 text-gray-400 cursor-pointer" 
                  onClick={() => toggleMenu(director.id)}
                />
                
                {showMenu === director.id && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-10">
                    <button
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full"
                      onClick={() => handleView(director)}
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View Details
                    </button>
                    <button
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full"
                      onClick={() => handleEdit(director)}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </button>
                    <button
                      className="flex items-center px-4 py-2 text-sm text-red-600 hover:bg-gray-100 w-full"
                      onClick={() => handleDelete(director.id)}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {directors.length === 0 && (
          <p className="text-center text-gray-500 mt-6">No directors found.</p>
        )}
      </div>

      {/* Spacer */}
      <div className="pb-10"></div>

      {/* Detail Modal */}
      {showModal && selectedDirector && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-800">Director Details</h2>
              <button onClick={closeModal} className="text-gray-500 hover:text-gray-700">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6">
              <div className="flex items-center mb-6">
                <div className="w-20 h-20 bg-blue-500 rounded-full flex items-center justify-center text-white text-2xl font-bold mr-4">
                  {selectedDirector.fullName?.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">{selectedDirector.fullName}</h3>
                  <div className="flex items-center mt-1">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      selectedDirector.status === "Active" 
                        ? "bg-green-100 text-green-800" 
                        : "bg-red-100 text-red-800"
                    }`}>
                      {selectedDirector.status}
                    </span>
                    <span className="ml-3 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium capitalize">
                      {selectedDirector.userType}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Personal Information */}
                <div className="space-y-4">
                  <h4 className="text-lg font-semibold text-gray-700 border-b pb-2">Personal Information</h4>
                  
                  <div className="flex items-center">
                    <Users className="w-5 h-5 text-gray-500 mr-3" />
                    <div>
                      <p className="text-sm text-gray-500">Gender</p>
                      <p className="font-medium">{selectedDirector.gender || "Not specified"}</p>
                    </div>
                  </div>

                  <div className="flex items-center">
                    <div className="w-5 h-5 bg-gray-500 rounded-full flex items-center justify-center mr-3">
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Blood Group</p>
                      <p className="font-medium">{selectedDirector.bloodGroup || "Not specified"}</p>
                    </div>
                  </div>

                  <div className="flex items-center">
                    <Calendar className="w-5 h-5 text-gray-500 mr-3" />
                    <div>
                      <p className="text-sm text-gray-500">Date of Birth</p>
                      <p className="font-medium">
                        {selectedDirector.dateOfBirth 
                          ? new Date(selectedDirector.dateOfBirth).toLocaleDateString() 
                          : "Not specified"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Contact Information */}
                <div className="space-y-4">
                  <h4 className="text-lg font-semibold text-gray-700 border-b pb-2">Contact Information</h4>
                  
                  <div className="flex items-center">
                    <Mail className="w-5 h-5 text-gray-500 mr-3" />
                    <div>
                      <p className="text-sm text-gray-500">Email</p>
                      <p className="font-medium">{selectedDirector.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center">
                    <Phone className="w-5 h-5 text-gray-500 mr-3" />
                    <div>
                      <p className="text-sm text-gray-500">Phone Number</p>
                      <p className="font-medium">{selectedDirector.phoneNumber}</p>
                    </div>
                  </div>

                  <div className="flex items-center">
                    <Star className="w-5 h-5 text-gray-500 mr-3" />
                    <div>
                      <p className="text-sm text-gray-500">Emergency Contact</p>
                      <p className="font-medium">{selectedDirector.emergencyContact || "Not specified"}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Additional Information */}
              {selectedDirector.additionalInfo && (
                <div className="mt-6">
                  <h4 className="text-lg font-semibold text-gray-700 border-b pb-2 mb-3">Additional Information</h4>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-gray-700">{selectedDirector.additionalInfo}</p>
                  </div>
                </div>
              )}

              

              {/* Created At */}
              {selectedDirector.createdAt && (
                <div className="mt-6 text-sm text-gray-500">
                  <p>Created: {new Date(selectedDirector.createdAt).toLocaleString()}</p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end p-6 border-t">
              <button
                onClick={closeModal}
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BoardDirectorsScreen;
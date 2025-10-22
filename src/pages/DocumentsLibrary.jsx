import React, { useState, useEffect } from "react";
import {
  ChevronLeftIcon,
  DocumentTextIcon,
  LockClosedIcon,
  ClockIcon,
  EllipsisVerticalIcon,
  CloudArrowUpIcon,
  ArrowDownTrayIcon,
  PencilIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { useNavigate } from "react-router-dom";
import { ref, onValue, remove } from "firebase/database";
import { database } from "../firebase";

const DocumentsLibrary = () => {
  const [activeTab, setActiveTab] = useState("All");
  const [documents, setDocuments] = useState([]);
  const [menuOpen, setMenuOpen] = useState(null);
  const navigate = useNavigate();

  const tabs = ["All", "Policies", "Reports", "General", "Archived"];

  // ✅ Load docs from Firebase Realtime DB
  useEffect(() => {
    const docsRef = ref(database, "documents");
    onValue(docsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const docs = Object.entries(data).map(([id, doc]) => {
          const status = doc.status || "Unknown";
          const category = doc.category || "General";

          return {
            id,
            ...doc,
            statusColor:
              status.toLowerCase() === "active"
                ? "bg-green-100 text-green-700"
                : status.toLowerCase() === "draft"
                ? "bg-yellow-100 text-yellow-700"
                : status.toLowerCase() === "archived"
                ? "bg-gray-200 text-gray-700"
                : "bg-gray-100 text-gray-500",
            categoryColor:
              category.toLowerCase() === "policies"
                ? "bg-purple-100 text-purple-700"
                : category.toLowerCase() === "reports"
                ? "bg-blue-100 text-blue-700"
                : "bg-gray-100 text-gray-700",
          };
        });
        setDocuments(docs);
      } else {
        setDocuments([]);
      }
    });
  }, []);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest(".menu-container")) {
        setMenuOpen(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // ✅ Filter by tab
  const filteredDocuments = documents.filter((doc) => {
    if (activeTab === "All") return true;
    if (activeTab === "Policies")
      return (doc.category || "").toLowerCase() === "policies";
    if (activeTab === "Reports")
      return (doc.category || "").toLowerCase() === "reports";
    if (activeTab === "General")
      return (doc.category || "").toLowerCase() === "general";
    if (activeTab === "Archived")
      return (doc.status || "").toLowerCase() === "archived";
    return true;
  });

  // Actions
  const handleUploadDocument = () => {
    navigate("/document/add");
  };

  const handleDelete = async (docId) => {
    if (window.confirm("Are you sure you want to delete this document?")) {
      await remove(ref(database, `documents/${docId}`));
    }
    setMenuOpen(null);
  };

  const handleEdit = (docId) => {
    navigate(`/document/edit/${docId}`);
    setMenuOpen(null);
  };

  const handleDownload = (doc) => {
    if (doc.fileUrl) {
      window.open(doc.fileUrl, "_blank");
    } else {
      alert("No file attached (metadata only)");
    }
    setMenuOpen(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-indigo-600 text-white">
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-indigo-700 rounded-full"
            >
              <ChevronLeftIcon className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-medium">Documents Library</h1>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-4 pb-4">
          <div className="flex space-x-1 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2 rounded-full text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? "bg-white text-indigo-600"
                    : "text-indigo-100 hover:text-white hover:bg-indigo-700"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Document List */}
      <div className="px-4 py-4 space-y-4">
        {filteredDocuments.map((doc) => (
          <div
            key={doc.id}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 relative"
          >
            <div className="flex items-start justify-between">
              {/* Left Side */}
              <div className="flex items-start space-x-3 flex-1">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <DocumentTextIcon className="w-6 h-6 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-2">
                    <h3 className="text-base font-semibold text-gray-900 truncate">
                      {doc.title}
                    </h3>
                    <span
                      className={`px-2 py-1 rounded-md text-xs font-medium ${doc.statusColor}`}
                    >
                      {doc.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{doc.fileName}</p>
                  <div className="flex items-center space-x-2 text-xs">
                    <span
                      className={`px-2 py-1 rounded-md font-medium ${doc.categoryColor}`}
                    >
                      {doc.category}
                    </span>
                    <div className="flex items-center space-x-1 text-red-600">
                      <LockClosedIcon className="w-3 h-3" />
                      <span className="font-medium">{doc.visibility}</span>
                    </div>
                    <div className="flex items-center space-x-1 text-gray-500">
                      <ClockIcon className="w-3 h-3" />
                      <span>
                        {doc.expiryDate
                          ? doc.expiryDate
                          : new Date(doc.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Side - 3 dot menu */}
              <div className="relative menu-container">
                <button
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  onClick={() =>
                    setMenuOpen(menuOpen === doc.id ? null : doc.id)
                  }
                >
                  <EllipsisVerticalIcon className="w-5 h-5 text-gray-400" />
                </button>

                {menuOpen === doc.id && (
                  <div className="absolute right-0 top-10 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-20 py-1">
                    {/* Download Option */}
                    <button
                      onClick={() => handleDownload(doc)}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-3 transition-colors"
                    >
                      <ArrowDownTrayIcon className="w-4 h-4 text-gray-500" />
                      <span>Download</span>
                    </button>

                    <hr className="my-1 border-gray-100" />

                    {/* Edit Option */}
                    <button
                      onClick={() => handleEdit(doc.id)}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-3 transition-colors"
                    >
                      <PencilIcon className="w-4 h-4 text-blue-500" />
                      <span>Edit Information</span>
                    </button>

                    <hr className="my-1 border-gray-100" />

                    {/* Delete Option */}
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center space-x-3 transition-colors"
                    >
                      <TrashIcon className="w-4 h-4 text-red-500" />
                      <span>Delete Document</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {/* Empty State */}
        {filteredDocuments.length === 0 && (
          <div className="text-center py-12">
            <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-sm font-medium text-gray-900">
              No documents found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Get started by uploading a new document.
            </p>
          </div>
        )}
      </div>

      {/* Floating Upload Button */}
      <div className="fixed bottom-6 right-6">
        <button
          onClick={handleUploadDocument}
          className="flex items-center space-x-2 bg-indigo-600 text-white px-6 py-4 rounded-full shadow-lg hover:bg-indigo-700 transition-all duration-200 transform hover:scale-105"
        >
          <CloudArrowUpIcon className="w-6 h-6" />
          <span className="font-medium">Upload Document</span>
        </button>
      </div>
    </div>
  );
};

export default DocumentsLibrary;

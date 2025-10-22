import React, { useState } from "react";
import {
  CloudArrowUpIcon,
  DocumentTextIcon,
  FolderIcon,
  FlagIcon,
  DocumentIcon,
  CalendarIcon,
} from "@heroicons/react/24/outline";

import { ref as dbRef, push } from "firebase/database";
import { database } from "../firebase"; // ✅ only database
import { useNavigate } from "react-router-dom";

const DocumentUpload = () => {
  const [formData, setFormData] = useState({
    title: "",
    category: "Policies",
    status: "Active",
    description: "",
    visibility: "All Directors",
    expiryDate: "",
    selectedFile: null,
  });
  const navigate = useNavigate()

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Handle input change
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  // Handle file selection
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    setFormData((prev) => ({
      ...prev,
      selectedFile: file,
    }));
  };

  // Reset form
  const handleCancel = () => {
    setFormData({
      title: "",
      category: "Policies",
      status: "Active",
      description: "",
      visibility: "All Directors",
      expiryDate: "",
      selectedFile: null,
    });
    setErrors({});
  };

  // Submit form
  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Please enter a document title";
    }
    if (!formData.selectedFile) {
      newErrors.file = "Please select a document file";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setLoading(true);

      // ✅ Only save metadata (no storage upload)
      const docData = {
        title: formData.title,
        category: formData.category,
        status: formData.status,
        description: formData.description,
        visibility: formData.visibility,
        expiryDate: formData.expiryDate || null,
        fileName: formData.selectedFile.name, // only file name
        createdAt: new Date().toISOString(),
      };

      await push(dbRef(database, "documents"), docData);

      alert("✅ Document metadata saved successfully!");
      navigate('/documents/all');
      handleCancel();
    } catch (error) {
      console.error("Save failed:", error);
      alert("❌ Failed to save document metadata");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="flex items-center px-4 py-4">
          <button onClick={()=>navigate(-1)} className="mr-4 p-2 hover:bg-gray-100 rounded-full">
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <CloudArrowUpIcon className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-medium text-gray-900">
              Upload Document
            </h1>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-4 py-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* File Upload Section */}
          <div className="bg-white rounded-lg border-2 border-dashed border-gray-300 p-8">
            <div className="text-center">
              <CloudArrowUpIcon className="mx-auto h-16 w-16 text-gray-400" />
              <div className="mt-4">
                <label htmlFor="file-upload" className="cursor-pointer">
                  <span className="text-lg font-medium text-gray-700">
                    Click to select document file
                  </span>
                  <input
                    id="file-upload"
                    name="file-upload"
                    type="file"
                    className="sr-only"
                    onChange={handleFileSelect}
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,image/*"
                  />
                </label>
                <p className="mt-2 text-sm text-gray-500">
                  Supported: PDF, DOC, XLS, PPT, TXT, Images, Archives
                </p>
                {formData.selectedFile && (
                  <div className="mt-3 text-sm text-green-600 flex items-center justify-center">
                    <DocumentIcon className="w-4 h-4 mr-1" />
                    {formData.selectedFile.name}
                  </div>
                )}
                {errors.file && (
                  <p className="mt-1 text-sm text-red-600">{errors.file}</p>
                )}
              </div>
            </div>
          </div>

          {/* Document Title */}
          <div>
            <label className="flex items-center text-base font-medium text-gray-700 mb-2">
              <DocumentTextIcon className="w-5 h-5 mr-2 text-gray-600" />
              Document Title *
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors ${
                errors.title ? "border-red-500" : "border-gray-300"
              }`}
              placeholder="Enter document title"
            />
            {errors.title && (
              <p className="mt-1 text-sm text-red-600">{errors.title}</p>
            )}
          </div>

          {/* Category & Status */}
          <div className="grid grid-cols-2 gap-4">
            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <div className="relative">
                <FolderIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none appearance-none bg-white"
                >
                  <option value="Policies">Policies</option>
                  <option value="Reports">Reports</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <div className="relative">
                <FlagIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none appearance-none bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="Draft">Draft</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
              <DocumentIcon className="w-5 h-5 mr-2 text-gray-600" />
              Description (Optional)
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
              placeholder="Enter description..."
            />
          </div>

          {/* Visibility */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-base font-medium text-gray-900 mb-4">
              Visibility Settings
            </h3>
            <div className="space-y-3">
              {["Private", "All Directors", "Selected Directors"].map(
                (option) => (
                  <label key={option} className="flex items-center">
                    <input
                      type="radio"
                      name="visibility"
                      value={option}
                      checked={formData.visibility === option}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                    />
                    <span className="ml-3 text-sm text-gray-700">{option}</span>
                  </label>
                )
              )}
            </div>
          </div>

          {/* Expiry Date */}
          <div>
            <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
              <CalendarIcon className="w-5 h-5 mr-2 text-gray-600" />
              Expiry Date (Optional)
            </label>
            <input
              type="date"
              name="expiryDate"
              value={formData.expiryDate}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-4 pt-4">
            <button
              type="button"
              onClick={handleCancel}
              className="flex-1 py-3 px-4 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 px-4 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DocumentUpload;

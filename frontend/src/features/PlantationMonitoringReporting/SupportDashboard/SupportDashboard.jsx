import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { generateReport } from "../../../components/Report";
import {
  getWithRetry,
  postWithRetry,
  putWithRetry,
  deleteWithRetry,
} from "../../../api/retry";
import http from "../../../api/http";
import { FaFilePdf, FaPlus, FaEdit, FaTrash, FaSearch, FaReply, FaEye, FaUserMd, FaCheckCircle, FaTimes } from "react-icons/fa";

const SupportDashboard = () => {
  const navigate = useNavigate();
  const [issues, setIssues] = useState([]);
  const [responses, setResponses] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [issueTypeFilter, setIssueTypeFilter] = useState("all");
  const [responseFilter, setResponseFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [isResponseModalOpen, setResponseModalOpen] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [responseFormData, setResponseFormData] = useState({
    responseText: "",
  });
  const [errors, setErrors] = useState({});
  const [expandedIssue, setExpandedIssue] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  const fetchData = async () => {
    try {
      const [iRes, rRes] = await Promise.all([
        getWithRetry("/issues", 3),
        getWithRetry("/responses", 3),
      ]);
      setIssues(iRes.data);
      setResponses(rRes.data);
    } catch (err) {
      console.error("❌ Failed to fetch:", err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/");
  };

  useEffect(() => {
    (async () => {
      try {
        await http.get("/health");
        await fetchData();
      } catch {
        setTimeout(fetchData, 1000);
      }
    })();
  }, []);

  const handleAddResponse = (issue) => {
    setSelectedIssue(issue);
    setResponseFormData({ responseText: "" });
    setResponseModalOpen(true);
  };

  const handleEditResponse = (response) => {
    setSelectedIssue(response.issueId);
    setResponseFormData({ responseText: response.responseText, _id: response._id });
    setResponseModalOpen(true);
  };

  const handleSaveResponse = async () => {
    const newErrors = {};
    if (!responseFormData.responseText.trim()) {
      newErrors.responseText = "⚠️ Response text is required";
    } else if (responseFormData.responseText.length < 10) {
      newErrors.responseText = "⚠️ Response text must be at least 10 characters";
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      if (responseFormData._id) {
        await putWithRetry(`/responses/${responseFormData._id}`, {
          responseText: responseFormData.responseText,
        });
      } else {
        await postWithRetry("/responses", {
          issueId: selectedIssue._id,
          responseText: responseFormData.responseText,
        });
      }
      await fetchData();
      setResponseModalOpen(false);
      setResponseFormData({ responseText: "" });
      setErrors({});
      setSuccessMessage('Response saved successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      console.error("❌ Error saving response:", err.response?.data || err.message);
      setErrors({ submit: err.response?.data?.error || "Failed to save response" });
    }
  };

  const handleDeleteResponse = async (id) => {
    if (!window.confirm("Are you sure you want to delete this response?")) return;
    try {
      await deleteWithRetry(`/responses/${id}`);
      await fetchData();
      setSuccessMessage('Response deleted successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      console.error("❌ Error deleting response:", err);
      setErrors({ submit: 'Failed to delete response. Please try again.' });
      setTimeout(() => setErrors({}), 3000);
    }
  };

  const handleReport = () => {
    generateReport(
      "Support Dashboard Report",
      ["Issue ID", "Plot ID", "Issue Type", "Status", "Responses Count"],
      issues.map((i) => [
        i.plantIssueid,
        i.plotid,
        i.issueType,
        i.status,
        responses.filter((r) => r.issueId && r.issueId._id === i._id).length,
      ]),
      "SupportDashboardReport.pdf"
    );
  };

  const toggleExpanded = (issueId) => {
    setExpandedIssue(expandedIssue === issueId ? null : issueId);
  };

  const filteredIssues = issues.filter(
    (i) =>
      i.plantIssueid?.toLowerCase().includes(search.toLowerCase()) ||
      i.plotid?.toString().includes(search) ||
      i.issueType?.toLowerCase().includes(search.toLowerCase())
  ).filter((i) => {
    if (statusFilter === "all") return true;
    return i.status === statusFilter;
  }).filter((i) => {
    if (issueTypeFilter === "all") return true;
    return i.issueType === issueTypeFilter;
  }).filter((i) => {
    if (responseFilter === "all") return true;
    const issueResponses = responses.filter((r) => r.issueId && r.issueId._id === i._id);
    if (responseFilter === "has-responses") return issueResponses.length > 0;
    if (responseFilter === "no-responses") return issueResponses.length === 0;
    return true;
  }).filter((i) => {
    if (dateFilter === "all") return true;
    const issueDate = new Date(i.createdAt);
    const now = new Date();
    const diffTime = Math.abs(now - issueDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (dateFilter === "today") return diffDays === 1;
    if (dateFilter === "week") return diffDays <= 7;
    if (dateFilter === "month") return diffDays <= 30;
    return true;
  });

  const getStatusColor = (status) => {
    return status === "Open"
      ? "bg-red-100 text-red-800"
      : "bg-orange-100 text-orange-800";
  };

  const getIssueTypeColor = (type) => {
    const colors = {
      Pest: "bg-orange-100 text-orange-800",
      Disease: "bg-red-100 text-red-800",
      "Soil Problem": "bg-yellow-100 text-yellow-800",
      "Water Stress": "bg-orange-100 text-orange-800",
      Other: "bg-gray-100 text-gray-800",
    };
    return colors[type] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="w-full px-4">
        {/* Header */}
        <div className="mb-8 sm:mb-12 relative">
          {/* Logout Button - Positioned in top-right */}
          <div className="absolute top-0 right-0 z-10">
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium shadow-sm transition-colors duration-200"
            >
              <span>🚪</span>
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>

          <div className="text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-orange-500 rounded-xl shadow-sm mb-4">
              <FaUserMd className="text-white text-lg" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
              Support Dashboard
            </h1>
            <p className="text-gray-600 text-sm sm:text-base max-w-lg mx-auto">
              Professional support and expert responses for plantation health management
            </p>
          </div>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-lg">
            <div className="flex items-center gap-3">
              <FaCheckCircle className="text-orange-600 flex-shrink-0" />
              <p className="text-orange-800 font-medium">{successMessage}</p>
            </div>
          </div>
        )}

        {/* Consultation Responses Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
                <FaUserMd className="text-white text-sm" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Consultation Responses</h2>
                <p className="text-gray-600 text-sm">Expert consultation responses and recommendations</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-gray-900">{responses.length}</div>
              <div className="text-xs text-gray-500">Total Responses</div>
            </div>
          </div>

          {responses.length === 0 ? (
            <div className="py-12">
              <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
                <FaReply className="text-gray-400 text-lg" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Consultation Responses</h3>
              <p className="text-gray-600 text-sm">Consultation responses will appear here once added to issues</p>
            </div>
          ) : (
            <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
              {responses.slice(0, 6).map((response) => (
                <div key={response._id} className="bg-gray-50 rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                      <FaUserMd className="text-orange-600 text-xs" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-medium text-gray-900 truncate">
                          Issue: {response.issueId?.plantIssueid || 'Unknown Issue'}
                        </h4>
                        <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded">
                          {new Date(response.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-gray-700 text-sm leading-relaxed mb-3 line-clamp-3">
                        {response.responseText}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500">Plot {response.issueId?.plotid || 'N/A'}</span>
                          <span className="text-xs text-gray-400">•</span>
                          <span className={`text-xs px-2 py-1 rounded ${getIssueTypeColor(response.issueId?.issueType)}`}>
                            {response.issueId?.issueType || 'Other'}
                          </span>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleEditResponse(response)}
                            className="p-1 text-orange-600 hover:text-orange-700 hover:bg-orange-50 rounded transition-colors"
                            title="Edit Response"
                          >
                            <FaEdit className="text-xs" />
                          </button>
                          <button
                            onClick={() => handleDeleteResponse(response._id)}
                            className="p-1 text-red-600 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                            title="Delete Response"
                          >
                            <FaTrash className="text-xs" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {responses.length > 6 && (
            <div className="mt-6">
              <p className="text-gray-600 text-sm">
                Showing 6 of {responses.length} responses. View full details in the issues section above.
              </p>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex flex-col gap-4">
            {/* Search and Report Row */}
            <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
              <div className="relative flex-1 max-w-full lg:max-w-md">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaSearch className="text-gray-400 text-sm" />
                </div>
                <input
                  type="text"
                  placeholder="Search plantation issues..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-colors text-gray-900 placeholder-gray-500"
                />
              </div>
              <button
                onClick={handleReport}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-gray-900 text-white rounded-lg font-medium shadow-sm hover:bg-gray-800 transition-colors"
              >
                <FaFilePdf className="text-sm" />
                <span>Generate Report</span>
              </button>
            </div>

            {/* Filters Row */}
            <div className="flex flex-wrap gap-3 items-center">
              <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <FaSearch className="text-orange-500" />
                <span>Filters:</span>
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent shadow-sm hover:border-gray-300 transition-all duration-200 text-sm bg-white"
              >
                <option value="all">All Status</option>
                <option value="Open">Open Issues</option>
                <option value="Closed">Closed Issues</option>
              </select>

              {/* Issue Type Filter */}
              <select
                value={issueTypeFilter}
                onChange={(e) => setIssueTypeFilter(e.target.value)}
                className="px-3 py-2 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent shadow-sm hover:border-gray-300 transition-all duration-200 text-sm bg-white"
              >
                <option value="all">All Types</option>
                <option value="Pest">Pest</option>
                <option value="Disease">Disease</option>
                <option value="Soil Problem">Soil Problem</option>
                <option value="Water Stress">Water Stress</option>
                <option value="Other">Other</option>
              </select>

              {/* Response Filter */}
              <select
                value={responseFilter}
                onChange={(e) => setResponseFilter(e.target.value)}
                className="px-3 py-2 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent shadow-sm hover:border-gray-300 transition-all duration-200 text-sm bg-white"
              >
                <option value="all">All Issues</option>
                <option value="has-responses">Has Responses</option>
                <option value="no-responses">No Responses</option>
              </select>

              {/* Date Filter */}
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-3 py-2 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent shadow-sm hover:border-gray-300 transition-all duration-200 text-sm bg-white"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>

              {/* Clear Filters Button */}
              {(statusFilter !== "all" || issueTypeFilter !== "all" || responseFilter !== "all" || dateFilter !== "all") && (
                <button
                  onClick={() => {
                    setStatusFilter("all");
                    setIssueTypeFilter("all");
                    setResponseFilter("all");
                    setDateFilter("all");
                  }}
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition-colors duration-200 text-sm flex items-center gap-1"
                >
                  <FaTimes className="text-xs" />
                  Clear Filters
                </button>
              )}
            </div>

            {/* Filter Results Summary */}
            <div className="flex items-center justify-between text-sm text-gray-600 border-t border-gray-100 pt-3">
              <div className="flex items-center gap-4">
                <span>Showing <strong>{filteredIssues.length}</strong> of <strong>{issues.length}</strong> issues</span>
                {(statusFilter !== "all" || issueTypeFilter !== "all" || responseFilter !== "all" || dateFilter !== "all") && (
                  <div className="flex items-center gap-2">
                    <span className="text-orange-600 font-medium">Active filters:</span>
                    <div className="flex flex-wrap gap-1">
                      {statusFilter !== "all" && (
                        <span className="px-2 py-1 bg-orange-100 text-orange-800 rounded text-xs font-medium">
                          Status: {statusFilter}
                        </span>
                      )}
                      {issueTypeFilter !== "all" && (
                        <span className="px-2 py-1 bg-orange-100 text-orange-800 rounded text-xs font-medium">
                          Type: {issueTypeFilter}
                        </span>
                      )}
                      {responseFilter !== "all" && (
                        <span className="px-2 py-1 bg-orange-100 text-orange-800 rounded text-xs font-medium">
                          {responseFilter === "has-responses" ? "Has Responses" : "No Responses"}
                        </span>
                      )}
                      {dateFilter !== "all" && (
                        <span className="px-2 py-1 bg-orange-100 text-orange-800 rounded text-xs font-medium">
                          {dateFilter === "today" ? "Today" :
                           dateFilter === "week" ? "This Week" :
                           "This Month"}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Issues Grid */}
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
          {filteredIssues.map((issue) => {
            const issueResponses = responses.filter((r) => r.issueId && r.issueId._id === issue._id);
            const isExpanded = expandedIssue === issue._id;

            return (
              <div key={issue._id} className="group bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow overflow-hidden">
                <div className="p-6">
                  {/* Issue Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between mb-4 gap-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold text-gray-900 mb-1 truncate">{issue.plantIssueid}</h3>
                      <p className="text-sm text-gray-600">Plot {issue.plotid}</p>
                    </div>
                    <div className="flex-shrink-0">
                      <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${getStatusColor(issue.status)}`}>
                        {issue.status}
                      </span>
                    </div>
                  </div>

                  {/* Issue Type */}
                  <div className="mb-4">
                    <span className={`inline-flex items-center px-3 py-1 rounded-md text-xs font-medium ${getIssueTypeColor(issue.issueType)}`}>
                      {issue.issueType}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-gray-700 text-sm mb-6 leading-relaxed line-clamp-3">{issue.description}</p>

                  {/* Actions */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    {/* Add Response Button */}
                    <button
                      onClick={() => handleAddResponse(issue)}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg font-medium shadow-sm hover:bg-orange-700 transition-colors"
                    >
                      <FaReply className="text-xs" />
                      <span>Add Response</span>
                    </button>

                    {/* View Responses Button */}
                    <button
                      onClick={() => toggleExpanded(issue._id)}
                      className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium shadow-sm transition-colors ${
                        issueResponses.length > 0
                          ? 'bg-orange-600 text-white hover:bg-orange-700'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
                      }`}
                    >
                      <FaEye className="text-xs" />
                      <span>{issueResponses.length} Response{issueResponses.length !== 1 ? 's' : ''}</span>
                    </button>
                  </div>
                </div>

                {/* Responses Section */}
                {isExpanded && (
                  <div className="border-t border-gray-200 bg-gray-50 px-6 py-4">
                    {issueResponses.length === 0 ? (
                      <div className="py-6">
                        <div className="w-8 h-8 bg-gray-200 rounded-lg flex items-center justify-center mb-2">
                          <FaReply className="text-gray-400 text-sm" />
                        </div>
                        <p className="text-gray-500 text-sm font-medium">No responses yet</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {issueResponses.map((resp) => (
                          <div key={resp._id} className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
                            <div className="flex items-start gap-3">
                              <div className="flex-shrink-0 w-6 h-6 bg-orange-100 rounded-lg flex items-center justify-center">
                                <FaUserMd className="text-orange-600 text-xs" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-gray-700 text-sm leading-relaxed mb-2">{resp.responseText}</p>
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <span className="text-xs text-gray-500 font-medium">
                                    {new Date(resp.createdAt).toLocaleDateString()}
                                  </span>
                                  <div className="flex gap-1">
                                    <button
                                      onClick={() => handleEditResponse(resp)}
                                      className="p-1 text-orange-600 hover:text-orange-700 hover:bg-orange-50 rounded transition-colors"
                                      title="Edit Response"
                                    >
                                      <FaEdit className="text-xs" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteResponse(resp._id)}
                                      className="p-1 text-red-600 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                                      title="Delete Response"
                                    >
                                      <FaTrash className="text-xs" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {filteredIssues.length === 0 && (
          <div className="py-12">
            <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
              <FaSearch className="text-gray-400 text-lg" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No issues found</h3>
            <p className="text-gray-600 text-sm">Try adjusting your search criteria</p>
          </div>
        )}
      </div>

      {/* Response Modal */}
      {isResponseModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full shadow-lg border border-gray-200 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
                    <FaReply className="text-white text-sm" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                      {responseFormData._id ? "Edit Response" : "Add Response"}
                    </h2>
                    <p className="text-gray-600 text-sm">Provide expert guidance</p>
                  </div>
                </div>
                <button
                  onClick={() => setResponseModalOpen(false)}
                  className="w-6 h-6 bg-gray-100 hover:bg-gray-200 rounded flex items-center justify-center transition-colors"
                >
                  <FaTimes className="text-gray-600 text-xs" />
                </button>
              </div>

              <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-center gap-2 mb-2">
                  <FaUserMd className="text-gray-600 text-sm" />
                  <span className="text-sm font-medium text-gray-700">Issue Details</span>
                </div>
                <p className="text-gray-600 text-sm">
                  <strong className="text-gray-900">{selectedIssue?.plantIssueid}</strong> - {selectedIssue?.issueType}
                </p>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Your Expert Response
                </label>
                <textarea
                  className="w-full px-3 py-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 resize-none transition-colors text-gray-900 placeholder-gray-500"
                  placeholder="Share your professional insights and recommendations..."
                  value={responseFormData.responseText}
                  onChange={(e) =>
                    setResponseFormData({ ...responseFormData, responseText: e.target.value })
                  }
                  rows={6}
                />
                <div className="flex justify-between items-center mt-2 text-xs text-gray-500">
                  <span>{responseFormData.responseText.length} characters</span>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    responseFormData.responseText.length >= 10
                      ? 'bg-orange-100 text-orange-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {responseFormData.responseText.length >= 10 ? 'Valid' : 'Too short'}
                  </span>
                </div>
              </div>

              {errors.responseText && (
                <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <span className="text-red-600 text-xs">⚠</span>
                    <p className="text-red-700 text-sm font-medium">{errors.responseText}</p>
                  </div>
                </div>
              )}

              {errors.submit && (
                <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <span className="text-red-600 text-xs">⚠</span>
                    <p className="text-red-700 text-sm font-medium">{errors.submit}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => setResponseModalOpen(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveResponse}
                  className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-lg font-medium shadow-sm hover:bg-orange-700 transition-colors"
                >
                  {responseFormData._id ? "Update Response" : "Add Response"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupportDashboard;

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Clock,
  MapPin,
  Users,
  Wrench,
  Zap,
  Droplets,
  Phone,
  MessageCircle,
  CheckCircle,
  XCircle,
  AlertCircle,
  Search,
  Filter,
  MoreVertical,
  Download,
  Star,
  TrendingUp,
  DollarSign,
  Package,
  Clock4,
  HardHat,
  Settings,
} from "lucide-react";

const TechnicianDashboard = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));
  const [activeTab, setActiveTab] = useState("overview");
  const [timeRange, setTimeRange] = useState("today");
  const [loading, setLoading] = useState(true);

  // Mock data - in real app, this would come from API
  const [dashboardData, setDashboardData] = useState({
    technician: {
      name: user?.fullName || "John Technician",
      role: user?.userType || "electrician",
      rating: 4.8,
      completedJobs: 247,
      memberSince: "2022",
    },
    overview: {
      totalRevenue: 12500,
      todayRevenue: 850,
      activeJobs: 3,
      completedToday: 2,
      pendingRequests: 4,
      averageRating: 4.7,
    },
    jobs: [
      {
        id: 1,
        customer: "Sarah Johnson",
        service: "Electrical Wiring",
        type: "electrical",
        address: "123 Main St, Apt 4B",
        scheduledDate: "2024-12-16",
        scheduledTime: "09:00",
        status: "scheduled",
        priority: "high",
        estimatedDuration: 3,
        estimatedCost: 450,
        contact: "+1 (555) 123-4567",
      },
      {
        id: 2,
        customer: "Mike Thompson",
        service: "Pipe Repair",
        type: "plumbing",
        address: "456 Oak Avenue",
        scheduledDate: "2024-12-16",
        scheduledTime: "13:30",
        status: "in-progress",
        priority: "medium",
        estimatedDuration: 2,
        estimatedCost: 320,
        contact: "+1 (555) 987-6543",
      },
      {
        id: 3,
        customer: "Lisa Rodriguez",
        service: "Circuit Breaker Installation",
        type: "electrical",
        address: "789 Pine Road",
        scheduledDate: "2024-12-16",
        scheduledTime: "16:00",
        status: "scheduled",
        priority: "medium",
        estimatedDuration: 1.5,
        estimatedCost: 280,
        contact: "+1 (555) 456-7890",
      },
      {
        id: 4,
        customer: "David Wilson",
        service: "Water Heater Installation",
        type: "plumbing",
        address: "321 Elm Street",
        scheduledDate: "2024-12-17",
        scheduledTime: "10:00",
        status: "pending",
        priority: "high",
        estimatedDuration: 4,
        estimatedCost: 1200,
        contact: "+1 (555) 234-5678",
      },
      {
        id: 5,
        customer: "Emily Chen",
        service: "Light Fixture Installation",
        type: "electrical",
        address: "654 Birch Lane",
        scheduledDate: "2024-12-17",
        scheduledTime: "14:00",
        status: "pending",
        priority: "low",
        estimatedDuration: 1,
        estimatedCost: 150,
        contact: "+1 (555) 345-6789",
      },
    ],
    recentActivity: [
      {
        id: 1,
        type: "job-completed",
        message: "Completed electrical inspection for Robert Brown",
        time: "2 hours ago",
        amount: 200,
      },
      {
        id: 2,
        type: "payment-received",
        message: "Payment received for pipe repair job",
        time: "4 hours ago",
        amount: 320,
      },
      {
        id: 3,
        type: "new-booking",
        message: "New booking: Water heater installation",
        time: "6 hours ago",
        amount: 1200,
      },
      {
        id: 4,
        type: "customer-review",
        message: "New 5-star review from Sarah Johnson",
        time: "1 day ago",
        amount: null,
      },
    ],
    metrics: {
      jobsCompleted: 47,
      revenueThisMonth: 12500,
      averageJobTime: 2.5,
      customerSatisfaction: 4.7,
      repeatCustomers: 65,
    },
    inventory: [
      {
        id: 1,
        name: "Circuit Breakers",
        category: "electrical",
        quantity: 24,
        lowStock: 10,
        currentStock: 8,
        status: "low",
      },
      {
        id: 2,
        name: "PVC Pipes",
        category: "plumbing",
        quantity: 50,
        lowStock: 15,
        currentStock: 12,
        status: "low",
      },
      {
        id: 3,
        name: "Wire Connectors",
        category: "electrical",
        quantity: 100,
        lowStock: 20,
        currentStock: 45,
        status: "good",
      },
      {
        id: 4,
        name: "Faucet Parts",
        category: "plumbing",
        quantity: 30,
        lowStock: 10,
        currentStock: 25,
        status: "good",
      },
    ],
  });

  useEffect(() => {
    // Simulate API loading
    setTimeout(() => setLoading(false), 1000);
  }, []);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatTime = (time) => {
    const [hours, minutes] = time.split(":");
    const h = parseInt(hours);
    const ampm = h >= 12 ? "PM" : "AM";
    const hr = h % 12 || 12;
    return `${hr}:${minutes} ${ampm}`;
  };

  const formatDate = (date) => {
    const d = new Date(date);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    if (d.toDateString() === today.toDateString()) return "Today";
    if (d.toDateString() === tomorrow.toDateString()) return "Tomorrow";
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800";
      case "in-progress":
        return "bg-amber-100 text-amber-800";
      case "completed":
        return "bg-green-100 text-green-800";
      case "pending":
        return "bg-gray-100 text-gray-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800";
      case "medium":
        return "bg-amber-100 text-amber-800";
      case "low":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getServiceIcon = (type) => {
    switch (type) {
      case "electrical":
        return <Zap className="w-4 h-4" />;
      case "plumbing":
        return <Droplets className="w-4 h-4" />;
      default:
        return <Settings className="w-4 h-4" />;
    }
  };

  const getServiceColor = (type) => {
    switch (type) {
      case "electrical":
        return "bg-yellow-50 text-yellow-600";
      case "plumbing":
        return "bg-blue-50 text-blue-600";
      default:
        return "bg-gray-50 text-gray-600";
    }
  };

  const handleJobAction = (jobId, action) => {
    // In real app, this would update the job status via API
    console.log(`Job ${jobId}: ${action}`);
    // Update local state for demo
    setDashboardData(prev => ({
      ...prev,
      jobs: prev.jobs.map(job =>
        job.id === jobId ? { ...job, status: action === "start" ? "in-progress" : "completed" } : job
      )
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-lg ${
                dashboardData.technician.role === 'electrician' 
                  ? 'bg-yellow-50' 
                  : 'bg-blue-50'
              }`}>
                {dashboardData.technician.role === 'electrician' ? (
                  <Zap className="w-6 h-6 text-yellow-600" />
                ) : (
                  <Droplets className="w-6 h-6 text-blue-600" />
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Technician Dashboard
                </h1>
                <p className="text-gray-600">
                  Welcome back, {dashboardData.technician.name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>
              <button className="p-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors">
                <Download className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            {["overview", "schedule", "jobs", "inventory", "reports"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 px-1 border-b-2 font-medium text-sm capitalize transition-colors ${
                  activeTab === tab
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Overview Tab */}
        {activeTab === "overview" && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Total Revenue */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Total Revenue
                    </p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      {formatCurrency(dashboardData.overview.totalRevenue)}
                    </p>
                    <div className="flex items-center gap-1 mt-2">
                      <TrendingUp className="w-4 h-4 text-green-500" />
                      <span className="text-sm text-green-600">+12%</span>
                      <span className="text-sm text-gray-500">this month</span>
                    </div>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg">
                    <DollarSign className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </div>

              {/* Active Jobs */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Active Jobs
                    </p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      {dashboardData.overview.activeJobs}
                    </p>
                    <p className="text-sm text-gray-500 mt-2">
                      {dashboardData.overview.completedToday} completed today
                    </p>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <Package className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </div>

              {/* Pending Requests */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Pending Requests
                    </p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      {dashboardData.overview.pendingRequests}
                    </p>
                    <p className="text-sm text-gray-500 mt-2">Awaiting confirmation</p>
                  </div>
                  <div className="p-3 bg-amber-50 rounded-lg">
                    <Clock4 className="w-6 h-6 text-amber-600" />
                  </div>
                </div>
              </div>

              {/* Customer Rating */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Customer Rating
                    </p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      {dashboardData.overview.averageRating}
                    </p>
                    <div className="flex items-center gap-1 mt-2">
                      <Star className="w-4 h-4 text-yellow-500 fill-current" />
                      <span className="text-sm text-gray-500">
                        {dashboardData.technician.completedJobs} jobs
                      </span>
                    </div>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-lg">
                    <Star className="w-6 h-6 text-purple-600 fill-current" />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Today's Schedule */}
              <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Today's Schedule
                  </h2>
                  <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                    View All
                  </button>
                </div>
                <div className="space-y-4">
                  {dashboardData.jobs
                    .filter(job => job.status === "scheduled" || job.status === "in-progress")
                    .slice(0, 3)
                    .map((job) => (
                    <div key={job.id} className="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-lg ${getServiceColor(job.type)}`}>
                          {getServiceIcon(job.type)}
                        </div>
                        <div>
                          <h3 className="font-medium text-gray-900">
                            {job.service}
                          </h3>
                          <p className="text-sm text-gray-500">{job.customer}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            <span className="text-xs text-gray-500">{job.address}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-medium text-gray-900">
                            {formatTime(job.scheduledTime)}
                          </p>
                          <p className="text-xs text-gray-500">{job.estimatedDuration}h</p>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(job.status)}`}>
                          {job.status.replace("-", " ")}
                        </span>
                        {job.status === "scheduled" && (
                          <button
                            onClick={() => handleJobAction(job.id, "start")}
                            className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                          >
                            Start
                          </button>
                        )}
                        {job.status === "in-progress" && (
                          <button
                            onClick={() => handleJobAction(job.id, "complete")}
                            className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                          >
                            Complete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Activity */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                  Recent Activity
                </h2>
                <div className="space-y-3">
                  {dashboardData.recentActivity.map((activity) => (
                    <div key={activity.id} className="flex items-center gap-3">
                      <div className="p-2 bg-gray-50 rounded-lg">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">
                          {activity.message}
                        </p>
                        <p className="text-xs text-gray-500">{activity.time}</p>
                      </div>
                      {activity.amount && (
                        <span className="text-sm font-medium text-green-600">
                          +{formatCurrency(activity.amount)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* Schedule Tab */}
        {activeTab === "schedule" && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900">Job Schedule</h2>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search jobs..."
                    className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <select className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                  <option>All Types</option>
                  <option>Electrical</option>
                  <option>Plumbing</option>
                </select>
              </div>
            </div>
            <div className="space-y-4">
              {dashboardData.jobs.map((job) => (
                <div key={job.id} className="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-lg ${getServiceColor(job.type)}`}>
                      {getServiceIcon(job.type)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-gray-900">{job.service}</h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(job.priority)}`}>
                          {job.priority} priority
                        </span>
                      </div>
                      <p className="text-sm text-gray-500">{job.customer}</p>
                      <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {job.address}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDate(job.scheduledDate)} at {formatTime(job.scheduledTime)}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-medium text-gray-900">
                        {formatCurrency(job.estimatedCost)}
                      </p>
                      <p className="text-sm text-gray-500">{job.estimatedDuration}h est.</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(job.status)}`}>
                      {job.status.replace("-", " ")}
                    </span>
                    <div className="flex items-center gap-2">
                      <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors" title="Call Customer">
                        <Phone className="w-4 h-4 text-gray-600" />
                      </button>
                      <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors" title="Message">
                        <MessageCircle className="w-4 h-4 text-gray-600" />
                      </button>
                      <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                        <MoreVertical className="w-4 h-4 text-gray-600" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Inventory Tab */}
        {activeTab === "inventory" && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900">Inventory Management</h2>
              <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                Order Supplies
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {dashboardData.inventory.map((item) => (
                <div key={item.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${getServiceColor(item.category)}`}>
                        {getServiceIcon(item.category)}
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-900">{item.name}</h3>
                        <p className="text-sm text-gray-500 capitalize">{item.category}</p>
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      item.status === "low" ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"
                    }`}>
                      {item.status === "low" ? "Low Stock" : "In Stock"}
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Current Stock</span>
                      <span className="font-medium">{item.currentStock} units</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          item.currentStock <= item.lowStock ? "bg-red-500" : "bg-green-500"
                        }`}
                        style={{ width: `${(item.currentStock / item.quantity) * 100}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>Low stock alert: {item.lowStock}</span>
                      <span>Capacity: {item.quantity}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reports Tab */}
        {activeTab === "reports" && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">Reports & Analytics</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-green-50 rounded-lg">
                    <DollarSign className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">Monthly Revenue</h3>
                    <p className="text-2xl font-bold text-gray-900">{formatCurrency(12500)}</p>
                  </div>
                </div>
                <p className="text-sm text-green-600">+12% from last month</p>
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-blue-50 rounded-lg">
                    <Package className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">Jobs Completed</h3>
                    <p className="text-2xl font-bold text-gray-900">47</p>
                  </div>
                </div>
                <p className="text-sm text-blue-600">+8% from last month</p>
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-purple-50 rounded-lg">
                    <Star className="w-5 h-5 text-purple-600 fill-current" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">Customer Satisfaction</h3>
                    <p className="text-2xl font-bold text-gray-900">4.7/5</p>
                  </div>
                </div>
                <p className="text-sm text-purple-600">Based on 42 reviews</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TechnicianDashboard;
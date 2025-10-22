import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  DollarSign,
  PieChart,
  Building2,
  Calendar,
  Eye,
  Download,
  Filter,
  MoreVertical,
  Users,
  Target,
  BarChart3,
  Wallet,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  Search,
} from "lucide-react";

const InvestorDashboard = () => {
  const navigate = useNavigate();
  const [timeRange, setTimeRange] = useState("1y");
  const [selectedPortfolio, setSelectedPortfolio] = useState("all");
  const [loading, setLoading] = useState(true);

  // Mock data - in real app, this would come from API
  const [dashboardData, setDashboardData] = useState({
    overview: {
      totalValue: 1250000,
      todayChange: 12500,
      todayChangePercent: 1.01,
      totalReturn: 250000,
      totalReturnPercent: 25.0,
      cashBalance: 75000,
    },
    portfolio: {
      stocks: 65,
      bonds: 20,
      crypto: 10,
      cash: 5,
    },
    performance: [
      { month: "Jan", value: 1000000, return: 2.1 },
      { month: "Feb", value: 1021000, return: 1.8 },
      { month: "Mar", value: 1040000, return: 1.9 },
      { month: "Apr", value: 1062000, return: 2.1 },
      { month: "May", value: 1085000, return: 2.2 },
      { month: "Jun", value: 1110000, return: 2.3 },
      { month: "Jul", value: 1138000, return: 2.5 },
      { month: "Aug", value: 1165000, return: 2.4 },
      { month: "Sep", value: 1192000, return: 2.3 },
      { month: "Oct", value: 1220000, return: 2.4 },
      { month: "Nov", value: 1235000, return: 1.2 },
      { month: "Dec", value: 1250000, return: 1.2 },
    ],
    investments: [
      {
        id: 1,
        name: "Tech Growth Fund",
        type: "Mutual Fund",
        value: 350000,
        allocation: 28,
        return: 32.5,
        status: "active",
        risk: "High",
      },
      {
        id: 2,
        name: "Government Bonds",
        type: "Bonds",
        value: 250000,
        allocation: 20,
        return: 4.2,
        status: "active",
        risk: "Low",
      },
      {
        id: 3,
        name: "Real Estate REIT",
        type: "REIT",
        value: 200000,
        allocation: 16,
        return: 12.8,
        status: "active",
        risk: "Medium",
      },
      {
        id: 4,
        name: "Blockchain Ventures",
        type: "Crypto",
        value: 125000,
        allocation: 10,
        return: 45.2,
        status: "active",
        risk: "High",
      },
      {
        id: 5,
        name: "Blue Chip Stocks",
        type: "Stocks",
        value: 275000,
        allocation: 22,
        return: 18.6,
        status: "active",
        risk: "Medium",
      },
      {
        id: 6,
        name: "Cash Reserve",
        type: "Cash",
        value: 50000,
        allocation: 4,
        return: 0.5,
        status: "active",
        risk: "Low",
      },
    ],
    recentActivity: [
      {
        id: 1,
        type: "investment",
        action: "Added funds",
        amount: 25000,
        date: "2024-12-15",
        time: "14:30",
        status: "completed",
      },
      {
        id: 2,
        type: "trade",
        action: "Bought Tech Growth",
        amount: 15000,
        date: "2024-12-14",
        time: "10:15",
        status: "completed",
      },
      {
        id: 3,
        type: "dividend",
        action: "Dividend received",
        amount: 3200,
        date: "2024-12-10",
        time: "09:00",
        status: "completed",
      },
      {
        id: 4,
        type: "withdrawal",
        action: "Funds withdrawn",
        amount: -10000,
        date: "2024-12-05",
        time: "16:45",
        status: "completed",
      },
    ],
    alerts: [
      {
        id: 1,
        type: "warning",
        message: "High volatility in crypto portfolio",
        date: "2024-12-15",
        priority: "medium",
      },
      {
        id: 2,
        type: "info",
        message: "Quarterly report available for review",
        date: "2024-12-14",
        priority: "low",
      },
      {
        id: 3,
        type: "success",
        message: "Investment goal reached: Emergency Fund",
        date: "2024-12-10",
        priority: "low",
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
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatPercent = (value) => {
    return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "pending":
        return <Clock className="w-4 h-4 text-amber-500" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <AlertCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getAlertIcon = (type) => {
    switch (type) {
      case "warning":
        return <AlertCircle className="w-4 h-4 text-amber-500" />;
      case "info":
        return <Eye className="w-4 h-4 text-blue-500" />;
      case "success":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      default:
        return <AlertCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading your investment portfolio...</p>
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
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Investment Dashboard
              </h1>
              <p className="text-gray-600">Welcome back, Investor!</p>
            </div>
            <div className="flex items-center gap-4">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="1m">1 Month</option>
                <option value="3m">3 Months</option>
                <option value="1y">1 Year</option>
                <option value="all">All Time</option>
              </select>
              <button className="p-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors">
                <Download className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Total Portfolio Value */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Total Portfolio Value
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {formatCurrency(dashboardData.overview.totalValue)}
                </p>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp className="w-4 h-4 text-green-500" />
                  <span className="text-sm text-green-600">
                    {formatPercent(dashboardData.overview.todayChangePercent)}
                  </span>
                  <span className="text-sm text-gray-500">Today</span>
                </div>
              </div>
              <div className="p-3 bg-blue-50 rounded-lg">
                <DollarSign className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          {/* Total Return */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Total Return
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {formatCurrency(dashboardData.overview.totalReturn)}
                </p>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp className="w-4 h-4 text-green-500" />
                  <span className="text-sm text-green-600">
                    {formatPercent(dashboardData.overview.totalReturnPercent)}
                  </span>
                  <span className="text-sm text-gray-500">All Time</span>
                </div>
              </div>
              <div className="p-3 bg-green-50 rounded-lg">
                <BarChart3 className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          {/* Cash Balance */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Cash Balance
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {formatCurrency(dashboardData.overview.cashBalance)}
                </p>
                <p className="text-sm text-gray-500 mt-2">Available to invest</p>
              </div>
              <div className="p-3 bg-amber-50 rounded-lg">
                <Wallet className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>

          {/* Portfolio Diversity */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Portfolio Diversity
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">6 Assets</p>
                <p className="text-sm text-gray-500 mt-2">Across 4 categories</p>
              </div>
              <div className="p-3 bg-purple-50 rounded-lg">
                <PieChart className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Performance Chart */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Portfolio Performance
              </h2>
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <select className="text-sm border-0 focus:ring-0">
                  <option>Monthly</option>
                  <option>Quarterly</option>
                  <option>Yearly</option>
                </select>
              </div>
            </div>
            <div className="h-64">
              {/* Simple bar chart implementation */}
              <div className="flex items-end justify-between h-48 gap-2 mt-4">
                {dashboardData.performance.map((month, index) => (
                  <div key={month.month} className="flex flex-col items-center flex-1">
                    <div
                      className="w-full bg-gradient-to-t from-blue-500 to-blue-600 rounded-t transition-all hover:from-blue-600 hover:to-blue-700"
                      style={{
                        height: `${(month.value / 1300000) * 100}%`,
                        minHeight: "20px",
                      }}
                    />
                    <span className="text-xs text-gray-500 mt-2">
                      {month.month}
                    </span>
                    <span className="text-xs font-medium text-gray-700">
                      {formatPercent(month.return)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Portfolio Allocation */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">
              Portfolio Allocation
            </h2>
            <div className="space-y-4">
              {Object.entries(dashboardData.portfolio).map(([asset, percent]) => (
                <div key={asset} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-3 h-3 rounded-full ${
                        asset === "stocks"
                          ? "bg-blue-500"
                          : asset === "bonds"
                          ? "bg-green-500"
                          : asset === "crypto"
                          ? "bg-amber-500"
                          : "bg-gray-500"
                      }`}
                    />
                    <span className="capitalize text-sm font-medium text-gray-700">
                      {asset}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-20 bg-gray-200 rounded-full h-2">
                      <div
                        className="h-2 rounded-full bg-blue-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium text-gray-900 w-8">
                      {percent}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Investments List */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Your Investments
              </h2>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search investments..."
                  className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="space-y-4">
              {dashboardData.investments.map((investment) => (
                <div
                  key={investment.id}
                  className="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-blue-50 rounded-lg">
                      <Building2 className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {investment.name}
                      </h3>
                      <p className="text-sm text-gray-500">{investment.type}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="font-medium text-gray-900">
                        {formatCurrency(investment.value)}
                      </p>
                      <p
                        className={`text-sm ${
                          investment.return >= 0
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        {formatPercent(investment.return)}
                      </p>
                    </div>
                    <div className="w-px h-8 bg-gray-200" />
                    <div className="text-right">
                      <p className="text-sm text-gray-500">Allocation</p>
                      <p className="font-medium text-gray-900">
                        {investment.allocation}%
                      </p>
                    </div>
                    <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                      <MoreVertical className="w-4 h-4 text-gray-400" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity & Alerts */}
          <div className="space-y-6">
            {/* Recent Activity */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Recent Activity
              </h2>
              <div className="space-y-3">
                {dashboardData.recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-center gap-3">
                    {getStatusIcon(activity.status)}
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        {activity.action}
                      </p>
                      <p className="text-xs text-gray-500">
                        {activity.date} at {activity.time}
                      </p>
                    </div>
                    <span
                      className={`text-sm font-medium ${
                        activity.amount >= 0 ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {activity.amount >= 0 ? "+" : ""}
                      {formatCurrency(activity.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Alerts */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Important Alerts
              </h2>
              <div className="space-y-3">
                {dashboardData.alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                  >
                    {getAlertIcon(alert.type)}
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        {alert.message}
                      </p>
                      <p className="text-xs text-gray-500">{alert.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvestorDashboard;
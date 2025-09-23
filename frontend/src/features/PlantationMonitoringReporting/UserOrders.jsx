import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import http from "../../api/http";

export default function UserOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/");
  };

  // Fetch user orders
  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await http.get("/orders/my-orders");
      setOrders(response.data);
    } catch (err) {
      setError("Failed to load orders");
      console.error("Error fetching orders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-800 border border-amber-200';
      case 'approved': return 'bg-gradient-to-r from-emerald-100 to-green-100 text-emerald-800 border border-emerald-200';
      case 'rejected': return 'bg-gradient-to-r from-red-100 to-rose-100 text-red-800 border border-red-200';
      case 'completed': return 'bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 border border-blue-200';
      case 'payment_required': return 'bg-gradient-to-r from-purple-100 to-violet-100 text-purple-800 border border-purple-200';
      default: return 'bg-gradient-to-r from-gray-100 to-slate-100 text-gray-800 border border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return '⏳';
      case 'approved': return '✅';
      case 'rejected': return '❌';
      case 'completed': return '�';
      case 'payment_required': return '💳';
      default: return '❓';
    }
  };

  const handlePayment = (orderId) => {
    navigate(`/user/payment?orderId=${orderId}`);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg">Loading orders...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-red-500 text-lg">{error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 relative overflow-hidden">
      {/* Unique Background Elements */}
      <div className="absolute inset-0 -z-10">
        {/* Primary geometric pattern */}
        <div className="absolute top-0 left-0 w-full h-full opacity-5">
          <div className="absolute top-20 left-10 w-96 h-96 bg-gradient-to-br from-blue-400/40 to-indigo-400/40 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 right-10 w-[500px] h-[500px] bg-gradient-to-br from-indigo-400/30 to-purple-400/30 rounded-full blur-3xl animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-br from-purple-300/20 to-pink-300/20 rounded-full blur-3xl animate-pulse delay-500"></div>
        </div>

        {/* Floating particles effect */}
        <div className="absolute inset-0">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 bg-gradient-to-r from-blue-400/20 to-indigo-400/20 rounded-full animate-bounce"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${2 + Math.random() * 2}s`
              }}
            ></div>
          ))}
        </div>

        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-[0.02]" style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, rgba(59, 130, 246, 0.3) 1px, transparent 0)`,
          backgroundSize: '50px 50px'
        }}></div>
      </div>
      {/* Modern Navigation */}
      <nav className="bg-white/80 backdrop-blur-lg shadow-sm border-b border-gray-200/50 sticky top-0 z-50">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center cursor-pointer" onClick={() => navigate("/user")}>
              <div className="w-10 h-10 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 rounded-xl flex items-center justify-center mr-3 shadow-lg">
                <span className="text-white text-lg font-bold">C</span>
              </div>
              <div>
                <span className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
                  Cinnex
                </span>
                <div className="text-xs text-gray-500 -mt-1">Premium Quality</div>
              </div>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-1">
              <button
                onClick={() => navigate("/user")}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-amber-600 hover:bg-amber-50 transition-all duration-200"
              >
                🏠 Home
              </button>
              <button
                onClick={() => navigate("/user")}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-amber-600 hover:bg-amber-50 transition-all duration-200"
              >
                🛒 Shop
              </button>
              <button
                onClick={() => navigate("/user/orders")}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  window.location.pathname === "/user/orders"
                    ? "bg-amber-500 text-white shadow-md"
                    : "text-gray-600 hover:text-amber-600 hover:bg-amber-50"
                }`}
              >
                📦 Orders
              </button>
              <button
                onClick={() => navigate("/user/payments")}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-amber-600 hover:bg-amber-50 transition-all duration-200"
              >
                💳 Payments
              </button>
            </div>

            {/* Right Side Actions */}
            <div className="flex items-center space-x-3">
              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="hidden sm:flex items-center px-4 py-2 bg-gradient-to-r from-gray-100 to-gray-200 hover:from-gray-200 hover:to-gray-300 text-gray-700 rounded-lg text-sm font-medium transition-all duration-200 shadow-sm hover:shadow-md"
              >
                <span className="mr-2">🚪</span>
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="py-8 px-4">
        <div className="max-w-screen-xl mx-auto">
          {/* Modern Header Section */}
          <div className="relative mb-16">
            {/* Enhanced Background Elements */}
            <div className="absolute inset-0 -z-10">
              <div className="absolute top-10 left-10 w-72 h-72 bg-gradient-to-br from-blue-400/20 to-indigo-400/20 rounded-full blur-3xl animate-pulse"></div>
              <div className="absolute bottom-10 right-10 w-96 h-96 bg-gradient-to-br from-indigo-400/15 to-purple-400/15 rounded-full blur-3xl animate-pulse delay-1000"></div>
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-br from-blue-300/10 to-indigo-300/10 rounded-full blur-3xl animate-pulse delay-500"></div>

              {/* Additional unique elements */}
              <div className="absolute top-20 right-20 w-32 h-32 bg-gradient-to-br from-cyan-400/15 to-blue-400/15 rounded-full blur-2xl animate-pulse delay-700"></div>
              <div className="absolute bottom-32 left-20 w-40 h-40 bg-gradient-to-br from-violet-400/12 to-purple-400/12 rounded-full blur-2xl animate-pulse delay-300"></div>
            </div>

            <div className="text-center relative">
              {/* Enhanced Modern Icon */}
              <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 rounded-3xl mb-8 shadow-2xl transform hover:scale-105 transition-all duration-500 relative">
                <span className="text-4xl filter drop-shadow-sm">📦</span>
                {/* Icon glow effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 rounded-3xl blur-xl opacity-50 animate-pulse"></div>
              </div>

              {/* Professional Title with enhanced styling */}
              <h1 className="text-4xl md:text-6xl font-bold mb-6 text-white drop-shadow-2xl relative">
                <span className="bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent drop-shadow-lg relative">
                  My Orders
                  {/* Text glow effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent blur-sm opacity-50"></div>
                </span>
              </h1>

              {/* Enhanced Subtitle */}
              <div className="max-w-4xl mx-auto">
                <p className="text-xl text-white/90 mb-4 leading-relaxed drop-shadow-lg font-medium">
                  Track your order history and manage payments with ease
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <div className="inline-flex items-center px-4 py-2 bg-white/90 backdrop-blur-md rounded-full text-blue-800 text-sm font-medium border border-blue-200/50 shadow-lg">
                    <span className="w-2 h-2 bg-blue-500 rounded-full mr-2 animate-pulse"></span>
                    Professional Order Management
                  </div>
                  <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-indigo-500/90 to-purple-500/90 backdrop-blur-md rounded-full text-white text-sm font-medium border border-indigo-300/50 shadow-lg">
                    <span className="w-2 h-2 bg-white rounded-full mr-2 animate-pulse"></span>
                    Real-time Tracking
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Orders List */}
          {orders.length === 0 ? (
            <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-xl border border-gray-200/50 p-16 text-center max-w-md mx-auto hover:shadow-2xl transition-all duration-500 relative overflow-hidden group">
              {/* Empty state glow effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-indigo-500/5 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

              <div className="text-7xl mb-6 filter drop-shadow-sm relative z-10">📦</div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3 relative z-10">No Orders Yet</h3>
              <p className="text-gray-600 text-lg mb-8 leading-relaxed relative z-10">Start your shopping journey to see your orders here</p>
              <button
                onClick={() => navigate("/user")}
                className="group/btn px-8 py-4 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 hover:from-amber-600 hover:via-orange-600 hover:to-red-600 text-white rounded-2xl font-semibold text-lg shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300"></div>
                <span className="relative flex items-center">
                  🛍️ Start Shopping
                  <span className="ml-2 group-hover/btn:translate-x-1 transition-transform duration-200">→</span>
                </span>
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {orders.map((order) => (
                <div key={order._id} className="group bg-white/95 backdrop-blur-sm rounded-3xl shadow-xl border border-gray-200/50 hover:shadow-2xl hover:border-blue-300/50 transition-all duration-500 overflow-hidden hover:-translate-y-2 relative">
                  {/* Unique card glow effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-indigo-500/5 to-purple-500/5 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                  {/* Order Header */}
                  <div className="bg-gradient-to-r from-blue-50/50 to-indigo-50/50 px-8 py-6 border-b border-gray-200/50 relative">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                          <span className="text-white text-xl">📦</span>
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors duration-300">
                            Order #{order.orderId}
                          </h3>
                          <p className="text-gray-600 font-medium flex items-center">
                            <span className="mr-2">📅</span>
                            {new Date(order.createdAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                        <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold shadow-sm backdrop-blur-sm ${getStatusColor(order.status)}`}>
                          <span className="mr-2 text-lg">{getStatusIcon(order.status)}</span>
                          {order.status.replace('_', ' ').toUpperCase()}
                        </span>
                        {order.status === 'payment_required' && (
                          <button
                            onClick={() => handlePayment(order._id)}
                            className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white rounded-2xl font-bold text-sm shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden"
                          >
                            <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
                            <span className="relative flex items-center">
                              <span className="mr-2">💳</span>
                              Pay Now
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Order Items */}
                  <div className="px-8 py-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                      {order.items?.filter(item => item.addedBy !== 'factory').map((item, index) => (
                        <div key={index} className="flex items-center space-x-4 p-4 bg-gradient-to-r from-gray-50/50 to-blue-50/30 rounded-2xl border border-gray-100/50 hover:shadow-md transition-all duration-300 hover:scale-105 relative overflow-hidden group/item">
                          {/* Item glow effect */}
                          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-indigo-500/5 opacity-0 group-hover/item:opacity-100 transition-opacity duration-300"></div>

                          <div className="w-12 h-12 bg-gradient-to-r from-amber-400 to-orange-400 rounded-xl flex items-center justify-center shadow-sm group-hover/item:scale-110 transition-transform duration-300 relative z-10">
                            <span className="text-lg">
                              {item.category === "harvest" && "🌾"}
                              {item.category === "resource" && "🛠️"}
                              {item.category === "final product" && "🏷️"}
                            </span>
                          </div>
                          <div className="flex-1 relative z-10">
                            <p className="font-semibold text-gray-900 text-sm group-hover/item:text-blue-700 transition-colors duration-300">{item.name}</p>
                            <p className="text-gray-600 text-xs flex items-center">
                              <span className="mr-1">📊</span>
                              {item.quantity} {item.unit} × ${item.price}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Enhanced Order Total */}
                    <div className="flex justify-between items-center p-6 bg-gradient-to-r from-gray-50/50 to-blue-50/30 rounded-2xl border border-gray-100/50 relative overflow-hidden group/total">
                      {/* Total glow effect */}
                      <div className="absolute inset-0 bg-gradient-to-r from-green-500/5 to-emerald-500/5 opacity-0 group-hover/total:opacity-100 transition-opacity duration-300"></div>

                      <span className="text-gray-700 font-semibold relative z-10 flex items-center">
                        <span className="mr-2">💰</span>
                        Total Amount (Your Items):
                      </span>
                      <span className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent relative z-10 group-hover/total:scale-105 transition-transform duration-300">
                        ${order.items?.filter(item => item.addedBy !== 'factory').reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Order Notes */}
                  {order.notes && (
                    <div className="px-8 pb-6">
                      <div className="p-4 bg-gradient-to-r from-blue-50/50 to-indigo-50/30 rounded-2xl border border-blue-200/30 relative overflow-hidden group/notes">
                        {/* Notes glow effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-indigo-500/5 opacity-0 group-hover/notes:opacity-100 transition-opacity duration-300"></div>

                        <div className="flex items-start space-x-3 relative z-10">
                          <div className="text-blue-600 text-lg mt-0.5 group-hover/notes:scale-110 transition-transform duration-300">💬</div>
                          <div>
                            <p className="text-blue-800 font-semibold text-sm mb-1 flex items-center">
                              <span className="mr-2">📝</span>
                              Order Note
                            </p>
                            <p className="text-blue-700 text-sm leading-relaxed">{order.notes}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
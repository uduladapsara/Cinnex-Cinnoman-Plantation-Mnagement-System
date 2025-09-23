import React, { useEffect, useState, useCallback } from "react";
import http from "../../api/http";
import { useNavigate } from "react-router-dom";

const UserShop = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [currentView, setCurrentView] = useState("home"); // "home" or "shop"
  const navigate = useNavigate();

  // Fetch inventory items
  const fetchItems = async () => {
    try {
      setLoading(true);
      const response = await http.get("/inventory");
      // Filter to show only available items (not out of stock)
      const availableItems = response.data.filter(item => item.status !== "Out of Stock");
      setItems(availableItems);
    } catch (err) {
      setError("Failed to load shop items");
      console.error("Error fetching inventory:", err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/");
  };

  // Cart functions
  const addToCart = (item, quantity = 1) => {
    // Check if requested quantity is available
    if (quantity > item.quantity) {
      alert(`Only ${item.quantity} ${item.unit} available in stock`);
      return;
    }

    setCart(prevCart => {
      const existingItem = prevCart.find(cartItem => cartItem.itemId === item.itemId);
      if (existingItem) {
        const newQuantity = existingItem.quantity + quantity;
        if (newQuantity > item.quantity) {
          alert(`Cannot add more items. Only ${item.quantity} ${item.unit} available in stock`);
          return prevCart;
        }
        return prevCart.map(cartItem =>
          cartItem.itemId === item.itemId
            ? { ...cartItem, quantity: newQuantity }
            : cartItem
        );
      } else {
        return [...prevCart, {
          itemId: item.itemId,
          name: item.name,
          category: item.category,
          unit: item.unit,
          price: item.price || 10, // Use actual price from inventory, fallback to 10
          quantity,
          maxAvailable: item.quantity, // Track max available for validation
        }];
      }
    });
  };

  const removeFromCart = (itemId) => {
    setCart(prevCart => prevCart.filter(item => item.itemId !== itemId));
  };

  const updateCartQuantity = (itemId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
    } else {
      setCart(prevCart =>
        prevCart.map(item =>
          item.itemId === itemId ? { ...item, quantity } : item
        )
      );
    }
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const clearCart = () => {
    setCart([]);
  };

  const placeOrder = async () => {
    if (cart.length === 0) return;

    try {
      const orderData = {
        items: cart,
        totalAmount: getCartTotal(),
      };

      // Place the order
      await http.post("/orders", orderData);

      // Update inventory quantities for each cart item
      for (const cartItem of cart) {
        try {
          const inventoryItem = items.find(item => item.itemId === cartItem.itemId);
          if (inventoryItem) {
            const newQuantity = inventoryItem.quantity - cartItem.quantity;

            // Update inventory via API
            await http.put(`/inventory/${inventoryItem._id}`, {
              quantity: newQuantity,
              previousQuantity: inventoryItem.quantity
            });
          }
        } catch (inventoryError) {
          console.error(`Failed to update inventory for ${cartItem.name}:`, inventoryError);
          // Continue with other items even if one fails
        }
      }

      // Refresh inventory data
      await fetchItems();

      clearCart();
      alert("Order placed successfully! Inventory has been updated.");
    } catch (err) {
      alert("Failed to place order. Please try again.");
      console.error("Error placing order:", err);
    }
  };

  // Check for orders requiring payment
  const checkPaymentRequiredOrders = useCallback(async () => {
    try {
      const response = await http.get('/orders/my-orders');
      const paymentRequiredOrder = response.data.find(order => order.status === 'payment_required');
      if (paymentRequiredOrder) {
        // Redirect to payment page
        navigate(`/user/payment?orderId=${paymentRequiredOrder._id}`);
      }
    } catch (err) {
      console.error('Error checking payment required orders:', err);
    }
  }, [navigate]);

  useEffect(() => {
    fetchItems();
    checkPaymentRequiredOrders();
  }, [checkPaymentRequiredOrders]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg">Loading shop...</div>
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* Modern Navigation */}
      <nav className="bg-white/80 backdrop-blur-lg shadow-sm border-b border-gray-200/50 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center cursor-pointer" onClick={() => setCurrentView("home")}>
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
                onClick={() => setCurrentView("home")}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  currentView === "home"
                    ? "bg-amber-500 text-white shadow-md"
                    : "text-gray-600 hover:text-amber-600 hover:bg-amber-50"
                }`}
              >
                🏠 Home
              </button>
              <button
                onClick={() => setCurrentView("shop")}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  currentView === "shop"
                    ? "bg-amber-500 text-white shadow-md"
                    : "text-gray-600 hover:text-amber-600 hover:bg-amber-50"
                }`}
              >
                �️ Shop
              </button>
              <button
                onClick={() => navigate("/user/orders")}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-amber-600 hover:bg-amber-50 transition-all duration-200"
              >
                � Orders
              </button>
              <button
                onClick={() => navigate("/user/payments")}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-amber-600 hover:bg-amber-50 transition-all duration-200"
              >
                � Payments
              </button>
            </div>

            {/* Right Side Actions */}
            <div className="flex items-center space-x-3">
              {/* Cart Button */}
              <button
                onClick={() => setShowCart(true)}
                className="relative p-2 text-gray-600 hover:text-amber-600 transition-colors duration-200 group"
              >
                <div className="w-6 h-6 flex items-center justify-center">
                  <span className="text-xl group-hover:scale-110 transition-transform duration-200">🛒</span>
                </div>
                {cart.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold shadow-lg animate-pulse">
                    {cart.length}
                  </span>
                )}
              </button>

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

      {/* Home Page */}
      {currentView === "home" && (
        <div className="relative overflow-hidden min-h-screen">
          {/* Background Images */}
          <div className="absolute inset-0 -z-10">
            {/* Primary background image */}
            <div
              className="absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{
                backgroundImage: `url('/spice-cinnamon.jpg')`,
                opacity: 0.3,
                filter: 'brightness(0.6) contrast(1.0) saturate(1.1) blur(1px)',
                backgroundColor: '#f59e0b' // Fallback color
              }}
              onError={(e) => {
                e.target.style.backgroundColor = '#f59e0b';
                e.target.style.opacity = '0.1';
              }}
            ></div>

            {/* Secondary overlay image */}
            <div
              className="absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{
                backgroundImage: `url('/Untitled-design-15.png')`,
                opacity: 0.22,
                filter: 'brightness(0.8) contrast(0.9) saturate(1.0) blur(0.5px)',
                backgroundColor: '#ea580c' // Fallback color
              }}
              onError={(e) => {
                e.target.style.backgroundColor = '#ea580c';
                e.target.style.opacity = '0.08';
              }}
            ></div>

            {/* Gradient overlays for depth */}
            <div className="absolute inset-0 bg-gradient-to-br from-amber-900/60 via-orange-800/50 to-red-900/60"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/20"></div>

            {/* Decorative elements */}
            <div className="absolute top-20 left-10 w-72 h-72 bg-gradient-to-br from-amber-400/30 to-orange-400/30 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute bottom-20 right-10 w-96 h-96 bg-gradient-to-br from-orange-400/25 to-red-400/25 rounded-full blur-3xl animate-pulse delay-1000"></div>
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-br from-amber-300/20 to-orange-300/20 rounded-full blur-3xl animate-pulse delay-500"></div>
          </div>

          {/* Hero Section */}
          <section className="relative py-20 px-4">
            <div className="max-w-7xl mx-auto text-center">
              <div className="inline-flex items-center px-4 py-2 bg-white/90 backdrop-blur-md rounded-full text-amber-800 text-sm font-medium mb-8 border border-amber-200/50 shadow-lg">
                <span className="w-2 h-2 bg-amber-500 rounded-full mr-2 animate-pulse"></span>
                Premium Cinnamon Products
              </div>

              <h1 className="text-5xl md:text-7xl font-bold mb-6 text-white drop-shadow-2xl">
                <span className="bg-gradient-to-r from-white via-amber-100 to-white bg-clip-text text-transparent drop-shadow-lg">
                  Elevate Your
                </span>
                <br />
                <span className="bg-gradient-to-r from-amber-200 via-orange-200 to-red-200 bg-clip-text text-transparent drop-shadow-lg">
                  Culinary Experience
                </span>
              </h1>

              <p className="text-xl text-white/90 mb-12 max-w-3xl mx-auto leading-relaxed drop-shadow-lg font-medium">
                Discover the finest selection of premium cinnamon products, sourced directly from our sustainable plantations.
                Quality, authenticity, and exceptional flavor in every product.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <button
                  onClick={() => setCurrentView("shop")}
                  className="group px-8 py-4 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 hover:from-amber-600 hover:via-orange-600 hover:to-red-600 text-white rounded-2xl font-semibold text-lg shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
                >
                  <span className="flex items-center">
                    🛍️ Start Shopping
                    <span className="ml-2 group-hover:translate-x-1 transition-transform duration-200">→</span>
                  </span>
                </button>
                <button
                  onClick={() => navigate("/user/orders")}
                  className="px-8 py-4 bg-white/80 backdrop-blur-sm border-2 border-gray-200 hover:border-amber-300 text-gray-700 hover:text-amber-700 rounded-2xl font-semibold text-lg transition-all duration-300 shadow-lg hover:shadow-xl"
                >
                  📦 View Orders
                </button>
              </div>
            </div>
          </section>

          {/* Features Section */}
          <section className="py-20 px-4 bg-white/50 backdrop-blur-sm">
            <div className="max-w-7xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                  Why Choose Cinnex?
                </h2>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                  We're committed to delivering exceptional quality and sustainable practices
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="text-center p-8 bg-white/60 backdrop-blur-sm rounded-3xl shadow-lg border border-white/50 hover:shadow-xl transition-all duration-300">
                  <div className="w-16 h-16 bg-gradient-to-r from-emerald-500 to-green-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                    <span className="text-2xl">🌱</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">Sustainable Farming</h3>
                  <p className="text-gray-600">Environmentally responsible cultivation practices that preserve our planet</p>
                </div>

                <div className="text-center p-8 bg-white/60 backdrop-blur-sm rounded-3xl shadow-lg border border-white/50 hover:shadow-xl transition-all duration-300">
                  <div className="w-16 h-16 bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                    <span className="text-2xl">⭐</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">Premium Quality</h3>
                  <p className="text-gray-600">Rigorous quality control ensures only the finest products reach you</p>
                </div>

                <div className="text-center p-8 bg-white/60 backdrop-blur-sm rounded-3xl shadow-lg border border-white/50 hover:shadow-xl transition-all duration-300">
                  <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                    <span className="text-2xl">🚚</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">Fast Delivery</h3>
                  <p className="text-gray-600">Quick and reliable shipping to get your products when you need them</p>
                </div>
              </div>
            </div>
          </section>

          {/* CTA Section */}
          <section className="py-20 px-4">
            <div className="max-w-4xl mx-auto text-center">
              <div className="bg-gradient-to-r from-white/95 via-amber-50/95 to-orange-50/95 backdrop-blur-xl rounded-3xl p-12 text-gray-900 shadow-2xl border border-white/20">
                <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">
                  Ready to Experience Excellence?
                </h2>
                <p className="text-xl mb-8 text-gray-700 font-medium">
                  Join thousands of satisfied customers who trust Cinnex for their premium cinnamon needs
                </p>
                <button
                  onClick={() => setCurrentView("shop")}
                  className="px-8 py-4 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 hover:from-amber-600 hover:via-orange-600 hover:to-red-600 text-white rounded-2xl font-bold text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300"
                >
                  🛍️ Explore Our Collection
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Shop Page */}
      {currentView === "shop" && (
        <div className="py-8 px-4">
          <div className="max-w-7xl mx-auto">
            {/* Shop Header */}
            <div className="text-center mb-12">
              <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent mb-4">
                Premium Collection
              </h1>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Discover our carefully curated selection of high-quality cinnamon products
              </p>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="relative">
                  <div className="animate-spin rounded-full h-16 w-16 border-4 border-amber-200"></div>
                  <div className="animate-spin rounded-full h-16 w-16 border-4 border-amber-500 border-t-transparent absolute top-0"></div>
                </div>
                <p className="text-gray-600 mt-6 text-lg">Loading premium products...</p>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="bg-red-50/80 backdrop-blur-sm border border-red-200/50 rounded-3xl p-12 text-center max-w-md mx-auto shadow-lg">
                <div className="text-red-500 text-6xl mb-6">⚠️</div>
                <h3 className="text-xl font-bold text-red-800 mb-3">Unable to Load Products</h3>
                <p className="text-red-600">{error}</p>
              </div>
            )}

            {/* Empty State */}
            {!loading && !error && items.length === 0 && (
              <div className="bg-white/60 backdrop-blur-sm rounded-3xl shadow-lg border border-gray-200/50 p-16 text-center max-w-md mx-auto">
                <div className="text-7xl mb-6">📦</div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">No Products Available</h3>
                <p className="text-gray-600 text-lg">Check back soon for new arrivals</p>
              </div>
            )}

            {/* Products Grid */}
            {!loading && !error && items.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                {items.map((item) => (
                  <div
                    key={item._id}
                    className="group bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg border border-gray-200/50 hover:shadow-2xl hover:border-amber-300/50 transition-all duration-500 overflow-hidden hover:-translate-y-2"
                  >
                    {/* Product Header */}
                    <div className="p-6 pb-4">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="text-xl font-bold text-gray-900 group-hover:text-amber-600 transition-colors duration-300 mb-2">
                            {item.name}
                          </h3>
                          <div className="flex items-center">
                            <span className="text-lg mr-2">
                              {item.category === "harvest" && "🌾"}
                              {item.category === "resource" && "🛠️"}
                              {item.category === "final product" && "🏷️"}
                            </span>
                            <p className="text-sm text-gray-500 uppercase tracking-wide font-medium">
                              {item.category.replace('-', ' ')}
                            </p>
                          </div>
                        </div>
                        <div className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                          (() => {
                            const cartQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                            const availableQty = item.quantity - cartQty;
                            if (availableQty <= 0) return "bg-red-100 text-red-700 border border-red-200";
                            if (availableQty <= item.reorderLevel) return "bg-amber-100 text-amber-700 border border-amber-200";
                            return "bg-emerald-100 text-emerald-700 border border-emerald-200";
                          })()
                        }`}>
                          {(() => {
                            const cartQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                            const availableQty = item.quantity - cartQty;
                            if (availableQty <= 0) return "Out of Stock";
                            if (availableQty <= item.reorderLevel) return "Low Stock";
                            return "Available";
                          })()}
                        </div>
                      </div>

                      {/* Product Details */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-gray-50/50 rounded-xl">
                          <span className="text-sm font-medium text-gray-600">Price per {item.unit}</span>
                          <span className="font-bold text-xl text-amber-600">
                            ${item.price?.toFixed(2) || '10.00'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-gray-50/50 rounded-xl">
                          <span className="text-sm font-medium text-gray-600">Available</span>
                          <span className="font-semibold text-gray-900">
                            {(() => {
                              const cartQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                              const availableQty = item.quantity - cartQty;
                              return `${availableQty} ${item.unit}`;
                            })()}
                          </span>
                        </div>
                        {item.manufactureDate && (
                          <div className="flex items-center justify-between p-3 bg-blue-50/50 rounded-xl">
                            <span className="text-sm font-medium text-gray-600">Manufactured</span>
                            <span className="font-semibold text-blue-700">
                              {new Date(item.manufactureDate).toLocaleDateString()}
                            </span>
                          </div>
                        )}
                        {item.expireDate && (
                          <div className="flex items-center justify-between p-3 bg-red-50/50 rounded-xl">
                            <span className="text-sm font-medium text-gray-600">Expires</span>
                            <span className={`font-semibold ${new Date(item.expireDate) < new Date() ? 'text-red-600' : 'text-red-700'}`}>
                              {new Date(item.expireDate).toLocaleDateString()}
                              {new Date(item.expireDate) < new Date() && (
                                <span className="ml-2 text-xs bg-red-100 text-red-800 px-2 py-1 rounded-full font-bold">
                                  EXPIRED
                                </span>
                              )}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center justify-between p-3 bg-gray-50/50 rounded-xl">
                          <span className="text-sm font-medium text-gray-600">Item ID</span>
                          <span className="font-mono text-sm text-gray-800 bg-white px-3 py-1 rounded-lg border border-gray-200">
                            {item.itemId}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Purchase Section */}
                    <div className="px-6 pb-6">
                      {/* Quantity Controls */}
                      <div className="mb-4">
                        <div className="flex items-center justify-between mb-3">
                          <label className="text-sm font-semibold text-gray-700">
                            Quantity ({item.unit})
                          </label>
                          <span className="text-xs text-gray-500">
                            Max: {(() => {
                              const cartQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                              return item.quantity - cartQty;
                            })()}
                          </span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <button
                            onClick={() => {
                              const currentQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                              if (currentQty > 0) {
                                updateCartQuantity(item.itemId, currentQty - 1);
                              }
                            }}
                            className="w-12 h-12 bg-gray-100 hover:bg-gray-200 rounded-2xl flex items-center justify-center text-gray-600 hover:text-gray-800 transition-all duration-200 font-bold shadow-sm hover:shadow-md"
                            disabled={item.status === "Out of Stock"}
                          >
                            −
                          </button>
                          <div className="flex-1 text-center">
                            <span className="text-xl font-bold text-gray-900">
                              {cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0}
                            </span>
                          </div>
                          <button
                            onClick={() => {
                              const currentQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                              const maxAvailable = item.quantity - currentQty;
                              if (currentQty < maxAvailable) {
                                addToCart(item, 1);
                              }
                            }}
                            className={`w-12 h-12 rounded-2xl flex items-center justify-center text-gray-600 hover:text-gray-800 transition-all duration-200 font-bold shadow-sm hover:shadow-md ${
                              (() => {
                                const currentQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                                const maxAvailable = item.quantity - currentQty;
                                return currentQty >= maxAvailable ? "bg-gray-100 text-gray-400 cursor-not-allowed" : "bg-gray-100 hover:bg-gray-200";
                              })()
                            }`}
                            disabled={(() => {
                              const currentQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                              const maxAvailable = item.quantity - currentQty;
                              return currentQty >= maxAvailable;
                            })()}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {/* Add to Cart Button */}
                      <button
                        onClick={() => {
                          const currentQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                          if (currentQty === 0) {
                            addToCart(item, 1);
                          }
                        }}
                        className={`w-full py-4 px-6 rounded-2xl font-bold text-sm transition-all duration-300 shadow-lg hover:shadow-xl ${
                          (() => {
                            const cartQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                            const availableQty = item.quantity - cartQty;
                            return availableQty <= 0
                              ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                              : cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity > 0
                              ? "bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white"
                              : "bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 hover:from-amber-600 hover:via-orange-600 hover:to-red-600 text-white transform hover:-translate-y-1";
                          })()
                        }`}
                        disabled={(() => {
                          const cartQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                          const availableQty = item.quantity - cartQty;
                          return availableQty <= 0;
                        })()}
                      >
                        {(() => {
                          const cartQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                          const availableQty = item.quantity - cartQty;
                          return availableQty <= 0 ? (
                            <span className="flex items-center justify-center">
                              <span className="mr-2">🚫</span>
                              Out of Stock
                            </span>
                          ) : cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity > 0 ? (
                            <span className="flex items-center justify-center">
                              <span className="mr-2">✅</span>
                              In Cart ({cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity})
                            </span>
                          ) : (
                            <span className="flex items-center justify-center">
                              <span className="mr-2">🛒</span>
                              Add to Cart
                            </span>
                          );
                        })()}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modern Cart Modal */}
      {showCart && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-lg w-full max-h-[85vh] overflow-hidden border border-white/50">
            {/* Cart Header */}
            <div className="p-6 border-b border-gray-200/50 bg-gradient-to-r from-amber-50/50 to-orange-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-gradient-to-r from-amber-500 to-orange-500 rounded-xl flex items-center justify-center mr-3">
                    <span className="text-white text-lg">🛒</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Shopping Cart</h2>
                    <p className="text-sm text-gray-600">{cart.length} item{cart.length !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCart(false)}
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors duration-200"
                >
                  <span className="text-xl text-gray-500">✕</span>
                </button>
              </div>
            </div>

            {/* Cart Items */}
            <div className="p-6 max-h-96 overflow-y-auto">
              {cart.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">🛒</div>
                  <p className="text-gray-500 text-lg">Your cart is empty</p>
                  <p className="text-gray-400 text-sm mt-2">Add some premium products!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map((item) => {
                    const inventoryItem = items.find(inv => inv.itemId === item.itemId);
                    const maxAvailable = inventoryItem ? inventoryItem.quantity : item.maxAvailable;

                    return (
                      <div key={item.itemId} className="flex items-center justify-between p-4 bg-gray-50/50 rounded-2xl border border-gray-100/50">
                        <div className="flex-1">
                          <h3 className="font-bold text-gray-900 mb-1">{item.name}</h3>
                          <p className="text-sm text-gray-600 mb-2">${item.price} each • {item.unit}</p>
                          <p className="text-xs text-gray-500">Available: {maxAvailable} {item.unit}</p>
                        </div>
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center space-x-2 bg-white rounded-xl p-1 border border-gray-200">
                            <button
                              onClick={() => updateCartQuantity(item.itemId, item.quantity - 1)}
                              className="w-8 h-8 hover:bg-gray-100 rounded-lg flex items-center justify-center text-sm font-bold text-gray-600"
                            >
                              −
                            </button>
                            <span className="w-8 text-center font-bold text-gray-900">{item.quantity}</span>
                            <button
                              onClick={() => {
                                if (item.quantity < maxAvailable) {
                                  updateCartQuantity(item.itemId, item.quantity + 1);
                                } else {
                                  alert(`Cannot add more. Only ${maxAvailable} ${item.unit} available`);
                                }
                              }}
                              className="w-8 h-8 hover:bg-gray-100 rounded-lg flex items-center justify-center text-sm font-bold text-gray-600"
                              disabled={item.quantity >= maxAvailable}
                            >
                              +
                            </button>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.itemId)}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors duration-200"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Cart Footer */}
            {cart.length > 0 && (
              <div className="p-6 border-t border-gray-200/50 bg-gradient-to-r from-gray-50/50 to-gray-100/50">
                <div className="flex items-center justify-between mb-6">
                  <span className="text-2xl font-bold text-gray-900">Total: ${getCartTotal().toFixed(2)}</span>
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={clearCart}
                    className="flex-1 py-3 px-6 border-2 border-gray-300 text-gray-700 rounded-2xl hover:bg-gray-50 transition-all duration-200 font-semibold"
                  >
                    🗑️ Clear Cart
                  </button>
                  <button
                    onClick={placeOrder}
                    className="flex-1 py-3 px-6 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 hover:from-amber-600 hover:via-orange-600 hover:to-red-600 text-white rounded-2xl transition-all duration-300 font-bold shadow-lg hover:shadow-xl transform hover:-translate-y-1"
                  >
                    ✅ Place Order
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UserShop;
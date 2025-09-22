import React, { useEffect, useState, useCallback } from "react";
import http from "../../api/http";
import { useNavigate } from "react-router-dom";

export default function UserShop() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Navigation Bar */}
      <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo/Brand */}
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-gradient-to-r from-amber-500 to-orange-500 rounded-lg flex items-center justify-center mr-3">
                    <span className="text-white text-sm font-bold">C</span>
                  </div>
                  <span className="text-xl font-bold text-gray-900">Cinnex</span>
                </div>
              </div>
            </div>

            {/* Navigation Links */}
            <div className="hidden md:flex items-center space-x-8">
              <button
                onClick={() => navigate("/user")}
                className="text-gray-900 hover:text-amber-600 px-3 py-2 text-sm font-medium transition-colors duration-200 border-b-2 border-transparent hover:border-amber-500"
              >
                🛒 Shop
              </button>
              <button
                onClick={() => navigate("/user/orders")}
                className="text-gray-600 hover:text-amber-600 px-3 py-2 text-sm font-medium transition-colors duration-200 border-b-2 border-transparent hover:border-amber-500"
              >
                📦 Orders
              </button>
              <button
                onClick={() => navigate("/user/payments")}
                className="text-gray-600 hover:text-amber-600 px-3 py-2 text-sm font-medium transition-colors duration-200 border-b-2 border-transparent hover:border-amber-500"
              >
                💳 Payments
              </button>
              <button
                onClick={() => navigate("/user/profile")}
                className="text-gray-600 hover:text-amber-600 px-3 py-2 text-sm font-medium transition-colors duration-200 border-b-2 border-transparent hover:border-amber-500"
              >
                👤 Profile
              </button>
            </div>

            {/* User Menu */}
            <div className="flex items-center space-x-4">
              {/* Cart Icon */}
              <button
                onClick={() => setShowCart(true)}
                className="p-2 text-gray-600 hover:text-amber-600 transition-colors duration-200 relative"
              >
                <span className="text-lg">🛒</span>
                {cart.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-amber-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {cart.length}
                  </span>
                )}
              </button>

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow-md hover:shadow-lg"
              >
                Logout
              </button>
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden">
              <button className="p-2 text-gray-600 hover:text-amber-600">
                <span className="text-lg">☰</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="py-8 px-4">
        <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="relative mb-16">
          {/* Background decoration */}
          <div className="absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-amber-100 to-orange-100 rounded-full opacity-50 blur-3xl"></div>
            <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full opacity-50 blur-3xl"></div>
          </div>

          <div className="text-center relative">
            {/* Main Icon */}
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 rounded-2xl mb-8 shadow-2xl transform hover:scale-105 transition-transform duration-300">
              <span className="text-3xl filter drop-shadow-sm">🛒</span>
            </div>

            {/* Title with gradient */}
            <h1 className="text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-gray-900 via-amber-800 to-gray-900 bg-clip-text text-transparent mb-6 leading-tight">
              Premium Shop
            </h1>

            {/* Subtitle */}
            <div className="max-w-3xl mx-auto">
              <p className="text-xl text-gray-600 mb-4 leading-relaxed">
                Discover our curated collection of high-quality cinnamon plantation products
              </p>
              <div className="flex items-center justify-center space-x-8 text-sm text-gray-500">
                <div className="flex items-center">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full mr-2"></span>
                  <span>Premium Quality</span>
                </div>
                <div className="flex items-center">
                  <span className="w-2 h-2 bg-amber-500 rounded-full mr-2"></span>
                  <span>Fresh Harvest</span>
                </div>
                <div className="flex items-center">
                  <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
                  <span>Authentic Products</span>
                </div>
              </div>
            </div>

            {/* Decorative line */}
            <div className="mt-8 flex items-center justify-center">
              <div className="w-24 h-px bg-gradient-to-r from-transparent via-amber-400 to-transparent"></div>
              <div className="mx-4 w-2 h-2 bg-amber-400 rounded-full"></div>
              <div className="w-24 h-px bg-gradient-to-r from-transparent via-amber-400 to-transparent"></div>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500 mb-4"></div>
            <p className="text-gray-600">Loading premium products...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center max-w-md mx-auto">
            <div className="text-red-500 text-5xl mb-4">⚠️</div>
            <h3 className="text-lg font-semibold text-red-800 mb-2">Unable to Load Products</h3>
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && items.length === 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center max-w-md mx-auto">
            <div className="text-6xl mb-6">📦</div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Products Available</h3>
            <p className="text-gray-600">Check back soon for new arrivals</p>
          </div>
        )}

        {/* Products Grid */}
        {!loading && !error && items.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {items.map((item) => (
              <div
                key={item._id}
                className="group bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:border-amber-200 transition-all duration-300 overflow-hidden"
              >
                {/* Product Header */}
                <div className="p-6 pb-4">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-900 group-hover:text-amber-600 transition-colors duration-200">
                        {item.name}
                      </h3>
                      <div className="flex items-center mt-1">
                        <span className="text-lg mr-2">
                          {item.category === "harvest" && "🌾"}
                          {item.category === "resource" && "🛠️"}
                          {item.category === "final product" && "🏷️"}
                        </span>
                        <p className="text-sm text-gray-500 uppercase tracking-wide">
                          {item.category.replace('-', ' ')}
                        </p>
                      </div>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      (() => {
                        const cartQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                        const availableQty = item.quantity - cartQty;
                        if (availableQty <= 0) return "bg-red-100 text-red-700";
                        if (availableQty <= item.reorderLevel) return "bg-amber-100 text-amber-700";
                        return "bg-emerald-100 text-emerald-700";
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
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Price per {item.unit}</span>
                      <span className="font-bold text-lg text-amber-600">
                        ${item.price?.toFixed(2) || '10.00'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Available Quantity</span>
                      <span className="font-semibold text-gray-900">
                        {(() => {
                          const cartQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                          const availableQty = item.quantity - cartQty;
                          return `${availableQty} ${item.unit}`;
                        })()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Item ID</span>
                      <span className="font-mono text-sm text-gray-800 bg-gray-50 px-2 py-1 rounded">
                        {item.itemId}
                      </span>
                    </div>
                    {item.description && (
                      <div className="pt-2 border-t border-gray-100">
                        <p className="text-sm text-gray-600 line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                    )}
                    {item.supplier && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Supplier</span>
                        <span className="text-sm font-medium text-gray-900">
                          {item.supplier}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Purchase Section */}
                <div className="px-6 pb-6">
                  {/* Quantity Selector */}
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quantity ({item.unit})
                    </label>
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={() => {
                          const currentQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                          if (currentQty > 0) {
                            updateCartQuantity(item.itemId, currentQty - 1);
                          }
                        }}
                        className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-lg flex items-center justify-center text-gray-600 hover:text-gray-800 transition-colors"
                        disabled={item.status === "Out of Stock"}
                      >
                        -
                      </button>
                      <span className="w-12 text-center font-semibold text-gray-900">
                        {cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0}
                      </span>
                      <button
                        onClick={() => {
                          const currentQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                          if (currentQty < item.quantity) {
                            addToCart(item, 1);
                          }
                        }}
                        className={`w-10 h-10 rounded-lg flex items-center justify-center text-gray-600 hover:text-gray-800 transition-colors ${
                          (() => {
                            const currentQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                            return currentQty >= item.quantity ? "bg-gray-100 text-gray-400 cursor-not-allowed" : "bg-gray-100 hover:bg-gray-200";
                          })()
                        }`}
                        disabled={(() => {
                          const currentQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                          return currentQty >= item.quantity;
                        })()}
                      >
                        +
                      </button>
                      <span className="text-sm text-gray-500 ml-2">
                        Max: {item.quantity}
                      </span>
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
                    className={`w-full py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-200 ${
                      (() => {
                        const cartQty = cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity || 0;
                        const availableQty = item.quantity - cartQty;
                        return availableQty <= 0
                          ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                          : cart.find(cartItem => cartItem.itemId === item.itemId)?.quantity > 0
                          ? "bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-md hover:shadow-lg"
                          : "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5";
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

      {/* Cart Modal/Sidebar */}
      {showCart && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[80vh] overflow-hidden">
            {/* Cart Header */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">Shopping Cart</h2>
                <button
                  onClick={() => setShowCart(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <span className="text-xl">✕</span>
                </button>
              </div>
            </div>

            {/* Cart Items */}
            <div className="p-6 max-h-96 overflow-y-auto">
              {cart.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-4">🛒</div>
                  <p className="text-gray-500">Your cart is empty</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map((item) => {
                    const inventoryItem = items.find(inv => inv.itemId === item.itemId);
                    const maxAvailable = inventoryItem ? inventoryItem.quantity : item.maxAvailable;

                    return (
                      <div key={item.itemId} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">{item.name}</h3>
                          <p className="text-sm text-gray-600">${item.price} each</p>
                          <p className="text-xs text-gray-500">Available: {maxAvailable} {item.unit}</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => updateCartQuantity(item.itemId, item.quantity - 1)}
                            className="w-8 h-8 bg-gray-200 hover:bg-gray-300 rounded flex items-center justify-center text-sm font-semibold"
                          >
                            -
                          </button>
                          <span className="w-8 text-center font-semibold">{item.quantity}</span>
                          <button
                            onClick={() => {
                              if (item.quantity < maxAvailable) {
                                updateCartQuantity(item.itemId, item.quantity + 1);
                              } else {
                                alert(`Cannot add more. Only ${maxAvailable} ${item.unit} available`);
                              }
                            }}
                            className="w-8 h-8 bg-gray-200 hover:bg-gray-300 rounded flex items-center justify-center text-sm font-semibold"
                            disabled={item.quantity >= maxAvailable}
                          >
                            +
                          </button>
                          <button
                            onClick={() => removeFromCart(item.itemId)}
                            className="ml-2 p-1 text-red-500 hover:bg-red-50 rounded"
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
              <div className="p-6 border-t border-gray-200 bg-gray-50">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-lg font-semibold">Total: ${getCartTotal().toFixed(2)}</span>
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={clearCart}
                    className="flex-1 py-2 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Clear Cart
                  </button>
                  <button
                    onClick={placeOrder}
                    className="flex-1 py-2 px-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-lg transition-all duration-200"
                  >
                    Place Order
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
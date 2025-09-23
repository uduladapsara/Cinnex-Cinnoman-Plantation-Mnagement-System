import React, { useState, useEffect } from "react";
import { generateReport } from "../../../components/Report";
import {
  getWithRetry,
  postWithRetry,
} from "../../../api/retry";
import http from "../../../api/http";
import { FaFilePdf, FaIndustry, FaSeedling, FaEye, FaBox, FaCheckCircle, FaSignOutAlt, FaSearch, FaExclamationTriangle, FaPlus, FaTrash, FaEdit, FaTools, FaUserCheck, FaDollarSign } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

const FactoryManagerDashboard = () => {
  const [harvestBatches, setHarvestBatches] = useState([]);
  const [harvestBatchesSearch, setHarvestBatchesSearch] = useState("");
  const [isLoadingHarvestBatches, setIsLoadingHarvestBatches] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [isBatchDetailsModalOpen, setIsBatchDetailsModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [orders, setOrders] = useState([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);

  // Add Items modal state
  const [isAddItemsOpen, setIsAddItemsOpen] = useState(false);
  const [orderForItems, setOrderForItems] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [inventorySearch, setInventorySearch] = useState("");
  const [itemsToAdd, setItemsToAdd] = useState([]); // { itemId, name, unit, available, quantity, price }
  const [isSubmittingAdd, setIsSubmittingAdd] = useState(false);

  // Manage Items modal state
  const [isManageItemsOpen, setIsManageItemsOpen] = useState(false);
  const [orderForManage, setOrderForManage] = useState(null);
  const [manageDraft, setManageDraft] = useState({}); // itemId -> quantity
  const [isSubmittingManage, setIsSubmittingManage] = useState(false);

  // Assign Delivery modal
  const [isAssignDeliveryOpen, setIsAssignDeliveryOpen] = useState(false);
  const [orderForDelivery, setOrderForDelivery] = useState(null);
  const [deliveryName, setDeliveryName] = useState("");
  const [isSubmittingDelivery, setIsSubmittingDelivery] = useState(false);

  const navigate = useNavigate();
  const currentUserRole = localStorage.getItem("role");

  const handleLogout = () => {
    localStorage.removeItem("role");
    localStorage.removeItem("token");
    navigate("/");
    window.location.reload();
  };

  const fetchHarvestBatches = async () => {
    try {
      setIsLoadingHarvestBatches(true);
      const res = await getWithRetry("/batches", 3);
      setHarvestBatches(res.data);
    } catch (err) {
      console.error("❌ Failed to fetch harvest batches:", err.message);
    } finally {
      setIsLoadingHarvestBatches(false);
    }
  };

  const fetchOrders = async () => {
    try {
      setIsLoadingOrders(true);
      const res = await http.get("/orders");
      setOrders(res.data);
    } catch (err) {
      console.error("❌ Failed to fetch orders:", err.message);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  const fetchInventory = async () => {
    try {
      const res = await http.get("/inventory");
      setInventory(res.data.filter(i => i.status !== 'Out of Stock'));
    } catch (err) {
      console.error("❌ Failed to fetch inventory:", err.message);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        await http.get("/health");
        await Promise.all([fetchHarvestBatches(), fetchOrders()]);
      } catch {
        setTimeout(() => {
          fetchHarvestBatches();
          fetchOrders();
        }, 1000);
      }
    })();
  }, []);

  const handleProcessToInventory = async (batch) => {
    if (!window.confirm(`Are you sure you want to process harvest batch "${batch.harvestId}" to inventory? This will add ${batch.weightKg}kg of cinnamon to inventory.`)) return;

    try {
      await postWithRetry(`/batches/${batch._id}/process-to-inventory`);
      await fetchHarvestBatches();
      setSuccessMessage(`Harvest batch "${batch.harvestId}" processed to inventory successfully.`);
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err) {
      console.error("❌ Error processing batch to inventory:", err);
    }
  };

  const handleViewBatch = (batch) => {
    setSelectedBatch(batch);
    setIsBatchDetailsModalOpen(true);
  };

  const openAddItemsModal = async (order) => {
    setOrderForItems(order);
    setItemsToAdd([]);
    await fetchInventory();
    setIsAddItemsOpen(true);
  };

  const openManageItemsModal = (order) => {
    setOrderForManage(order);
    const draft = {};
    (order.items || []).forEach(it => { draft[it.itemId] = it.quantity; });
    setManageDraft(draft);
    setIsManageItemsOpen(true);
  };

  const addItemCandidate = (invItem) => {
    if (itemsToAdd.find(i => i.itemId === invItem.itemId)) return;
    const safeAvailable = Number.isFinite(Number(invItem.quantity)) ? Number(invItem.quantity) : 0;
    const safePrice = Number.isFinite(Number(invItem.price)) && Number(invItem.price) >= 0 ? Number(invItem.price) : 0;
    setItemsToAdd(prev => ([...prev, {
      itemId: invItem.itemId,
      name: invItem.name,
      unit: invItem.unit,
      available: safeAvailable,
      quantity: 1,
      price: safePrice,
    }]));
  };

  const updateItemField = (itemId, field, value) => {
    // keep numbers controlled; coerce invalid to 0 but allow positive ints for qty
    setItemsToAdd(prev => prev.map(i =>
      i.itemId === itemId
        ? {
            ...i,
            [field]: field === 'quantity'
              ? (Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : 0)
              : (Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : 0)
          }
        : i
    ));
  };

  const removeItemCandidate = (itemId) => {
    setItemsToAdd(prev => prev.filter(i => i.itemId !== itemId));
  };

  const submitAddItems = async () => {
    if (!orderForItems || itemsToAdd.length === 0) {
      setIsAddItemsOpen(false);
      return;
    }

    for (const i of itemsToAdd) {
      const qty = Number(i.quantity);
      const price = Number(i.price);
      if (!Number.isFinite(qty) || qty <= 0) {
        alert(`Quantity for ${i.name} must be greater than 0`);
        return;
      }
      if (qty > Number(i.available)) {
        alert(`Not enough stock for ${i.name}. Available: ${i.available} ${i.unit}`);
        return;
      }
      if (!Number.isFinite(price) || price < 0) {
        alert(`Price for ${i.name} must be a non-negative number`);
        return;
      }
    }

    try {
      setIsSubmittingAdd(true);
      await http.post(`/orders/${orderForItems._id}/items`, {
        items: itemsToAdd.map(i => ({ itemId: i.itemId, quantity: Number(i.quantity), price: Number(i.price) }))
      });
      setIsAddItemsOpen(false);
      setOrderForItems(null);
      setItemsToAdd([]);
      await fetchOrders();
      setSuccessMessage('Items added to order successfully.');
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err) {
      const serverMsg = err?.response?.data?.error || err?.response?.data?.msg || err.message;
      alert(`Failed to add items to order: ${serverMsg}`);
    } finally {
      setIsSubmittingAdd(false);
    }
  };

  const submitManageItemUpdate = async (itemId, currentQuantity) => {
    try {
      setIsSubmittingManage(true);
      const newQty = Number(manageDraft[itemId]);
      if (!Number.isFinite(newQty) || newQty < 0) {
        alert('Quantity must be a non-negative number');
        return;
      }
      if (newQty === currentQuantity) return;
      await http.put(`/orders/${orderForManage._id}/items/${itemId}`, { quantity: newQty });
      await fetchOrders();
      setOrderForManage(prev => ({ ...prev, items: (orders.find(o => o._id === prev._id)?.items) || prev.items }));
      setSuccessMessage('Order item updated successfully.');
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err) {
      const serverMsg = err?.response?.data?.error || err?.response?.data?.msg || err.message;
      alert(`Failed to update item: ${serverMsg}`);
    } finally {
      setIsSubmittingManage(false);
    }
  };

  const submitManageItemDelete = async (itemId) => {
    if (!window.confirm('Remove this item from the order?')) return;
    try {
      setIsSubmittingManage(true);
      await http.delete(`/orders/${orderForManage._id}/items/${itemId}`);
      await fetchOrders();
      setOrderForManage(prev => ({ ...prev, items: (orders.find(o => o._id === prev._id)?.items) || prev.items }));
      setSuccessMessage('Order item removed successfully.');
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err) {
      const serverMsg = err?.response?.data?.error || err?.response?.data?.msg || err.message;
      alert(`Failed to remove item: ${serverMsg}`);
    } finally {
      setIsSubmittingManage(false);
    }
  };

  const openAssignDeliveryModal = (order) => {
    setOrderForDelivery(order);
    setDeliveryName(order.deliveryAssignee || "");
    setIsAssignDeliveryOpen(true);
  };

  const submitAssignDelivery = async () => {
    if (!orderForDelivery) return;
    if (!deliveryName.trim()) {
      alert('Please enter a delivery name');
      return;
    }

    // Validate delivery name - only letters and spaces allowed
    const nameRegex = /^[a-zA-Z\s]+$/;
    if (!nameRegex.test(deliveryName.trim())) {
      alert('Delivery person name can only contain letters and spaces. No numbers or symbols allowed.');
      return;
    }

    try {
      setIsSubmittingDelivery(true);
      await http.put(`/orders/${orderForDelivery._id}/delivery`, { deliveryAssignee: deliveryName.trim() });
      await fetchOrders();
      setIsAssignDeliveryOpen(false);
      setOrderForDelivery(null);
      setDeliveryName("");
      setSuccessMessage('Delivery assigned successfully.');
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err) {
      const serverMsg = err?.response?.data?.error || err?.response?.data?.msg || err.message;
      alert(`Failed to assign delivery: ${serverMsg}`);
    } finally {
      setIsSubmittingDelivery(false);
    }
  };

  const submitUnassignDelivery = async () => {
    if (!orderForDelivery) return;
    try {
      setIsSubmittingDelivery(true);
      await http.delete(`/orders/${orderForDelivery._id}/delivery`);
      await fetchOrders();
      setIsAssignDeliveryOpen(false);
      setOrderForDelivery(null);
      setDeliveryName("");
      setSuccessMessage('Delivery unassigned.');
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err) {
      const serverMsg = err?.response?.data?.error || err?.response?.data?.msg || err.message;
      alert(`Failed to unassign delivery: ${serverMsg}`);
    } finally {
      setIsSubmittingDelivery(false);
    }
  };

  const filteredHarvestBatches = harvestBatches.filter(
    (batch) =>
      String(batch.harvestId || '').toLowerCase().includes(harvestBatchesSearch.toLowerCase()) ||
      String(batch.farmerId || '').toLowerCase().includes(harvestBatchesSearch.toLowerCase()) ||
      String(batch.plotid || '').toLowerCase().includes(harvestBatchesSearch.toLowerCase()) ||
      new Date(batch.harvestDate).toLocaleDateString().toLowerCase().includes(harvestBatchesSearch.toLowerCase()) ||
      String(batch.weightKg || '').toLowerCase().includes(harvestBatchesSearch.toLowerCase())
  );

  const handleReport = () => {
    generateReport(
      "Factory Manager Dashboard Report",
      ["Harvest ID", "Farmer ID", "Plot ID", "Harvest Date", "Weight (kg)", "Status"],
      harvestBatches.map((batch) => [
        batch.harvestId,
        batch.farmerId,
        batch.plotid,
        new Date(batch.harvestDate).toLocaleDateString(),
        batch.weightKg,
        batch.status,
      ]),
      "FactoryManagerDashboardReport.pdf"
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-orange-100 p-0">
      <div className="w-full">
        {/* Modern Header */}
        <div className="bg-white shadow-lg border-b border-gray-200 p-4 sm:p-6 mb-4 sm:mb-6 mx-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg">
                <FaIndustry className="text-white text-xl" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Factory Manager Dashboard</h1>
                <p className="text-sm text-gray-600">Manage Operations & Processing</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium shadow-md transition-colors duration-200"
            >
              <FaSignOutAlt className="text-sm" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-green-50 border border-green-200 rounded-xl mx-0">
            <div className="flex items-center gap-3">
              <FaCheckCircle className="text-green-600 text-lg sm:text-xl flex-shrink-0" />
              <p className="text-green-800 font-medium text-sm sm:text-base">{successMessage}</p>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4 sm:p-6 mb-4 sm:mb-6 mx-0">
          <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-full sm:max-w-md">
              <FaSearch className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-blue-400" />
              <input
                type="text"
                placeholder="Search harvest batches..."
                value={harvestBatchesSearch}
                onChange={(e) => setHarvestBatchesSearch(e.target.value)}
                className="w-full pl-10 sm:pl-12 pr-4 py-3 border-2 border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm hover:border-blue-300 transition-all duration-200 text-sm sm:text-base"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleReport}
                className="flex items-center justify-center gap-2 px-4 sm:px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl font-medium shadow-lg hover:shadow-xl hover:from-blue-600 hover:to-purple-600 transform hover:scale-105 transition-all duration-200 text-sm sm:text-base"
              >
                <FaFilePdf className="flex-shrink-0" />
                <span>Report</span>
              </button>
            </div>
          </div>
        </div>

        {/* Harvest Batches Section */}
        <div className="mt-0">
          <div className="mb-4 sm:mb-6">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-orange-400 to-red-400 rounded-full blur-lg opacity-30"></div>
                <div className="relative p-2 sm:p-3 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl shadow-lg">
                  <FaSeedling className="text-xl sm:text-2xl text-white" />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent truncate">
                  Harvest Batches
                </h2>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-6 sm:w-8 h-0.5 bg-gradient-to-r from-orange-500 to-red-500 rounded-full"></div>
                  <p className="text-xs sm:text-sm text-gray-600 font-medium truncate">Manage harvest batches and process them to inventory</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-orange-100 overflow-hidden mx-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-orange-50 to-red-50">
                  <tr>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Harvest ID</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Farmer ID</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Plot ID</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Harvest Date</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Weight (kg)</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredHarvestBatches.map((batch) => (
                    <tr key={batch._id} className="hover:bg-gray-50">
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{batch.harvestId}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{batch.farmerId}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{batch.plotid}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(batch.harvestDate).toLocaleDateString()}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{batch.weightKg}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          batch.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          batch.status === 'processed' ? 'bg-green-100 text-green-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {batch.status}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex gap-2">
                          {batch.status === 'pending' && (
                            <button
                              onClick={() => handleProcessToInventory(batch)}
                              className="text-orange-600 hover:text-orange-900 hover:bg-orange-50 px-3 py-1 rounded-md transition-colors duration-200 flex items-center gap-1"
                              title="Process to inventory"
                            >
                              <FaBox className="text-xs" />
                              <span className="hidden sm:inline">Process</span>
                            </button>
                          )}
                          <button
                            onClick={() => handleViewBatch(batch)}
                            className="text-blue-600 hover:text-blue-900 hover:bg-blue-50 px-3 py-1 rounded-md transition-colors duration-200 flex items-center gap-1"
                            title="View batch details"
                          >
                            <FaEye className="text-xs" />
                            <span className="hidden sm:inline">View</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredHarvestBatches.length === 0 && (
              <div className="text-center py-8 sm:py-12">
                <div className="text-orange-400 mb-4">
                  <FaSeedling className="mx-auto text-3xl sm:text-4xl" />
                </div>
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No harvest batches found</h3>
                <p className="text-gray-500 text-sm sm:text-base">Harvest batches will appear here once created</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Orders Section (Actions) */}
        <div className="mt-8 sm:mt-12">
          <div className="mb-4 sm:mb-6">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-green-400 to-emerald-400 rounded-full blur-lg opacity-30"></div>
                <div className="relative p-2 sm:p-3 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl shadow-lg">
                  <FaBox className="text-xl sm:text-2xl text-white" />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent truncate">
                  Recent User Orders
                </h2>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-6 sm:w-8 h-0.5 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full"></div>
                  <p className="text-xs sm:text-sm text-gray-600 font-medium truncate">Track user purchases requiring processing</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-green-100 overflow-hidden mx-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-green-50 to-emerald-50">
                  <tr>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order ID</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Items</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Delivery</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {orders.map((order) => (
                    <tr key={order._id} className="hover:bg-gray-50">
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.orderId}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{order.user?.username || 'User'}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {(() => {
                          const userItems = order.items?.filter(item => item.addedBy !== 'factory').length || 0;
                          const addedItems = order.items?.filter(item => item.addedBy === 'factory').length || 0;
                          return `${userItems} user + ${addedItems} added`;
                        })()} items
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">${order.totalAmount?.toFixed(2)}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          order.status === 'approved' ? 'bg-green-100 text-green-800' :
                          order.status === 'payment_required' ? 'bg-blue-100 text-blue-800' :
                          order.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                        {order.deliveryAssignee ? (
                          <span>{order.deliveryAssignee}</span>
                        ) : (
                          <span className="text-gray-400">Not assigned</span>
                        )}
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex flex-wrap gap-2">
                          <button onClick={() => openAssignDeliveryModal(order)} className="text-indigo-600 hover:text-indigo-900 hover:bg-indigo-50 px-3 py-1 rounded-md transition-colors duration-200 flex items-center gap-1" title="Assign delivery">
                            <FaUserCheck className="text-xs" />
                            <span className="hidden sm:inline">Assign Delivery</span>
                          </button>
                          <button onClick={() => openAddItemsModal(order)} className="text-emerald-600 hover:text-emerald-900 hover:bg-emerald-50 px-3 py-1 rounded-md transition-colors duration-200 flex items-center gap-1" title="Add items to order">
                            <FaPlus className="text-xs" />
                            <span className="hidden sm:inline">Add Items</span>
                          </button>
                          <button onClick={() => openManageItemsModal(order)} className="text-blue-600 hover:text-blue-900 hover:bg-blue-50 px-3 py-1 rounded-md transition-colors duration-200 flex items-center gap-1" title="Manage items">
                            <FaTools className="text-xs" />
                            <span className="hidden sm:inline">Manage Items</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {orders.length === 0 && (
              <div className="text-center py-8 sm:py-12">
                <div className="text-green-400 mb-4">
                  <FaBox className="mx-auto text-3xl sm:text-4xl" />
                </div>
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No orders found</h3>
                <p className="text-gray-500 text-sm sm:text-base">User orders will appear here once placed</p>
              </div>
            )}
          </div>
        </div>

        {/* Add Items Modal */}
        {isAddItemsOpen && orderForItems && (
          <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
            <div className="bg-white rounded-2xl max-w-3xl w-full p-4 sm:p-6 shadow-2xl border border-emerald-100 transform transition-all duration-300 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-900">Add Items to Order {orderForItems.orderId}</h2>
                <button
                  onClick={() => { setIsAddItemsOpen(false); setOrderForItems(null); setItemsToAdd([]); }}
                  className="p-2 rounded-lg hover:bg-gray-100"
                >
                  ✕
                </button>
              </div>

              {/* inventory search and list */}
              <div className="mb-4">
                <div className="relative">
                  <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-400" />
                  <input type="text" placeholder="Search inventory..." value={inventorySearch} onChange={(e) => setInventorySearch(e.target.value)} className="w-full pl-10 pr-4 py-3 border-2 border-emerald-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent shadow-sm" />
                </div>
                <div className="mt-3 max-h-48 overflow-y-auto border rounded-xl">
                  {inventory.filter(i => i.name.toLowerCase().includes(inventorySearch.toLowerCase()) || i.itemId.toLowerCase().includes(inventorySearch.toLowerCase())).map(i => (
                    <div key={i._id} className="flex items-center justify-between px-4 py-2 border-b last:border-b-0">
                      <div>
                        <div className="font-medium text-gray-900">{i.name} <span className="text-xs text-gray-400">({i.itemId})</span></div>
                        <div className="text-sm text-gray-600">{i.quantity} {i.unit} available • ${Number(i.price) || 0} each</div>
                      </div>
                      <button onClick={() => addItemCandidate(i)} className="text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 px-3 py-1 rounded-md flex items-center gap-1">
                        <FaPlus className="text-xs" /> Add
                      </button>
                    </div>
                  ))}
                  {inventory.length === 0 && (<div className="p-4 text-center text-gray-500">No inventory items available</div>)}
                </div>
              </div>

              {/* items to add with quantity and price */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Items to Add</h3>
                {itemsToAdd.length === 0 ? (
                  <div className="p-4 text-gray-500 bg-gray-50 rounded-xl">No items selected yet</div>
                ) : (
                  <div className="space-y-3">
                    {itemsToAdd.map(i => (
                      <div key={i.itemId} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                        <div>
                          <div className="font-medium text-gray-900">{i.name} <span className="text-xs text-gray-400">({i.itemId})</span></div>
                          <div className="text-sm text-gray-600">Available: {i.available} {i.unit}</div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600">Qty</label>
                            <input type="number" min={1} max={i.available} value={Number.isFinite(Number(i.quantity)) ? i.quantity : 0} onChange={(e) => updateItemField(i.itemId, 'quantity', e.target.value)} className="w-24 px-3 py-2 border rounded-lg" />
                          </div>
                          <div className="flex items-center gap-2">
                            <FaDollarSign className="text-emerald-500" />
                            <input type="number" min={0} step="0.01" value={Number.isFinite(Number(i.price)) ? i.price : 0} onChange={(e) => updateItemField(i.itemId, 'price', e.target.value)} className="w-28 px-3 py-2 border rounded-lg" />
                          </div>
                          <button onClick={() => removeItemCandidate(i.itemId)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                            <FaTrash />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 mt-6">
                <button
                  onClick={() => { setIsAddItemsOpen(false); setOrderForItems(null); setItemsToAdd([]); }}
                  className="flex-1 px-4 sm:px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 hover:border-gray-400 transition-all duration-200"
                >
                  Cancel
                </button>
                <button
                  disabled={isSubmittingAdd || itemsToAdd.length === 0}
                  onClick={submitAddItems}
                  className={`flex-1 px-4 sm:px-6 py-3 text-white rounded-xl font-medium shadow-lg transition-all duration-200 ${itemsToAdd.length === 0 ? 'bg-gray-300 cursor-not-allowed' : 'bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700'}`}
                >
                  {isSubmittingAdd ? 'Adding...' : 'Add Items to Order'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Manage Items Modal */}
        {isManageItemsOpen && orderForManage && (
          <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
            <div className="bg-white rounded-2xl max-w-3xl w-full p-4 sm:p-6 shadow-2xl border border-blue-100 transform transition-all duration-300 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-900">Manage Items - {orderForManage.orderId}</h2>
                <button onClick={() => { setIsManageItemsOpen(false); setOrderForManage(null); setManageDraft({}); }} className="p-2 rounded-lg hover:bg-gray-100">✕</button>
              </div>

              {(orderForManage.items || []).length === 0 ? (
                <div className="p-4 text-gray-500 bg-gray-50 rounded-xl">No items in this order</div>
              ) : (
                <div className="space-y-3">
                  {orderForManage.items.map((it, index) => (
                    <div key={`${it.itemId}-${index}`} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <div>
                        <div className="font-medium text-gray-900">{it.name} <span className="text-xs text-gray-400">({it.itemId})</span></div>
                        <div className="text-sm text-gray-600">{it.category} • ${it.price} each • {it.unit}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          value={manageDraft[it.itemId] ?? it.quantity}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setManageDraft(prev => ({ ...prev, [it.itemId]: val < 0 ? 0 : val }));
                          }}
                          className="w-24 px-3 py-2 border rounded-lg"
                        />
                        <button
                          disabled={isSubmittingManage}
                          onClick={() => submitManageItemUpdate(it.itemId, it.quantity)}
                          className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-60"
                        >
                          <FaEdit />
                        </button>
                        <button
                          disabled={isSubmittingManage}
                          onClick={() => submitManageItemDelete(it.itemId)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg disabled:opacity-60"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end mt-6">
                <button onClick={() => { setIsManageItemsOpen(false); setOrderForManage(null); setManageDraft({}); }} className="px-4 sm:px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 hover:border-gray-400 transition-all duration-200">Close</button>
              </div>
            </div>
          </div>
        )}

        {/* Assign Delivery Modal */}
        {isAssignDeliveryOpen && orderForDelivery && (
          <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
            <div className="bg-white rounded-2xl max-w-md w-full p-4 sm:p-6 shadow-2xl border border-indigo-100">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-900">Assign Delivery - {orderForDelivery.orderId}</h2>
                <button onClick={() => { setIsAssignDeliveryOpen(false); setOrderForDelivery(null); setDeliveryName(""); }} className="p-2 rounded-lg hover:bg-gray-100">✕</button>
              </div>
              <div className="mb-3 text-sm text-gray-600">
                Current assignee: {orderForDelivery.deliveryAssignee ? <span className="font-medium text-gray-900">{orderForDelivery.deliveryAssignee}</span> : <span className="text-gray-400">Not assigned</span>}
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Delivery person name</label>
                <input
                  value={deliveryName}
                  onChange={(e) => setDeliveryName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Enter delivery person name"
                  maxLength={50}
                />
                <p className="text-xs text-gray-500 mt-1">Only letters and spaces allowed</p>
              </div>
              <div className="flex gap-3 mt-4">
                <button onClick={() => { setIsAssignDeliveryOpen(false); setOrderForDelivery(null); setDeliveryName(""); }} className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-lg">Cancel</button>
                <button disabled={isSubmittingDelivery} onClick={submitAssignDelivery} className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg disabled:opacity-60">Save</button>
                {orderForDelivery.deliveryAssignee && (
                  <button disabled={isSubmittingDelivery} onClick={submitUnassignDelivery} className="px-4 py-2 border-2 border-red-300 text-red-600 rounded-lg disabled:opacity-60">Unassign</button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Batch Details Modal */}
        {isBatchDetailsModalOpen && selectedBatch && (
          <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
            <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-8 shadow-2xl border border-orange-100 transform transition-all duration-300 scale-100 animate-in fade-in-0 zoom-in-95 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center gap-3 mb-4 sm:mb-6">
                <div className="p-2 sm:p-3 bg-orange-100 rounded-full flex-shrink-0">
                  <FaSeedling className="text-orange-600 text-lg sm:text-xl" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg sm:text-2xl font-bold text-gray-900 truncate">
                    Harvest Batch Details
                  </h2>
                  <p className="text-gray-600 text-sm">View detailed information for harvest batch {selectedBatch.harvestId}</p>
                </div>
              </div>

              <div className="space-y-4 sm:space-y-6">
                {/* Batch Information */}
                <div className="p-3 sm:p-4 bg-gradient-to-r from-orange-50 to-red-50 rounded-xl border border-orange-200">
                  <div className="flex items-center gap-2 mb-3">
                    <FaSeedling className="text-orange-600 text-sm flex-shrink-0" />
                    <p className="text-sm font-medium text-orange-800">Batch Information</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">Harvest ID:</span>
                      <span className="ml-2 text-gray-900">{selectedBatch.harvestId}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Farmer ID:</span>
                      <span className="ml-2 text-gray-900">{selectedBatch.farmerId}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Plot ID:</span>
                      <span className="ml-2 text-gray-900">{selectedBatch.plotid}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Harvest Date:</span>
                      <span className="ml-2 text-gray-900">{new Date(selectedBatch.harvestDate).toLocaleDateString()}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Weight:</span>
                      <span className="ml-2 text-gray-900">{selectedBatch.weightKg} kg</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Status:</span>
                      <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${
                        selectedBatch.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        selectedBatch.status === 'processed' ? 'bg-green-100 text-green-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {selectedBatch.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Processing Information */}
                {selectedBatch.status === 'processed' && (
                  <div className="p-3 sm:p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-xl border border-green-200">
                    <div className="flex items-center gap-2 mb-3">
                      <FaBox className="text-green-600 text-sm flex-shrink-0" />
                      <p className="text-sm font-medium text-green-800">Processing Information</p>
                    </div>
                    <div className="text-sm text-gray-700">
                      <p>This batch has been processed and added to inventory as cinnamon.</p>
                      <p className="mt-2"><span className="font-medium">Added to Inventory:</span> {selectedBatch.weightKg} kg of cinnamon</p>
                    </div>
                  </div>
                )}

                {/* Pending Actions */}
                {selectedBatch.status === 'pending' && (
                  <div className="p-3 sm:p-4 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-xl border border-yellow-200">
                    <div className="flex items-center gap-2 mb-3">
                      <FaExclamationTriangle className="text-yellow-600 text-sm flex-shrink-0" />
                      <p className="text-sm font-medium text-yellow-800">Pending Action Required</p>
                    </div>
                    <div className="text-sm text-gray-700">
                      <p>This batch is ready for processing. Click the "Process" button to add it to inventory.</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 mt-6 sm:mt-8">
                <button
                  onClick={() => {
                    setIsBatchDetailsModalOpen(false);
                    setSelectedBatch(null);
                  }}
                  className="flex-1 px-4 sm:px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 transform hover:scale-105 text-sm sm:text-base"
                >
                  Close
                </button>
                {selectedBatch.status === 'pending' && (
                  <button
                    onClick={() => {
                      setIsBatchDetailsModalOpen(false);
                      handleProcessToInventory(selectedBatch);
                    }}
                    className="flex-1 px-4 sm:px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl font-medium shadow-lg hover:shadow-xl hover:from-orange-600 hover:to-red-600 transform hover:scale-105 transition-all duration-200 flex items-center justify-center gap-2 text-sm sm:text-base"
                  >
                    <FaBox className="text-sm" />
                    Process to Inventory
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FactoryManagerDashboard;
import React, { useState, useEffect } from "react";
import { generateReport } from "../../../components/Report";
import {
  getWithRetry,
  postWithRetry,
  putWithRetry,
  deleteWithRetry,
} from "../../../api/retry";
import http from "../../../api/http";
import { FaFilePdf, FaPlus, FaEdit, FaTrash, FaSearch, FaBox, FaCheckCircle, FaTimes, FaExclamationTriangle, FaSignOutAlt, FaComments, FaUserMd, FaReply, FaSave, FaSeedling, FaEye } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

const InventoryDashboard = () => {
  const [inventory, setInventory] = useState([]);
  const [consultations, setConsultations] = useState([]);
  const [search, setSearch] = useState("");
  const [isModalOpen, setModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    quantity: "",
    unit: "kg",
    category: "resource",
    description: "",
    supplier: "",
    reorderLevel: "",
    manufactureDate: "",
    expireDate: "",
  });
  const [errors, setErrors] = useState({});
  const [selectedConsultation, setSelectedConsultation] = useState(null);
  const [isConsultationModalOpen, setConsultationModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [consultationInventory, setConsultationInventory] = useState({
    name: "",
    quantity: "",
    unit: "kg",
    category: "resource",
    description: "",
    supplier: "",
    reorderLevel: "",
  });
  const [consultationInventoryItems, setConsultationInventoryItems] = useState([]);
  const [consultationInventoryErrors, setConsultationInventoryErrors] = useState({});
  const [isAddingConsultationInventory, setIsAddingConsultationInventory] = useState(false);

  const navigate = useNavigate();

  const currentUserRole = localStorage.getItem("role");

  // New state for consultations (issues and responses)
  const [issues, setIssues] = useState([]);
  const [responses, setResponses] = useState([]);
  const [allocatedInventory, setAllocatedInventory] = useState({}); // Track allocated inventory per response
  const [isCreateConsultationModalOpen, setCreateConsultationModalOpen] = useState(false);
  const [consultationFormData, setConsultationFormData] = useState({
    plantIssueid: "",
    plotid: "",
    issueType: "Pest",
    description: "",
  });
  const [consultationErrors, setConsultationErrors] = useState({});
  const [isSubmitResponseModalOpen, setSubmitResponseModalOpen] = useState(false);
  const [selectedIssueForResponse, setSelectedIssueForResponse] = useState(null);
  const [responseFormData, setResponseFormData] = useState({
    responseText: "",
  });
  const [responseErrors, setResponseErrors] = useState({});
  const [isSubmittingConsultation, setIsSubmittingConsultation] = useState(false);
  const [isSubmittingResponse, setIsSubmittingResponse] = useState(false);

  // New state for allocate to response functionality
  const [isAllocateToResponseModalOpen, setIsAllocateToResponseModalOpen] = useState(false);
  const [selectedInventoryItem, setSelectedInventoryItem] = useState(null);
  const [selectedResponseForAllocation, setSelectedResponseForAllocation] = useState(null);
  const [allocationQuantity, setAllocationQuantity] = useState("");
  const [allocationErrors, setAllocationErrors] = useState({});
  const [isSubmittingAllocation, setIsSubmittingAllocation] = useState(false);

  // New state for editing allocated items
  const [isEditAllocationModalOpen, setIsEditAllocationModalOpen] = useState(false);
  const [editingAllocation, setEditingAllocation] = useState(null);
  const [editAllocationQuantity, setEditAllocationQuantity] = useState("");
  const [editAllocationErrors, setEditAllocationErrors] = useState({});
  const [isSubmittingEditAllocation, setIsSubmittingEditAllocation] = useState(false);

  // Harvest batches state
  const [harvestBatches, setHarvestBatches] = useState([]);
  const [harvestBatchesSearch, setHarvestBatchesSearch] = useState("");
  const [isLoadingHarvestBatches, setIsLoadingHarvestBatches] = useState(false);

  // Batch details modal state
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [isBatchDetailsModalOpen, setIsBatchDetailsModalOpen] = useState(false);

  const fetchInventory = async () => {
    try {
      const res = await getWithRetry("/inventory", 3);
      setInventory(res.data);
    } catch (err) {
      console.error("❌ Failed to fetch inventory:", err.message);
    }
  };

  const fetchConsultations = async () => {
    try {
      const res = await getWithRetry("/consultations", 3);
      console.log("Consultations data:", res.data);
      setConsultations(res.data);
    } catch (err) {
      console.error("❌ Failed to fetch consultations:", err.message);
    }
  };

  const fetchIssues = async () => {
    try {
      const res = await getWithRetry("/issues", 3);
      setIssues(res.data);
    } catch (err) {
      console.error("❌ Failed to fetch issues:", err.message);
    }
  };

  const fetchResponses = async () => {
    try {
      const res = await getWithRetry("/responses", 3);
      setResponses(res.data);
    } catch (err) {
      console.error("❌ Failed to fetch responses:", err.message);
    }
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

  useEffect(() => {
    (async () => {
      try {
        await http.get("/health");
        await fetchInventory();
        await fetchConsultations();
        await fetchIssues();
        await fetchResponses();
        await fetchHarvestBatches();
      } catch {
        setTimeout(() => {
          fetchInventory();
          fetchConsultations();
          fetchIssues();
          fetchResponses();
          fetchHarvestBatches();
        }, 1000);
      }
    })();
  }, []);

  // Auto-refresh consultations every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchConsultations();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleAddItem = () => {
    setSelectedItem(null);
    setFormData({
      name: "",
      quantity: "",
      unit: "kg",
      category: "resource",
      description: "",
      supplier: "",
      reorderLevel: "",
      manufactureDate: "",
      expireDate: "",
    });
    setModalOpen(true);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/");
  };

  const handleEditItem = (item) => {
    setSelectedItem(item);
    setFormData({
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
      category: item.category,
      description: item.description || "",
      supplier: item.supplier || "",
      reorderLevel: item.reorderLevel || "",
      manufactureDate: item.manufactureDate ? new Date(item.manufactureDate).toISOString().split('T')[0] : "",
      expireDate: item.expireDate ? new Date(item.expireDate).toISOString().split('T')[0] : "",
    });
    setModalOpen(true);
  };

  const handleSaveItem = async () => {
    const newErrors = {};

    // Item Name Validation
    if (!formData.name.trim()) {
      newErrors.name = "⚠️ Item name is required";
    } else if (formData.name.trim().length < 2) {
      newErrors.name = "⚠️ Item name must be at least 2 characters long";
    } else if (formData.name.trim().length > 100) {
      newErrors.name = "⚠️ Item name cannot exceed 100 characters";
    } else if (!/^[a-zA-Z0-9\s\-&()]+$/.test(formData.name.trim())) {
      newErrors.name = "⚠️ Item name can only contain letters, numbers, spaces, hyphens, ampersands, and parentheses";
    }

    // Quantity Validation
    if (!formData.quantity || formData.quantity === "") {
      newErrors.quantity = "⚠️ Quantity is required";
    } else if (isNaN(formData.quantity) || formData.quantity <= 0) {
      newErrors.quantity = "⚠️ Quantity must be a positive number";
    } else if (formData.quantity > 999999) {
      newErrors.quantity = "⚠️ Quantity cannot exceed 999,999";
    }

    // Unit Validation
    if (!formData.unit) {
      newErrors.unit = "⚠️ Unit is required";
    } else if (!["kg", "liters", "pieces", "boxes", "bags"].includes(formData.unit)) {
      newErrors.unit = "⚠️ Please select a valid unit";
    }

    // Category Validation
    if (!formData.category) {
      newErrors.category = "⚠️ Category is required";
    } else if (!["harvest", "resource", "final product"].includes(formData.category)) {
      newErrors.category = "⚠️ Please select a valid category";
    }

    // Supplier Validation
    if (formData.supplier && formData.supplier.trim().length > 0) {
      if (formData.supplier.trim().length < 2) {
        newErrors.supplier = "⚠️ Supplier name must be at least 2 characters long";
      } else if (formData.supplier.trim().length > 100) {
        newErrors.supplier = "⚠️ Supplier name cannot exceed 100 characters";
      } else if (!/^[a-zA-Z0-9\s\-&().,]+$/.test(formData.supplier.trim())) {
        newErrors.supplier = "⚠️ Supplier name contains invalid characters";
      }
    }

    // Reorder Level Validation
    if (!formData.reorderLevel || formData.reorderLevel === "") {
      newErrors.reorderLevel = "⚠️ Reorder level is required";
    } else if (isNaN(formData.reorderLevel) || formData.reorderLevel < 0) {
      newErrors.reorderLevel = "⚠️ Reorder level cannot be negative";
    } else if (formData.reorderLevel > 999999) {
      newErrors.reorderLevel = "⚠️ Reorder level cannot exceed 999,999";
    } else if (formData.quantity && parseFloat(formData.reorderLevel) >= parseFloat(formData.quantity)) {
      newErrors.reorderLevel = "⚠️ Reorder level should be less than current quantity";
    }

    // Date Validation
    if (formData.manufactureDate && !/^\d{4}-\d{2}-\d{2}$/.test(formData.manufactureDate)) {
      newErrors.manufactureDate = "⚠️ Please enter a valid manufacture date";
    }

    if (formData.expireDate && !/^\d{4}-\d{2}-\d{2}$/.test(formData.expireDate)) {
      newErrors.expireDate = "⚠️ Please enter a valid expire date";
    }

    if (formData.manufactureDate && formData.expireDate) {
      const manufactureDate = new Date(formData.manufactureDate);
      const expireDate = new Date(formData.expireDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (manufactureDate > today) {
        newErrors.manufactureDate = "⚠️ Manufacture date cannot be in the future";
      }

      if (expireDate <= manufactureDate) {
        newErrors.expireDate = "⚠️ Expire date must be after manufacture date";
      }

      // Check if expire date is not too far in the future (max 10 years)
      const maxExpireDate = new Date();
      maxExpireDate.setFullYear(maxExpireDate.getFullYear() + 10);
      if (expireDate > maxExpireDate) {
        newErrors.expireDate = "⚠️ Expire date cannot be more than 10 years from now";
      }
    }

    // Description Validation
    if (formData.description && formData.description.trim().length > 0) {
      if (formData.description.trim().length > 500) {
        newErrors.description = "⚠️ Description cannot exceed 500 characters";
      }
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      if (selectedItem) {
        await putWithRetry(`/inventory/${selectedItem._id}`, formData);
      } else {
        await postWithRetry("/inventory", formData);
      }
      await fetchInventory();
      setModalOpen(false);
      setFormData({
        name: "",
        quantity: "",
        unit: "kg",
        category: "resource",
        description: "",
        supplier: "",
        reorderLevel: "",
        manufactureDate: "",
        expireDate: "",
      });
      setErrors({});
      setSuccessMessage(selectedItem ? 'Inventory item updated successfully!' : 'Inventory item added successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      console.error("❌ Error saving inventory item:", err.response?.data || err.message);
      setErrors({ submit: err.response?.data?.error || "Failed to save inventory item" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveConsultationInventory = async () => {
    const newErrors = {};

    // Item Name Validation
    if (!consultationInventory.name.trim()) {
      newErrors.name = "⚠️ Item name is required";
    } else if (consultationInventory.name.trim().length < 2) {
      newErrors.name = "⚠️ Item name must be at least 2 characters long";
    } else if (consultationInventory.name.trim().length > 100) {
      newErrors.name = "⚠️ Item name cannot exceed 100 characters";
    } else if (!/^[a-zA-Z0-9\s\-&()]+$/.test(consultationInventory.name.trim())) {
      newErrors.name = "⚠️ Item name can only contain letters, numbers, spaces, hyphens, ampersands, and parentheses";
    }

    // Quantity Validation
    if (!consultationInventory.quantity || consultationInventory.quantity === "") {
      newErrors.quantity = "⚠️ Quantity is required";
    } else if (isNaN(consultationInventory.quantity) || consultationInventory.quantity <= 0) {
      newErrors.quantity = "⚠️ Quantity must be a positive number";
    } else if (consultationInventory.quantity > 999999) {
      newErrors.quantity = "⚠️ Quantity cannot exceed 999,999";
    }

    // Unit Validation
    if (!consultationInventory.unit) {
      newErrors.unit = "⚠️ Unit is required";
    } else if (!["kg", "liters", "pieces", "boxes", "bags"].includes(consultationInventory.unit)) {
      newErrors.unit = "⚠️ Please select a valid unit";
    }

    // Category Validation
    if (!consultationInventory.category) {
      newErrors.category = "⚠️ Category is required";
    } else if (!["harvest", "resource", "final product"].includes(consultationInventory.category)) {
      newErrors.category = "⚠️ Please select a valid category";
    }

    setConsultationInventoryErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setIsAddingConsultationInventory(true);
    try {
      if (consultationInventory._id) {
        // Update existing item in response inventory
        // Find the original item to calculate quantity difference
        const originalItem = consultationInventoryItems.find(item => item._id === consultationInventory._id);
        
        if (originalItem) {
          const quantityDifference = parseFloat(consultationInventory.quantity) - parseFloat(originalItem.quantity);
          
          if (quantityDifference !== 0) {
            // Find the item in global inventory
            const globalItem = inventory.find(item =>
              item.name.toLowerCase().trim() === consultationInventory.name.toLowerCase().trim()
            );

            if (globalItem) {
              let updatedQuantity;
              
              if (quantityDifference > 0) {
                // Increasing allocation - check if enough quantity available
                updatedQuantity = parseFloat(globalItem.quantity) - quantityDifference;
                if (updatedQuantity < 0) {
                  setConsultationInventoryErrors({ submit: `Cannot increase allocation. Only ${globalItem.quantity} ${globalItem.unit} available.` });
                  setIsAddingConsultationInventory(false);
                  return;
                }
              } else {
                // Decreasing allocation - return quantity to inventory
                updatedQuantity = parseFloat(globalItem.quantity) + Math.abs(quantityDifference);
              }

              // Update global inventory
              const updateData = {
                ...globalItem,
                quantity: updatedQuantity,
              };

              await putWithRetry(`/inventory/${globalItem._id}`, updateData);
              await fetchInventory();
            }
          }
        }

        // Update the item in response inventory
        setConsultationInventoryItems(prev =>
          prev.map(item =>
            item._id === consultationInventory._id
              ? { ...consultationInventory, _id: consultationInventory._id }
              : item
          )
        );

        // Update in allocated inventory state
        setAllocatedInventory(prev => ({
          ...prev,
          [selectedConsultation._id]: (prev[selectedConsultation._id] || []).map(item =>
            item._id === consultationInventory._id
              ? { ...consultationInventory, _id: consultationInventory._id }
              : item
          )
        }));

        setSuccessMessage(`Inventory item "${consultationInventory.name}" updated in response`);
      } else {
        // Check if item exists in global inventory and decrease quantity
        const existingItem = inventory.find(item =>
          item.name.toLowerCase().trim() === consultationInventory.name.toLowerCase().trim()
        );

        if (existingItem) {
          // Decrease quantity in global inventory
          const updatedQuantity = parseFloat(existingItem.quantity) - parseFloat(consultationInventory.quantity);

          // Check if quantity would go negative
          if (updatedQuantity < 0) {
            setConsultationInventoryErrors({ submit: `Cannot allocate quantity. Current available: ${existingItem.quantity} ${existingItem.unit}` });
            setIsAddingConsultationInventory(false);
            return;
          }

          // Update global inventory via API
          const updateData = {
            ...existingItem,
            quantity: updatedQuantity,
          };

          await putWithRetry(`/inventory/${existingItem._id}`, updateData);

          // Add item to response inventory
          const newItem = {
            ...consultationInventory,
            _id: Date.now().toString(), // Generate temporary ID for response inventory
          };
          setConsultationInventoryItems(prev => [...prev, newItem]);

          // Save to allocated inventory state for persistence
          setAllocatedInventory(prev => ({
            ...prev,
            [selectedConsultation._id]: [
              ...(prev[selectedConsultation._id] || []),
              newItem
            ]
          }));

          // Refresh inventory to show updated quantities
          await fetchInventory();

          setSuccessMessage(`Allocated ${consultationInventory.quantity} ${consultationInventory.unit} of "${consultationInventory.name}" to response. Remaining: ${updatedQuantity} ${consultationInventory.unit}`);
        } else {
          setConsultationInventoryErrors({ submit: `Item "${consultationInventory.name}" not found in inventory. Please add it to inventory first.` });
          setIsAddingConsultationInventory(false);
          return;
        }
      }

      // Reset form
      setConsultationInventory({
        name: "",
        quantity: "",
        unit: "kg",
        category: "resource",
        description: "",
        supplier: "",
        reorderLevel: "",
      });
      setConsultationInventoryErrors({});
      setIsAddingConsultationInventory(false);
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err) {
      console.error("❌ Error saving response inventory item:", err);
      setConsultationInventoryErrors({ submit: "Failed to allocate inventory item" });
      setIsAddingConsultationInventory(false);
    }
  };

  const handleCreateConsultation = async () => {
    const newErrors = {};

    // Plant Issue ID Validation
    if (!consultationFormData.plantIssueid.trim()) {
      newErrors.plantIssueid = "⚠️ Plant Issue ID is required";
    } else if (consultationFormData.plantIssueid.trim().length < 2) {
      newErrors.plantIssueid = "⚠️ Plant Issue ID must be at least 2 characters long";
    } else if (consultationFormData.plantIssueid.trim().length > 50) {
      newErrors.plantIssueid = "⚠️ Plant Issue ID cannot exceed 50 characters";
    }

    // Plot ID Validation
    if (!consultationFormData.plotid || consultationFormData.plotid === "") {
      newErrors.plotid = "⚠️ Plot ID is required";
    } else if (isNaN(consultationFormData.plotid) || consultationFormData.plotid <= 0) {
      newErrors.plotid = "⚠️ Plot ID must be a positive number";
    }

    // Issue Type Validation
    if (!consultationFormData.issueType) {
      newErrors.issueType = "⚠️ Issue Type is required";
    } else if (!["Pest", "Disease", "Soil Problem", "Water Stress", "Other"].includes(consultationFormData.issueType)) {
      newErrors.issueType = "⚠️ Please select a valid issue type";
    }

    // Description Validation
    if (!consultationFormData.description.trim()) {
      newErrors.description = "⚠️ Description is required";
    } else if (consultationFormData.description.trim().length < 10) {
      newErrors.description = "⚠️ Description must be at least 10 characters long";
    } else if (consultationFormData.description.trim().length > 500) {
      newErrors.description = "⚠️ Description cannot exceed 500 characters";
    }

    setConsultationErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setIsSubmittingConsultation(true);
    try {
      await postWithRetry("/issues", consultationFormData);
      await fetchIssues();
      setCreateConsultationModalOpen(false);
      setConsultationFormData({
        plantIssueid: "",
        plotid: "",
        issueType: "Pest",
        description: "",
      });
      setConsultationErrors({});
      setSuccessMessage('Consultation created successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      console.error("❌ Error creating consultation:", err.response?.data || err.message);
      setConsultationErrors({ submit: err.response?.data?.error || "Failed to create consultation" });
    } finally {
      setIsSubmittingConsultation(false);
    }
  };

  const handleSubmitResponse = async () => {
    const newErrors = {};

    // Response Text Validation
    const responseText = responseFormData.responseText.trim();
    if (!responseText) {
      newErrors.responseText = "⚠️ Consultation response is required";
    } else if (responseText.length < 10) {
      newErrors.responseText = "⚠️ Consultation response must be at least 10 characters";
    } else if (responseText.length > 1000) {
      newErrors.responseText = "⚠️ Consultation response cannot exceed 1000 characters";
    } else if (!/[a-zA-Z]/.test(responseText)) {
      newErrors.responseText = "⚠️ Consultation response must contain at least one letter";
    } else if (/^\d+$/.test(responseText)) {
      newErrors.responseText = "⚠️ Consultation response cannot be only numbers";
    } else if (responseText.split(' ').length < 3) {
      newErrors.responseText = "⚠️ Consultation response must contain at least 3 words";
    }

    setResponseErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setIsSubmittingResponse(true);
    try {
      await postWithRetry("/responses", {
        issueId: selectedIssueForResponse._id,
        responseText: responseText,
      });
      await fetchResponses();
      await fetchConsultations(); // Update consultations as well
      setSubmitResponseModalOpen(false);
      setResponseFormData({ responseText: "" });
      setResponseErrors({});
      setSuccessMessage('Response submitted successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      console.error("❌ Error submitting response:", err.response?.data || err.message);
      setResponseErrors({ submit: err.response?.data?.error || "Failed to submit response" });
    } finally {
      setIsSubmittingResponse(false);
    }
  };

  const handleReport = () => {
    generateReport(
      "Inventory Dashboard Report",
      ["Item Name", "Category", "Quantity", "Unit", "Status", "Supplier", "Manufacture Date", "Expire Date"],
      inventory.map((item) => [
        item.name,
        item.category,
        item.quantity,
        item.unit,
        item.status,
        item.supplier,
        item.manufactureDate ? new Date(item.manufactureDate).toLocaleDateString() : 'N/A',
        item.expireDate ? new Date(item.expireDate).toLocaleDateString() : 'N/A',
      ]),
      "InventoryDashboardReport.pdf"
    );
  };

  const handleDeleteItem = async (id) => {
    if (!window.confirm("Are you sure you want to delete this inventory item?")) return;
    try {
      await deleteWithRetry(`/inventory/${id}`);
      await fetchInventory();
      setSuccessMessage('Inventory item deleted successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      console.error("❌ Error deleting inventory item:", err);
      setErrors({ submit: 'Failed to delete inventory item. Please try again.' });
      setTimeout(() => setErrors({}), 3000);
    }
  };

  const filteredInventory = inventory.filter(
    (item) =>
      item.name?.toLowerCase().includes(search.toLowerCase()) ||
      item.category?.toLowerCase().includes(search.toLowerCase()) ||
      item.supplier?.toLowerCase().includes(search.toLowerCase())
  );

  const getStatusColor = (status) => {
    return status === "Available" ? "bg-orange-100 text-orange-800" :
           status === "Low Stock" ? "bg-yellow-100 text-yellow-800" :
           "bg-red-100 text-red-800";
  };

  const getCategoryColor = (category) => {
    const colors = {
      harvest: "bg-orange-100 text-orange-800",
      resource: "bg-orange-100 text-orange-800",
      "final product": "bg-purple-100 text-purple-800",
    };
    return colors[category] || "bg-gray-100 text-gray-800";
  };

  const getIssueStatusColor = (status) => {
    return status === "Open" ? "bg-red-100 text-red-800" : "bg-orange-100 text-orange-800";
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

  const handleAllocateToResponse = (item) => {
    setSelectedInventoryItem(item);
    setSelectedResponseForAllocation(null);
    setAllocationQuantity("");
    setAllocationErrors({});
    setIsAllocateToResponseModalOpen(true);
  };

  const handleSubmitAllocation = async () => {
    const newErrors = {};

    // Response selection validation
    if (!selectedResponseForAllocation) {
      newErrors.response = "⚠️ Please select a consultation response";
    }

    // Quantity validation
    if (!allocationQuantity || allocationQuantity === "") {
      newErrors.quantity = "⚠️ Quantity is required";
    } else if (isNaN(allocationQuantity) || allocationQuantity <= 0) {
      newErrors.quantity = "⚠️ Quantity must be a positive number";
    } else if (parseFloat(allocationQuantity) > parseFloat(selectedInventoryItem.quantity)) {
      newErrors.quantity = `⚠️ Cannot allocate more than available quantity (${selectedInventoryItem.quantity} ${selectedInventoryItem.unit})`;
    }

    setAllocationErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setIsSubmittingAllocation(true);
    try {
      // Decrease quantity in global inventory
      const updatedQuantity = parseFloat(selectedInventoryItem.quantity) - parseFloat(allocationQuantity);

      const updateData = {
        ...selectedInventoryItem,
        quantity: updatedQuantity,
      };

      await putWithRetry(`/inventory/${selectedInventoryItem._id}`, updateData);

      // Add item to response inventory (simulate by updating consultation inventory items)
      // In a real implementation, this would be stored in a separate allocation table
      // For now, we'll just show success message
      await fetchInventory();

      // Save allocation to persistent state
      const allocatedItem = {
        _id: Date.now().toString(),
        name: selectedInventoryItem.name,
        quantity: allocationQuantity,
        unit: selectedInventoryItem.unit,
        category: selectedInventoryItem.category,
        supplier: selectedInventoryItem.supplier,
        reorderLevel: selectedInventoryItem.reorderLevel,
        description: selectedInventoryItem.description
      };

      setAllocatedInventory(prev => ({
        ...prev,
        [selectedResponseForAllocation._id]: [
          ...(prev[selectedResponseForAllocation._id] || []),
          allocatedItem
        ]
      }));

      setIsAllocateToResponseModalOpen(false);
      setSelectedInventoryItem(null);
      setSelectedResponseForAllocation(null);
      setAllocationQuantity("");
      setAllocationErrors({});
      setSuccessMessage(`Allocated ${allocationQuantity} ${selectedInventoryItem.unit} of "${selectedInventoryItem.name}" to response ${selectedResponseForAllocation.responseId}. Remaining: ${updatedQuantity} ${selectedInventoryItem.unit}`);
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err) {
      console.error("❌ Error allocating inventory item:", err);
      setAllocationErrors({ submit: "Failed to allocate inventory item" });
    } finally {
      setIsSubmittingAllocation(false);
    }
  };

  const handleEditAllocation = (responseId, allocationItem) => {
    setEditingAllocation({ responseId, allocationItem });
    setEditAllocationQuantity(allocationItem.quantity);
    setEditAllocationErrors({});
    setIsEditAllocationModalOpen(true);
  };

  const handleSubmitEditAllocation = async () => {
    const newErrors = {};

    // Quantity validation
    if (!editAllocationQuantity || editAllocationQuantity === "") {
      newErrors.quantity = "⚠️ Quantity is required";
    } else if (isNaN(editAllocationQuantity) || editAllocationQuantity <= 0) {
      newErrors.quantity = "⚠️ Quantity must be a positive number";
    }

    setEditAllocationErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setIsSubmittingEditAllocation(true);
    try {
      const { responseId, allocationItem } = editingAllocation;
      const quantityDifference = parseFloat(editAllocationQuantity) - parseFloat(allocationItem.quantity);

      if (quantityDifference !== 0) {
        // Find the item in global inventory
        const globalItem = inventory.find(item =>
          item.name.toLowerCase().trim() === allocationItem.name.toLowerCase().trim()
        );

        if (globalItem) {
          let updatedQuantity;

          if (quantityDifference > 0) {
            // Increasing allocation - check if enough quantity available
            updatedQuantity = parseFloat(globalItem.quantity) - quantityDifference;
            if (updatedQuantity < 0) {
              setEditAllocationErrors({ submit: `Cannot increase allocation. Only ${globalItem.quantity} ${globalItem.unit} available.` });
              setIsSubmittingEditAllocation(false);
              return;
            }
          } else {
            // Decreasing allocation - return quantity to inventory
            updatedQuantity = parseFloat(globalItem.quantity) + Math.abs(quantityDifference);
          }

          // Update global inventory
          const updateData = {
            ...globalItem,
            quantity: updatedQuantity,
          };

          await putWithRetry(`/inventory/${globalItem._id}`, updateData);
          await fetchInventory();
        }
      }

      // Update allocation in state
      const updatedAllocation = { ...allocationItem, quantity: editAllocationQuantity };
      setAllocatedInventory(prev => ({
        ...prev,
        [responseId]: (prev[responseId] || []).map(item =>
          item._id === allocationItem._id ? updatedAllocation : item
        )
      }));

      setIsEditAllocationModalOpen(false);
      setEditingAllocation(null);
      setEditAllocationQuantity("");
      setEditAllocationErrors({});
      setSuccessMessage(`Updated allocation for "${allocationItem.name}" to ${editAllocationQuantity} ${allocationItem.unit}`);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      console.error("❌ Error updating allocation:", err);
      setEditAllocationErrors({ submit: "Failed to update allocation" });
    } finally {
      setIsSubmittingEditAllocation(false);
    }
  };

  const handleDeleteAllocation = async (responseId, allocationItem) => {
    if (!window.confirm(`Are you sure you want to remove "${allocationItem.name}" from this response? This will return the quantity to inventory.`)) return;

    try {
      // Find the item in global inventory and increase quantity
      const globalItem = inventory.find(item =>
        item.name.toLowerCase().trim() === allocationItem.name.toLowerCase().trim()
      );

      if (globalItem) {
        // Increase quantity in global inventory
        const updatedQuantity = parseFloat(globalItem.quantity) + parseFloat(allocationItem.quantity);

        const updateData = {
          ...globalItem,
          quantity: updatedQuantity,
        };

        await putWithRetry(`/inventory/${globalItem._id}`, updateData);
        await fetchInventory();
      }

      // Remove allocation from state
      setAllocatedInventory(prev => ({
        ...prev,
        [responseId]: (prev[responseId] || []).filter(item => item._id !== allocationItem._id)
      }));

      setSuccessMessage(`Removed "${allocationItem.name}" from response. Quantity returned to inventory.`);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      console.error("❌ Error deleting allocation:", err);
      setErrors({ submit: 'Failed to remove allocation' });
      setTimeout(() => setErrors({}), 3000);
    }
  };

  const handleProcessToInventory = async (batch) => {
    if (!window.confirm(`Are you sure you want to process harvest batch "${batch.harvestId}" to inventory? This will add ${batch.weightKg}kg of cinnamon to inventory.`)) return;

    try {
      await postWithRetry(`/batches/${batch._id}/process-to-inventory`);
      await fetchHarvestBatches();
      await fetchInventory();
      setSuccessMessage(`Harvest batch "${batch.harvestId}" processed to inventory successfully.`);
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err) {
      console.error("❌ Error processing batch to inventory:", err);
      setErrors({ submit: 'Failed to process batch to inventory' });
      setTimeout(() => setErrors({}), 3000);
    }
  };

  const handleViewBatch = (batch) => {
    setSelectedBatch(batch);
    setIsBatchDetailsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-white p-3 sm:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 sm:mb-8 relative">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 p-4 sm:p-6 rounded-2xl backdrop-blur-sm bg-white/30 border border-white/20 shadow-lg gap-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-orange-400 to-orange-500 rounded-full blur-lg opacity-30"></div>
                <div className="relative p-2 sm:p-3 bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl shadow-lg">
                  <FaBox className="text-xl sm:text-2xl text-white" />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent truncate">
                  Inventory Dashboard
                </h1>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-6 sm:w-8 h-0.5 bg-gradient-to-r from-orange-500 to-orange-600 rounded-full"></div>
                  <p className="text-xs sm:text-sm text-gray-600 font-medium truncate">Manage Plantation Resources</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
              <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-white/50 rounded-full border border-white/30 backdrop-blur-sm">
                <div className={`w-2 h-2 rounded-full ${currentUserRole === 'support' ? 'bg-orange-500' : currentUserRole === 'inventory' ? 'bg-orange-500' : 'bg-purple-500'} animate-pulse`}></div>
                <span className="text-sm font-medium text-gray-700">
                  {currentUserRole === 'support' ? 'Support Manager' : currentUserRole === 'inventory' ? 'Inventory Manager' : 'Consultation Manager'}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="group relative flex items-center gap-2 px-3 sm:px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl hover:from-red-600 hover:to-red-700 transform hover:scale-105 transition-all duration-200 text-sm"
                title="Logout"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-red-400 to-red-500 opacity-0 group-hover:opacity-20 transition-opacity duration-200 rounded-xl"></div>
                <FaSignOutAlt className="text-sm relative z-10" />
                <span className="relative z-10 hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
          <p className="text-gray-600 text-center font-medium px-3 sm:px-6 text-sm sm:text-base">
            Comprehensive inventory management for plantation operations
          </p>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-orange-50 border border-orange-200 rounded-xl">
            <div className="flex items-center gap-3">
              <FaCheckCircle className="text-orange-600 text-lg sm:text-xl flex-shrink-0" />
              <p className="text-orange-800 font-medium text-sm sm:text-base">{successMessage}</p>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="bg-white rounded-xl shadow-sm border border-orange-100 p-4 sm:p-6 mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-full sm:max-w-md">
              <FaSearch className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-orange-400" />
              <input
                type="text"
                placeholder="Search inventory..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 sm:pl-12 pr-4 py-3 border-2 border-orange-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent shadow-sm hover:border-orange-300 transition-all duration-200 text-sm sm:text-base"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleAddItem}
                className="flex items-center justify-center gap-2 px-4 sm:px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl hover:from-orange-600 hover:to-orange-700 transform hover:scale-105 transition-all duration-200 text-sm sm:text-base"
              >
                <FaPlus className="flex-shrink-0" />
                <span>Add Item</span>
              </button>
              <button
                onClick={() => setCreateConsultationModalOpen(true)}
                className="flex items-center justify-center gap-2 px-4 sm:px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-medium shadow-lg hover:shadow-xl hover:from-amber-600 hover:to-orange-600 transform hover:scale-105 transition-all duration-200 text-sm sm:text-base"
              >
                <FaUserMd className="flex-shrink-0" />
                <span>Create Consultation</span>
              </button>
              <button
                onClick={handleReport}
                className="flex items-center justify-center gap-2 px-4 sm:px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl hover:from-orange-600 hover:to-orange-700 transform hover:scale-105 transition-all duration-200 text-sm sm:text-base"
              >
                <FaFilePdf className="flex-shrink-0" />
                <span>Report</span>
              </button>
            </div>
          </div>
        </div>

        {/* Inventory Grid */}
        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {filteredInventory.map((item) => (
            <div key={item._id} className="bg-white rounded-xl shadow-sm border border-orange-100 hover:shadow-lg hover:border-orange-200 transition-all duration-200">
              <div className="p-4 sm:p-6">
                {/* Item Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between mb-4 gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate">{item.name}</h3>
                    <p className="text-sm text-gray-500">{item.supplier}</p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(item.status)}`}>
                      {item.status}
                    </span>
                  </div>
                </div>

                {/* Category */}
                <div className="mb-4">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs sm:text-sm font-medium ${getCategoryColor(item.category)}`}>
                    {item.category}
                  </span>
                </div>

                {/* Quantity */}
                <div className="mb-4">
                  <div className="flex items-center gap-2">
                    <FaBox className="text-orange-500" />
                    <span className="text-lg font-bold text-gray-900">{item.quantity} {item.unit}</span>
                  </div>
                  {item.status === 'Low Stock' && (
                    <div className="flex items-center gap-2 mt-2">
                      <FaExclamationTriangle className="text-yellow-500" />
                      <span className="text-sm text-yellow-700">Reorder level: {item.reorderLevel} {item.unit}</span>
                    </div>
                  )}
                </div>

                {/* Description */}
                {item.description && (
                  <p className="text-gray-700 mb-4 line-clamp-2 text-sm">{item.description}</p>
                )}

                {/* Dates */}
                {(item.manufactureDate || item.expireDate) && (
                  <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600">
                    {item.manufactureDate && (
                      <div className="flex items-center gap-1">
                        <span className="font-medium">Mfg:</span>
                        <span>{new Date(item.manufactureDate).toLocaleDateString()}</span>
                      </div>
                    )}
                    {item.expireDate && (
                      <div className="flex items-center gap-1">
                        <span className="font-medium">Exp:</span>
                        <span className={new Date(item.expireDate) < new Date() ? 'text-red-600 font-semibold' : ''}>
                          {new Date(item.expireDate).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEditItem(item)}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg font-medium shadow-lg hover:shadow-xl hover:from-orange-600 hover:to-orange-700 transform hover:scale-105 transition-all duration-200 text-sm"
                    >
                      <FaEdit className="text-xs" />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item._id)}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-medium shadow-lg hover:shadow-xl hover:from-red-600 hover:to-red-700 transform hover:scale-105 transition-all duration-200 text-sm"
                    >
                      <FaTrash className="text-xs" />
                      Delete
                    </button>
                  </div>
                  <button
                    onClick={() => handleAllocateToResponse(item)}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-lg font-medium shadow-lg hover:shadow-xl hover:from-purple-600 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 text-sm"
                  >
                    <FaBox className="text-xs" />
                    Allocate to Response
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredInventory.length === 0 && (
          <div className="text-center py-8 sm:py-12">
            <div className="text-orange-400 mb-4">
              <FaBox className="mx-auto text-3xl sm:text-4xl" />
            </div>
            <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No inventory items found</h3>
            <p className="text-gray-500 text-sm sm:text-base">Try adjusting your search criteria or add new items</p>
          </div>
        )}

        {/* Consultations Section */}
        <div className="mt-8 sm:mt-12">
          <div className="mb-4 sm:mb-6">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-orange-400 to-orange-500 rounded-full blur-lg opacity-30"></div>
                <div className="relative p-2 sm:p-3 bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl shadow-lg">
                  <FaComments className="text-xl sm:text-2xl text-white" />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent truncate">
                  All Consultation Responses
                </h2>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-6 sm:w-8 h-0.5 bg-gradient-to-r from-orange-500 to-orange-600 rounded-full"></div>
                  <p className="text-xs sm:text-sm text-gray-600 font-medium truncate">Plantation issues and expert responses - Create consultations and submit responses</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-orange-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-orange-50 to-orange-100">
                  <tr>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Response ID</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Issue ID</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Issue Type</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Plot ID</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Response</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Allocated Inventory</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {responses.map((response) => (
                    <tr key={response._id} className="hover:bg-gray-50">
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{response.responseId}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{response.issueId?.plantIssueid || 'N/A'}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getIssueTypeColor(response.issueId?.issueType)}`}>
                          {response.issueId?.issueType || 'N/A'}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{response.issueId?.plotid || 'N/A'}</td>
                      <td className="px-4 sm:px-6 py-4 text-sm text-gray-500 max-w-xs truncate" title={response.responseText}>
                        {response.responseText.length > 50 ? `${response.responseText.substring(0, 50)}...` : response.responseText}
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-sm text-gray-500">
                        {allocatedInventory[response._id] && allocatedInventory[response._id].length > 0 ? (
                          <div className="space-y-2">
                            {allocatedInventory[response._id].map((item, index) => (
                              <div key={item._id} className="flex items-center gap-2 p-2 bg-orange-50 border border-orange-200 rounded-lg">
                                <FaBox className="text-orange-500 text-xs flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-medium text-orange-800 truncate">{item.name}</span>
                                    <span className="text-xs text-orange-600">({item.quantity}{item.unit})</span>
                                  </div>
                                </div>
                                <div className="flex gap-1 flex-shrink-0">
                                  <button
                                    onClick={() => handleEditAllocation(response._id, item)}
                                    className="text-orange-600 hover:text-orange-900 hover:bg-orange-50 px-2 py-1 rounded text-xs transition-colors duration-200"
                                    title="Edit allocation"
                                  >
                                    <FaEdit className="text-xs" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteAllocation(response._id, item)}
                                    className="text-red-600 hover:text-red-900 hover:bg-red-50 px-2 py-1 rounded text-xs transition-colors duration-200"
                                    title="Delete allocation"
                                  >
                                    <FaTrash className="text-xs" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <FaBox className="text-gray-400 text-xs flex-shrink-0" />
                            <span className="text-xs text-gray-600">No items allocated</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(response.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {responses.length === 0 && (
              <div className="text-center py-8 sm:py-12">
                <div className="text-orange-400 mb-4">
                  <FaComments className="mx-auto text-3xl sm:text-4xl" />
                </div>
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No consultation responses found</h3>
                <p className="text-gray-500 text-sm sm:text-base">Responses will appear here once submitted to issues</p>
              </div>
            )}
          </div>
        </div>

        {/* Harvest Batches Section */}
        <div className="mt-8 sm:mt-12">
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

          <div className="bg-white rounded-xl shadow-sm border border-orange-100 overflow-hidden">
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
                  {harvestBatches.map((batch) => (
                    <tr key={batch._id} className="hover:bg-gray-50">
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{batch.harvestId}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{batch.farmerId}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{batch.plotid}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(batch.harvestDate).toLocaleDateString()}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{batch.weightKg}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          batch.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          batch.status === 'processed' ? 'bg-orange-100 text-orange-800' :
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
                            className="text-orange-600 hover:text-orange-900 hover:bg-orange-50 px-3 py-1 rounded-md transition-colors duration-200 flex items-center gap-1"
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
            {harvestBatches.length === 0 && (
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

        {/* Consultation Modal */}
        {isConsultationModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black opacity-30"></div>
            <div className="bg-white rounded-xl shadow-lg overflow-hidden max-w-3xl w-full z-10">
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-4 sm:p-6">
                <h3 className="text-lg sm:text-xl font-semibold text-white">
                  Manage Allocated Inventory for Response
                </h3>
                <p className="text-sm text-orange-100 mt-1">View and manage inventory items allocated to this consultation response</p>
                <button
                  onClick={() => setConsultationModalOpen(false)}
                  className="absolute top-4 right-4 text-white"
                  title="Close"
                >
                  <FaTimes />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-4 sm:p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Response ID
                    </label>
                    <input
                      type="text"
                      value={selectedConsultation?.responseId || ''}
                      readOnly
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Issue ID
                    </label>
                    <input
                      type="text"
                      value={selectedConsultation?.issueId?.plantIssueid || ''}
                      readOnly
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Expert Name
                    </label>
                    <input
                      type="text"
                      value={selectedConsultation?.respondedBy?.username || ''}
                      readOnly
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Issue Type
                    </label>
                    <input
                      type="text"
                      value={selectedConsultation?.issueId?.issueType || ''}
                      readOnly
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Response Date
                    </label>
                    <input
                      type="text"
                      value={new Date(selectedConsultation?.createdAt).toLocaleDateString() || ''}
                      readOnly
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Plot ID
                    </label>
                    <input
                      type="text"
                      value={selectedConsultation?.issueId?.plotid || ''}
                      readOnly
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Response Text */}
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Consultation Response
                  </label>
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                    <p className="text-sm text-gray-700">{selectedConsultation?.responseText || 'No response text available'}</p>
                  </div>
                </div>

                {/* Inventory Items Table */}
                <div className="mt-6">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-md sm:text-lg font-semibold text-gray-800">
                      Allocated Inventory Items for Response
                    </h4>
                    <button
                      onClick={() => {
                        setConsultationInventory({
                          name: "",
                          quantity: "",
                          unit: "kg",
                          category: "resource",
                          description: "",
                          supplier: "",
                          reorderLevel: "",
                        });
                        setIsAddingConsultationInventory(true);
                      }}
                      className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg font-medium shadow-lg hover:shadow-xl hover:from-orange-600 hover:to-orange-700 transform hover:scale-105 transition-all duration-200 text-sm"
                    >
                      <FaPlus className="text-xs" />
                      Add Inventory Item
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gradient-to-r from-orange-50 to-orange-100">
                        <tr>
                          <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item Name</th>
                          <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                          <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Unit</th>
                          <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                          <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier</th>
                          <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reorder Level</th>
                          <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {consultationInventoryItems.map((item) => (
                          <tr key={item._id} className="hover:bg-gray-50">
                            <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.name}</td>
                            <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.quantity}</td>
                            <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.unit}</td>
                            <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.category}</td>
                            <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.supplier}</td>
                            <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.reorderLevel}</td>
                            <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-medium">
                              <div className="flex gap-2">
                                <button
                                  onClick={() => {
                                    setConsultationInventory(item);
                                    setIsAddingConsultationInventory(true);
                                  }}
                                  className="text-orange-600 hover:text-orange-900 hover:bg-orange-50 px-3 py-1 rounded-md transition-colors duration-200 flex items-center gap-1"
                                >
                                  <FaEdit className="text-xs" />
                                  <span className="hidden sm:inline">Edit</span>
                                  <span className="sm:hidden">Edit</span>
                                </button>
                                <button
                                  onClick={async () => {
                                    if (window.confirm(`Are you sure you want to remove "${item.name}" from this response? This will return the quantity to inventory.`)) {
                                      try {
                                        // Find the item in global inventory and increase quantity
                                        const globalItem = inventory.find(inv =>
                                          inv.name.toLowerCase().trim() === item.name.toLowerCase().trim()
                                        );

                                        if (globalItem) {
                                          // Increase quantity in global inventory
                                          const updatedQuantity = parseFloat(globalItem.quantity) + parseFloat(item.quantity);

                                          const updateData = {
                                            ...globalItem,
                                            quantity: updatedQuantity,
                                          };

                                          await putWithRetry(`/inventory/${globalItem._id}`, updateData);
                                          await fetchInventory();
                                        }

                                        // Remove from response inventory
                                        setConsultationInventoryItems(prev => prev.filter(i => i._id !== item._id));

                                        // Remove from allocated inventory state
                                        setAllocatedInventory(prev => ({
                                          ...prev,
                                          [selectedConsultation._id]: (prev[selectedConsultation._id] || []).filter(i => i._id !== item._id)
                                        }));

                                        setSuccessMessage(`"${item.name}" removed from response. Quantity returned to inventory.`);
                                        setTimeout(() => setSuccessMessage(""), 3000);
                                      } catch (err) {
                                        console.error("❌ Error removing item from response:", err);
                                        setErrors({ submit: 'Failed to remove item from response' });
                                        setTimeout(() => setErrors({}), 3000);
                                      }
                                    }
                                  }}
                                  className="text-red-600 hover:text-red-900 hover:bg-red-50 px-3 py-1 rounded-md transition-colors duration-200 flex items-center gap-1"
                                >
                                  <FaTrash className="text-xs" />
                                  <span className="hidden sm:inline">Remove</span>
                                  <span className="sm:hidden">Del</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {consultationInventoryItems.length === 0 && (
                    <div className="text-center py-4">
                      <p className="text-gray-500 text-sm sm:text-base">No inventory items allocated to this response yet</p>
                      <p className="text-gray-400 text-xs mt-1">Allocate items from available inventory to provide specific recommendations</p>
                    </div>
                  )}
                </div>

                {/* Modal Footer */}
                <div className="flex justify-end gap-2 mt-4">
                  <button
                    onClick={() => setConsultationModalOpen(false)}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium shadow-sm hover:bg-gray-200 transition-all duration-200"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add/Edit Response Inventory Modal */}
        {isAddingConsultationInventory && (
          <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
            <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-8 shadow-2xl border border-orange-100 transform transition-all duration-300 scale-100 animate-in fade-in-0 zoom-in-95 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center gap-3 mb-4 sm:mb-6">
                <div className="p-2 sm:p-3 bg-orange-100 rounded-full flex-shrink-0">
                  <FaBox className="text-orange-600 text-lg sm:text-xl" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg sm:text-2xl font-bold text-gray-900 truncate">
                    {consultationInventory._id ? "Edit Allocated Item" : "Add Inventory Item to Response"}
                  </h2>
                  <p className="text-gray-600 text-sm">Add inventory resources to this consultation response (will decrease available inventory)</p>
                </div>
              </div>

              <div className="space-y-4 sm:space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Item Name *
                  </label>
                  <input
                    type="text"
                    className="w-full px-4 py-3 border-2 border-orange-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent shadow-sm transition-all duration-200 text-sm sm:text-base"
                    placeholder="Enter item name"
                    value={consultationInventory.name}
                    onChange={(e) => setConsultationInventory({ ...consultationInventory, name: e.target.value })}
                  />
                  {consultationInventoryErrors.name && (
                    <p className="text-red-600 text-sm mt-1">{consultationInventoryErrors.name}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quantity *
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="w-full px-4 py-3 border-2 border-orange-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent shadow-sm transition-all duration-200 text-sm sm:text-base"
                      placeholder="Enter quantity"
                      value={consultationInventory.quantity}
                      onChange={(e) => setConsultationInventory({ ...consultationInventory, quantity: e.target.value })}
                    />
                    {consultationInventoryErrors.quantity && (
                      <p className="text-red-600 text-sm mt-1">{consultationInventoryErrors.quantity}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Unit
                    </label>
                    <select
                      className="w-full px-4 py-3 border-2 border-orange-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent shadow-sm transition-all duration-200 text-sm sm:text-base"
                      value={consultationInventory.unit}
                      onChange={(e) => setConsultationInventory({ ...consultationInventory, unit: e.target.value })}
                    >
                      <option value="kg">Kilograms (kg)</option>
                      <option value="liters">Liters</option>
                      <option value="pieces">Pieces</option>
                      <option value="boxes">Boxes</option>
                      <option value="bags">Bags</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category
                  </label>
                  <select
                    className="w-full px-4 py-3 border-2 border-orange-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent shadow-sm transition-all duration-200 text-sm sm:text-base"
                    value={consultationInventory.category}
                    onChange={(e) => setConsultationInventory({ ...consultationInventory, category: e.target.value })}
                  >
                    <option value="harvest">Harvest</option>
                    <option value="resource">Resource</option>
                    <option value="final product">Final Product</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Supplier
                    </label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 border-2 border-orange-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent shadow-sm transition-all duration-200 text-sm sm:text-base"
                      placeholder="Enter supplier name"
                      value={consultationInventory.supplier}
                      onChange={(e) => setConsultationInventory({ ...consultationInventory, supplier: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Reorder Level
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="w-full px-4 py-3 border-2 border-orange-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent shadow-sm transition-all duration-200 text-sm sm:text-base"
                      placeholder="Enter reorder level"
                      value={consultationInventory.reorderLevel}
                      onChange={(e) => setConsultationInventory({ ...consultationInventory, reorderLevel: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    className="w-full px-4 py-3 border-2 border-orange-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none shadow-sm transition-all duration-200 text-sm sm:text-base"
                    placeholder="Describe the inventory item..."
                    value={consultationInventory.description}
                    onChange={(e) => setConsultationInventory({ ...consultationInventory, description: e.target.value })}
                    rows={3}
                    maxLength={300}
                  />
                  <div className="flex justify-end mt-2">
                    <div className="text-xs text-gray-500">
                      {consultationInventory.description.length}/300 characters
                    </div>
                  </div>
                </div>
              </div>

              {consultationInventoryErrors.submit && (
                <div className="mt-4 p-3 sm:p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-center gap-2">
                    <FaTimes className="text-red-600 text-sm flex-shrink-0" />
                    <p className="text-red-700 text-sm font-medium">{consultationInventoryErrors.submit}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 mt-6 sm:mt-8">
                <button
                  onClick={() => {
                    setIsAddingConsultationInventory(false);
                    setConsultationInventoryErrors({});
                  }}
                  disabled={isAddingConsultationInventory}
                  className="flex-1 px-4 sm:px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveConsultationInventory}
                  disabled={isAddingConsultationInventory}
                  className="flex-1 px-4 sm:px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl hover:from-orange-600 hover:to-orange-700 transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base"
                >
                  {isAddingConsultationInventory ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <FaSave className="text-sm" />
                      {consultationInventory._id ? "Update Item" : "Allocate Item"}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Create Consultation Modal */}
        {isCreateConsultationModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
            <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-8 shadow-2xl border border-amber-100 transform transition-all duration-300 scale-100 animate-in fade-in-0 zoom-in-95 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center gap-3 mb-4 sm:mb-6">
                <div className="p-2 sm:p-3 bg-amber-100 rounded-full flex-shrink-0">
                  <FaUserMd className="text-amber-600 text-lg sm:text-xl" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg sm:text-2xl font-bold text-gray-900 truncate">
                    Create New Consultation
                  </h2>
                  <p className="text-gray-600 text-sm">Report a plantation issue for expert consultation</p>
                </div>
              </div>

              <div className="space-y-4 sm:space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Plant Issue ID *
                  </label>
                  <input
                    type="text"
                    className="w-full px-4 py-3 border-2 border-amber-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent shadow-sm transition-all duration-200 text-sm sm:text-base"
                    placeholder="Enter plant issue ID"
                    value={consultationFormData.plantIssueid}
                    onChange={(e) => setConsultationFormData({ ...consultationFormData, plantIssueid: e.target.value })}
                  />
                  {consultationErrors.plantIssueid && (
                    <p className="text-red-600 text-sm mt-1">{consultationErrors.plantIssueid}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Plot ID *
                  </label>
                  <input
                    type="number"
                    min="1"
                    className="w-full px-4 py-3 border-2 border-amber-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent shadow-sm transition-all duration-200 text-sm sm:text-base"
                    placeholder="Enter plot ID"
                    value={consultationFormData.plotid}
                    onChange={(e) => setConsultationFormData({ ...consultationFormData, plotid: e.target.value })}
                  />
                  {consultationErrors.plotid && (
                    <p className="text-red-600 text-sm mt-1">{consultationErrors.plotid}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Issue Type
                  </label>
                  <select
                    className="w-full px-4 py-3 border-2 border-amber-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent shadow-sm transition-all duration-200 text-sm sm:text-base"
                    value={consultationFormData.issueType}
                    onChange={(e) => setConsultationFormData({ ...consultationFormData, issueType: e.target.value })}
                  >
                    <option value="Pest">Pest</option>
                    <option value="Disease">Disease</option>
                    <option value="Soil Problem">Soil Problem</option>
                    <option value="Water Stress">Water Stress</option>
                    <option value="Other">Other</option>
                  </select>
                  {consultationErrors.issueType && (
                    <p className="text-red-600 text-sm mt-1">{consultationErrors.issueType}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description *
                  </label>
                  <textarea
                    className="w-full px-4 py-3 border-2 border-amber-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent resize-none shadow-sm transition-all duration-200 text-sm sm:text-base"
                    placeholder="Describe the plantation issue in detail..."
                    value={consultationFormData.description}
                    onChange={(e) => setConsultationFormData({ ...consultationFormData, description: e.target.value })}
                    rows={4}
                    maxLength={500}
                  />
                  <div className="flex justify-between mt-2">
                    <div className="text-xs text-gray-500">
                      {consultationFormData.description.length}/500 characters
                    </div>
                  </div>
                  {consultationErrors.description && (
                    <p className="text-red-600 text-sm mt-1">{consultationErrors.description}</p>
                  )}
                </div>
              </div>

              {consultationErrors.submit && (
                <div className="mt-4 p-3 sm:p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-center gap-2">
                    <FaTimes className="text-red-600 text-sm flex-shrink-0" />
                    <p className="text-red-700 text-sm font-medium">{consultationErrors.submit}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 mt-6 sm:mt-8">
                <button
                  onClick={() => setCreateConsultationModalOpen(false)}
                  disabled={isSubmittingConsultation}
                  className="flex-1 px-4 sm:px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateConsultation}
                  disabled={isSubmittingConsultation}
                  className="flex-1 px-4 sm:px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-medium shadow-lg hover:shadow-xl hover:from-amber-600 hover:to-orange-600 transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base"
                >
                  {isSubmittingConsultation ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Creating...
                    </>
                  ) : (
                    <>
                      <FaPlus className="text-sm" />
                      Create Consultation
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Submit Response Modal */}
        {isSubmitResponseModalOpen && selectedIssueForResponse && (
          <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
            <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-8 shadow-2xl border border-orange-100 transform transition-all duration-300 scale-100 animate-in fade-in-0 zoom-in-95 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center gap-3 mb-4 sm:mb-6">
                <div className="p-2 sm:p-3 bg-orange-100 rounded-full flex-shrink-0">
                  <FaReply className="text-orange-600 text-lg sm:text-xl" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg sm:text-2xl font-bold text-gray-900 truncate">
                    Submit Consultation Response
                  </h2>
                  <p className="text-gray-600 text-sm">Provide expert guidance for this issue</p>
                </div>
              </div>

              <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-gradient-to-r from-orange-50 to-orange-100 rounded-xl border border-orange-200">
                <div className="flex items-center gap-2 mb-1">
                  <FaUserMd className="text-orange-600 text-sm flex-shrink-0" />
                  <p className="text-sm font-medium text-orange-800 truncate">Issue Details</p>
                </div>
                <p className="text-sm text-orange-700 truncate">
                  <strong>{selectedIssueForResponse.plantIssueid}</strong> - {selectedIssueForResponse.issueType}
                </p>
                <p className="text-sm text-orange-600 mt-1">{selectedIssueForResponse.description}</p>
              </div>

              <div className="mb-4 sm:mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Your Consultation Response *
                </label>
                <textarea
                  className="w-full px-4 py-3 border-2 border-orange-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none shadow-sm transition-all duration-200 text-sm sm:text-base"
                  placeholder="Provide your expert consultation response..."
                  value={responseFormData.responseText}
                  onChange={(e) => setResponseFormData({ ...responseFormData, responseText: e.target.value })}
                  rows={4}
                  maxLength={1000}
                />
                <div className="flex flex-col sm:flex-row justify-between mt-3 gap-2">
                  <div className="text-xs text-gray-500">
                    {responseFormData.responseText.length}/1000 characters
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className={`text-xs px-2 py-1 rounded-full ${responseFormData.responseText.split(' ').filter(word => word.length > 0).length >= 3 ? 'bg-orange-100 text-orange-800' : 'bg-red-100 text-red-800'}`}>
                      {responseFormData.responseText.split(' ').filter(word => word.length > 0).length} words
                    </span>
                    <span className={`text-xs px-2 py-1 rounded-full ${/[a-zA-Z]/.test(responseFormData.responseText) ? 'bg-orange-100 text-orange-800' : 'bg-red-100 text-red-800'}`}>
                      Has letters ✓
                    </span>
                  </div>
                </div>
              </div>

              {responseErrors.responseText && (
                <div className="mb-4 p-3 sm:p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-center gap-2">
                    <FaTimes className="text-red-600 text-sm flex-shrink-0" />
                    <p className="text-red-700 text-sm font-medium">{responseErrors.responseText}</p>
                  </div>
                </div>
              )}

              {responseErrors.submit && (
                <div className="mb-4 p-3 sm:p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-center gap-2">
                    <FaTimes className="text-red-600 text-sm flex-shrink-0" />
                    <p className="text-red-700 text-sm font-medium">{responseErrors.submit}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 mt-6 sm:mt-8">
                <button
                  onClick={() => setSubmitResponseModalOpen(false)}
                  disabled={isSubmittingResponse}
                  className="flex-1 px-4 sm:px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitResponse}
                  disabled={isSubmittingResponse}
                  className="flex-1 px-4 sm:px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl hover:from-orange-600 hover:to-orange-700 transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base"
                >
                  {isSubmittingResponse ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <FaReply className="text-sm" />
                      Submit Response
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Allocate to Response Modal */}
        {isAllocateToResponseModalOpen && selectedInventoryItem && (
          <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
            <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-8 shadow-2xl border border-purple-100 transform transition-all duration-300 scale-100 animate-in fade-in-0 zoom-in-95 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center gap-3 mb-4 sm:mb-6">
                <div className="p-2 sm:p-3 bg-purple-100 rounded-full flex-shrink-0">
                  <FaBox className="text-purple-600 text-lg sm:text-xl" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg sm:text-2xl font-bold text-gray-900 truncate">
                    Allocate Inventory to Response
                  </h2>
                  <p className="text-gray-600 text-sm">Allocate "{selectedInventoryItem.name}" to a consultation response</p>
                </div>
              </div>

              <div className="space-y-4 sm:space-y-6">
                {/* Inventory Item Details */}
                <div className="p-3 sm:p-4 bg-gradient-to-r from-purple-50 to-orange-50 rounded-xl border border-purple-200">
                  <div className="flex items-center gap-2 mb-2">
                    <FaBox className="text-purple-600 text-sm flex-shrink-0" />
                    <p className="text-sm font-medium text-purple-800">Inventory Item Details</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">Name:</span>
                      <span className="ml-2 text-gray-900">{selectedInventoryItem.name}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Available:</span>
                      <span className="ml-2 text-gray-900">{selectedInventoryItem.quantity} {selectedInventoryItem.unit}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Category:</span>
                      <span className="ml-2 text-gray-900">{selectedInventoryItem.category}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Supplier:</span>
                      <span className="ml-2 text-gray-900">{selectedInventoryItem.supplier || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                {/* Response Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Consultation Response *
                  </label>
                  <select
                    className="w-full px-4 py-3 border-2 border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent shadow-sm transition-all duration-200 text-sm sm:text-base"
                    value={selectedResponseForAllocation?.responseId || ''}
                    onChange={(e) => {
                      const selectedResponse = responses.find(r => r.responseId === e.target.value);
                      setSelectedResponseForAllocation(selectedResponse);
                    }}
                  >
                    <option value="">Choose a consultation response...</option>
                    {responses.map((response) => (
                      <option key={response._id} value={response.responseId}>
                        {response.responseId} - {response.issueId?.issueType || 'Unknown'} ({response.issueId?.plotid || 'N/A'})
                      </option>
                    ))}
                  </select>
                  {allocationErrors.response && (
                    <p className="text-red-600 text-sm mt-1">{allocationErrors.response}</p>
                  )}
                </div>

                {/* Selected Response Details */}
                {selectedResponseForAllocation && (
                  <div className="p-3 sm:p-4 bg-gradient-to-r from-orange-50 to-orange-100 rounded-xl border border-orange-200">
                    <div className="flex items-center gap-2 mb-2">
                      <FaComments className="text-orange-600 text-sm flex-shrink-0" />
                      <p className="text-sm font-medium text-orange-800">Selected Response Details</p>
                    </div>
                    <div className="space-y-1 text-sm">
                      <p><span className="font-medium">Response ID:</span> {selectedResponseForAllocation.responseId}</p>
                      <p><span className="font-medium">Issue:</span> {selectedResponseForAllocation.issueId?.plantIssueid || 'N/A'} - {selectedResponseForAllocation.issueId?.issueType || 'Unknown'}</p>
                      <p><span className="font-medium">Plot:</span> {selectedResponseForAllocation.issueId?.plotid || 'N/A'}</p>
                      <p><span className="font-medium">Expert:</span> {selectedResponseForAllocation.respondedBy?.username || 'Unknown'}</p>
                      <p className="text-xs text-gray-600 mt-2 line-clamp-2">
                        <span className="font-medium">Response:</span> {selectedResponseForAllocation.responseText}
                      </p>
                    </div>
                  </div>
                )}

                {/* Quantity Input */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Quantity to Allocate *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      max={selectedInventoryItem.quantity}
                      className="w-full px-4 py-3 border-2 border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent shadow-sm transition-all duration-200 text-sm sm:text-base pr-16"
                      placeholder="Enter quantity"
                      value={allocationQuantity}
                      onChange={(e) => setAllocationQuantity(e.target.value)}
                    />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                      {selectedInventoryItem.unit}
                    </div>
                  </div>
                  <div className="flex justify-between mt-2">
                    <div className="text-xs text-gray-500">
                      Available: {selectedInventoryItem.quantity} {selectedInventoryItem.unit}
                    </div>
                    {allocationQuantity && (
                      <div className="text-xs text-purple-600">
                        Remaining: {Math.max(0, parseFloat(selectedInventoryItem.quantity) - parseFloat(allocationQuantity || 0))} {selectedInventoryItem.unit}
                      </div>
                    )}
                  </div>
                  {allocationErrors.quantity && (
                    <p className="text-red-600 text-sm mt-1">{allocationErrors.quantity}</p>
                  )}
                </div>
              </div>

              {allocationErrors.submit && (
                <div className="mt-4 p-3 sm:p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-center gap-2">
                    <FaTimes className="text-red-600 text-sm flex-shrink-0" />
                    <p className="text-red-700 text-sm font-medium">{allocationErrors.submit}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 mt-6 sm:mt-8">
                <button
                  onClick={() => {
                    setIsAllocateToResponseModalOpen(false);
                    setSelectedInventoryItem(null);
                    setSelectedResponseForAllocation(null);
                    setAllocationQuantity("");
                    setAllocationErrors({});
                  }}
                  disabled={isSubmittingAllocation}
                  className="flex-1 px-4 sm:px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitAllocation}
                  disabled={isSubmittingAllocation || !selectedResponseForAllocation || !allocationQuantity}
                  className="flex-1 px-4 sm:px-6 py-3 bg-gradient-to-r from-purple-500 to-orange-500 text-white rounded-xl font-medium shadow-lg hover:shadow-xl hover:from-purple-600 hover:to-orange-600 transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base"
                >
                  {isSubmittingAllocation ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Allocating...
                    </>
                  ) : (
                    <>
                      <FaBox className="text-sm" />
                      Allocate Item
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Allocation Modal */}
        {isEditAllocationModalOpen && editingAllocation && (
          <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
            <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-8 shadow-2xl border border-orange-100 transform transition-all duration-300 scale-100 animate-in fade-in-0 zoom-in-95 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center gap-3 mb-4 sm:mb-6">
                <div className="p-2 sm:p-3 bg-orange-100 rounded-full flex-shrink-0">
                  <FaEdit className="text-orange-600 text-lg sm:text-xl" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg sm:text-2xl font-bold text-gray-900 truncate">
                    Edit Allocation
                  </h2>
                  <p className="text-gray-600 text-sm">Update quantity for "{editingAllocation.allocationItem.name}"</p>
                </div>
              </div>

              <div className="space-y-4 sm:space-y-6">
                {/* Allocation Item Details */}
                <div className="p-3 sm:p-4 bg-gradient-to-r from-orange-50 to-orange-100 rounded-xl border border-orange-200">
                  <div className="flex items-center gap-2 mb-2">
                    <FaBox className="text-orange-600 text-sm flex-shrink-0" />
                    <p className="text-sm font-medium text-orange-800">Allocation Details</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">Item:</span>
                      <span className="ml-2 text-gray-900">{editingAllocation.allocationItem.name}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Current Quantity:</span>
                      <span className="ml-2 text-gray-900">{editingAllocation.allocationItem.quantity} {editingAllocation.allocationItem.unit}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Category:</span>
                      <span className="ml-2 text-gray-900">{editingAllocation.allocationItem.category}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Supplier:</span>
                      <span className="ml-2 text-gray-900">{editingAllocation.allocationItem.supplier || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                {/* Quantity Input */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    New Quantity *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="w-full px-4 py-3 border-2 border-orange-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent shadow-sm transition-all duration-200 text-sm sm:text-base pr-16"
                      placeholder="Enter new quantity"
                      value={editAllocationQuantity}
                      onChange={(e) => setEditAllocationQuantity(e.target.value)}
                    />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                      {editingAllocation.allocationItem.unit}
                    </div>
                  </div>
                  <div className="flex justify-between mt-2">
                    <div className="text-xs text-gray-500">
                      Current: {editingAllocation.allocationItem.quantity} {editingAllocation.allocationItem.unit}
                    </div>
                    {editAllocationQuantity && parseFloat(editAllocationQuantity) !== parseFloat(editingAllocation.allocationItem.quantity) && (
                      <div className={`text-xs ${parseFloat(editAllocationQuantity) > parseFloat(editingAllocation.allocationItem.quantity) ? 'text-red-600' : 'text-orange-600'}`}>
                        {parseFloat(editAllocationQuantity) > parseFloat(editingAllocation.allocationItem.quantity) ? 'Increasing' : 'Decreasing'} by {Math.abs(parseFloat(editAllocationQuantity) - parseFloat(editingAllocation.allocationItem.quantity))} {editingAllocation.allocationItem.unit}
                      </div>
                    )}
                  </div>
                  {editAllocationErrors.quantity && (
                    <p className="text-red-600 text-sm mt-1">{editAllocationErrors.quantity}</p>
                  )}
                </div>
              </div>

              {editAllocationErrors.submit && (
                <div className="mt-4 p-3 sm:p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-center gap-2">
                    <FaTimes className="text-red-600 text-sm flex-shrink-0" />
                    <p className="text-red-700 text-sm font-medium">{editAllocationErrors.submit}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 mt-6 sm:mt-8">
                <button
                  onClick={() => {
                    setIsEditAllocationModalOpen(false);
                    setEditingAllocation(null);
                    setEditAllocationQuantity("");
                    setEditAllocationErrors({});
                  }}
                  disabled={isSubmittingEditAllocation}
                  className="flex-1 px-4 sm:px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitEditAllocation}
                  disabled={isSubmittingEditAllocation || !editAllocationQuantity}
                  className="flex-1 px-4 sm:px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl hover:from-orange-600 hover:to-orange-700 transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base"
                >
                  {isSubmittingEditAllocation ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      <FaSave className="text-sm" />
                      Update Allocation
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black opacity-30"></div>
            <div className="bg-white rounded-xl shadow-lg overflow-hidden max-w-3xl w-full z-10">
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-4 sm:p-6">
                <h3 className="text-lg sm:text-xl font-semibold text-white">
                  {selectedItem ? "Edit Inventory Item" : "Add New Inventory Item"}
                </h3>
                <button
                  onClick={() => setModalOpen(false)}
                  className="absolute top-4 right-4 text-white"
                  title="Close"
                >
                  <FaTimes />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-4 sm:p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Item Name
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                    {errors.name && (
                      <p className="mt-1 text-xs text-red-600">{errors.name}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                    {errors.quantity && (
                      <p className="mt-1 text-xs text-red-600">{errors.quantity}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Unit
                    </label>
                    <select
                      value={formData.unit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    >
                      <option value="kg">Kilograms (kg)</option>
                      <option value="liters">Liters</option>
                      <option value="pieces">Pieces</option>
                      <option value="boxes">Boxes</option>
                      <option value="bags">Bags</option>
                    </select>
                    {errors.unit && (
                      <p className="mt-1 text-xs text-red-600">{errors.unit}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    >
                      <option value="harvest">Harvest</option>
                      <option value="resource">Resource</option>
                      <option value="final product">Final Product</option>
                    </select>
                    {errors.category && (
                      <p className="mt-1 text-xs text-red-600">{errors.category}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Supplier
                    </label>
                    <input
                      type="text"
                      value={formData.supplier}
                      onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                    {errors.supplier && (
                      <p className="mt-1 text-xs text-red-600">{errors.supplier}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reorder Level
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.reorderLevel}
                      onChange={(e) => setFormData({ ...formData, reorderLevel: e.target.value })}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                    {errors.reorderLevel && (
                      <p className="mt-1 text-xs text-red-600">{errors.reorderLevel}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Manufacture Date
                    </label>
                    <input
                      type="date"
                      value={formData.manufactureDate}
                      onChange={(e) => setFormData({ ...formData, manufactureDate: e.target.value })}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                    {errors.manufactureDate && (
                      <p className="mt-1 text-xs text-red-600">{errors.manufactureDate}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Expire Date
                    </label>
                    <input
                      type="date"
                      value={formData.expireDate}
                      onChange={(e) => setFormData({ ...formData, expireDate: e.target.value })}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                    {errors.expireDate && (
                      <p className="mt-1 text-xs text-red-600">{errors.expireDate}</p>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
                    rows="3"
                  ></textarea>
                  {errors.description && (
                    <p className="mt-1 text-xs text-red-600">{errors.description}</p>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end gap-2 mt-4">
                <button
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium shadow-sm hover:bg-gray-200 transition-all duration-200"
                >
                  Close
                </button>
                <button
                  onClick={handleSaveItem}
                  className="px-4 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg font-medium shadow-lg hover:shadow-xl hover:from-orange-600 hover:to-orange-700 transform hover:scale-105 transition-all duration-200"
                >
                  {isSubmitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4zm16 0a8 8 0 01-8 8v-8h8z"></path>
                      </svg>
                      Saving...
                    </span>
                  ) : (
                    "Save Item"
                  )}
                </button>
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
                        selectedBatch.status === 'processed' ? 'bg-orange-100 text-orange-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {selectedBatch.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Processing Information */}
                {selectedBatch.status === 'processed' && (
                  <div className="p-3 sm:p-4 bg-gradient-to-r from-green-50 to-orange-50 rounded-xl border border-orange-200">
                    <div className="flex items-center gap-2 mb-3">
                      <FaBox className="text-orange-600 text-sm flex-shrink-0" />
                      <p className="text-sm font-medium text-orange-800">Processing Information</p>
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

export default InventoryDashboard;

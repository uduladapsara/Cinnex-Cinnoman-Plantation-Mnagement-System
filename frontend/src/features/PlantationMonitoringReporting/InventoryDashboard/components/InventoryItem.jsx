import React from "react";
import { FaBox, FaEdit, FaTrash, FaExclamationTriangle, FaShoppingCart } from "react-icons/fa";

const InventoryItem = ({
  item,
  getStatusColor,
  getCategoryColor,
  handleEditItem,
  handleDeleteItem,
  handleAllocateToResponse
}) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-orange-100 hover:shadow-lg hover:border-orange-200 transition-all duration-200">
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
            <div className="space-y-2 mt-2">
              <div className="flex items-center gap-2">
                <FaExclamationTriangle className="text-yellow-500" />
                <span className="text-sm text-yellow-700">Reorder level: {item.reorderLevel} {item.unit}</span>
              </div>
              <div className="flex items-center gap-2">
                <FaShoppingCart className="text-orange-500" />
                <span className="text-sm text-orange-700">
                  Recommended order: {Math.max(0, parseFloat(item.reorderLevel) - parseFloat(item.quantity) + 5)} {item.unit} (includes 5-unit buffer)
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Description */}
        {item.description && (
          <p className="text-gray-700 mb-4 line-clamp-2 text-sm">{item.description}</p>
        )}

        {/* Manufacture and Expire Dates */}
        <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-blue-600 text-xs font-semibold">📅 Manufacture Date</span>
            </div>
            <div className="text-sm font-medium text-blue-800">
              {item.manufactureDate ? new Date(item.manufactureDate).toLocaleDateString() : 'Not specified'}
            </div>
          </div>
          <div className={`border rounded-lg p-3 ${item.expireDate && new Date(item.expireDate) < new Date() ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-xs font-semibold ${item.expireDate && new Date(item.expireDate) < new Date() ? 'text-red-600' : 'text-green-600'}`}>
                ⏰ Expire Date
              </span>
            </div>
            <div className={`text-sm font-medium ${item.expireDate && new Date(item.expireDate) < new Date() ? 'text-red-800' : 'text-green-800'}`}>
              {item.expireDate ? new Date(item.expireDate).toLocaleDateString() : 'Not specified'}
              {item.expireDate && new Date(item.expireDate) < new Date() && (
                <span className="ml-2 text-xs text-red-600 font-bold">(EXPIRED)</span>
              )}
            </div>
          </div>
        </div>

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
  );
};

export default InventoryItem;
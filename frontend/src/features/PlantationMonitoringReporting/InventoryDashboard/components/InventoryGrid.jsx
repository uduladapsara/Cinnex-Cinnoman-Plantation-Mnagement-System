import React from "react";
import { FaBox } from "react-icons/fa";
import InventoryItem from "./InventoryItem";

const InventoryGrid = ({
  filteredInventory,
  getStatusColor,
  getCategoryColor,
  handleEditItem,
  handleDeleteItem,
  handleAllocateToResponse
}) => {
  return (
    <>
      <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {filteredInventory.map((item) => (
          <InventoryItem
            key={item._id}
            item={item}
            getStatusColor={getStatusColor}
            getCategoryColor={getCategoryColor}
            handleEditItem={handleEditItem}
            handleDeleteItem={handleDeleteItem}
            handleAllocateToResponse={handleAllocateToResponse}
          />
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
    </>
  );
};

export default InventoryGrid;
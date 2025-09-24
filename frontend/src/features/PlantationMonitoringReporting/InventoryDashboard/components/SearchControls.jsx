import React from "react";
import { FaFilePdf, FaPlus, FaSearch } from "react-icons/fa";

const SearchControls = ({ search, setSearch, handleAddItem, handleReport }) => {
  return (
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
            onClick={handleReport}
            className="flex items-center justify-center gap-2 px-4 sm:px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl hover:from-orange-600 hover:to-orange-700 transform hover:scale-105 transition-all duration-200 text-sm sm:text-base"
          >
            <FaFilePdf className="flex-shrink-0" />
            <span>Report</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SearchControls;
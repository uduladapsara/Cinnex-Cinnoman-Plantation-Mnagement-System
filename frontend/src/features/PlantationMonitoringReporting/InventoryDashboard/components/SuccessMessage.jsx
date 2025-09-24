import React from "react";
import { FaCheckCircle } from "react-icons/fa";

const SuccessMessage = ({ message }) => {
  if (!message) return null;

  return (
    <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-orange-50 border border-orange-200 rounded-xl">
      <div className="flex items-center gap-3">
        <FaCheckCircle className="text-orange-600 text-lg sm:text-xl flex-shrink-0" />
        <p className="text-orange-800 font-medium text-sm sm:text-base">{message}</p>
      </div>
    </div>
  );
};

export default SuccessMessage;
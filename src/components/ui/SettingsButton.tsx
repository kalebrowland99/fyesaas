import React from 'react';
import { WrenchIcon } from 'lucide-react';
import { motion } from 'framer-motion';

interface SettingsButtonProps {
  onClick?: () => void;
}

const SettingsButton: React.FC<SettingsButtonProps> = ({ onClick }) => {
  return (
    <motion.div
      className="fixed bottom-6 right-6 z-40"
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
    >
      <button
        onClick={onClick}
        className="bg-white hover:bg-gray-100 text-gray-700 rounded-full p-3 shadow-lg flex items-center justify-center transition-colors duration-200"
        aria-label="Settings"
      >
        <WrenchIcon className="h-6 w-6" />
      </button>
    </motion.div>
  );
};

export default SettingsButton; 
import React from 'react';
import { motion } from 'framer-motion';
import Button from './Button'; // Assuming you have a common Button component
import { Info } from 'lucide-react';

interface FeatureComingSoonModalProps {
    isOpen: boolean;
    onClose?: () => void; // Optional close button, if needed
    title?: string;
    message?: string;
}

const FeatureComingSoonModal: React.FC<FeatureComingSoonModalProps> = ({
    isOpen,
    onClose,
    title = "Feature Coming Soon",
    message = "We're still working on this feature — it's coming soon!",
}) => {
    if (!isOpen) {
        return null;
    }

    return (
        <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
        // onClick={onClose} // Optional: close on backdrop click
        >
            <motion.div
                className="relative w-full max-w-md z-[110] overflow-hidden rounded-xl border border-gray-200 shadow-xl bg-white p-6 text-center"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ type: "spring", bounce: 0.3 }}
                onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside modal content
            >
                <div className="flex flex-col items-center">
                    <Info className="w-16 h-16 text-blue-500 mb-4" />
                    <h2 className="text-2xl font-semibold text-gray-800 mb-3">{title}</h2>
                    <p className="text-gray-600 mb-6">{message}</p>
                    {onClose && (
                        <Button onClick={onClose} variant="primary" size="lg">
                            Got it!
                        </Button>
                    )}
                </div>
            </motion.div>
        </motion.div>
    );
};

export default FeatureComingSoonModal; 
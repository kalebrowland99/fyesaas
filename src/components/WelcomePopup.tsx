import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

interface WelcomePopupProps {
    isOpen: boolean;
    onClose: () => void;
}

const WelcomePopup: React.FC<WelcomePopupProps> = ({ isOpen, onClose }) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
                    onClick={onClose} // Optional: close on backdrop click
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.9, opacity: 0 }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        className="relative bg-white p-8 rounded-xl shadow-2xl max-w-lg w-full text-gray-800"
                        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside the modal
                    >
                        <button
                            onClick={onClose}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
                            aria-label="Close"
                        >
                            <X size={24} />
                        </button>

                        <h2 className="text-3xl font-bold text-center mb-6 text-black">
                            Thanks for joining Gummybook!
                        </h2>

                        <div className="space-y-4 text-base leading-relaxed">
                            <p>
                                You now have access to all our core features—everything you need to run your business smoothly.
                                We'll continue rolling out new tools just like the top competitor CRMs, but our priority is giving
                                you the essentials at the most affordable price on the market.
                            </p>
                            <p>
                                Because you joined early, you've locked in our <strong className="font-semibold">forever price of just $25/month</strong>—congrats!
                                Every new feature we release will be included in your plan at no extra cost.
                            </p>
                            <p>
                                If you spot any bugs or issues, just click the bug icon in the bottom-right corner to report them.
                                We appreciate your patience and support as we keep building.
                            </p>
                            <p className="font-semibold text-center mt-6">
                                Let's grow together!
                            </p>
                        </div>

                        <button
                            onClick={onClose}
                            className="mt-8 w-full py-3 bg-black text-white rounded-lg font-medium hover:bg-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
                        >
                            Get Started
                        </button>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default WelcomePopup; 
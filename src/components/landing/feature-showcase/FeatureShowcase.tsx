import React, { useState, useEffect, useRef } from "react";
import { motion, useInView } from "framer-motion";

interface FeatureShowcaseProps {
  className?: string;
}

interface FeatureSection {
  title: string;
  description: string;
  image: string;
}

// Use local images instead of external placeholders
const featureSections: FeatureSection[] = [
  {
    title: "Send invoices",
    description: "Create invoices that get you paid on time.",
    image: "/images/features/send-invoices.svg", 
  },
  {
    title: "Sign contracts",
    description: "Let clients eSign online—from any device.",
    image: "/images/features/send-contracts.svg",
  },
  {
    title: "Collect payments",
    description: "Accept credit cards, and bank transfers.",
    image: "/images/features/collect-payments.svg",
  },
  {
    title: "Schedule meetings",
    description: "Share availability and confirm client meetings.",
    image: "/images/features/schedule.svg",
  },
];

const FeatureShowcase: React.FC<FeatureShowcaseProps> = ({ className = "" }) => {
  const [currentFeatureIndex, setCurrentFeatureIndex] = useState(0);
  const [isHovering, setIsHovering] = useState(false);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: false, amount: 0.2 });

  // Increase interval to reduce unnecessary re-renders
  useEffect(() => {
    if (isHovering) return; // Don't set up timer if hovering

    const timer = setInterval(() => {
      setCurrentFeatureIndex((prev) => (prev + 1) % featureSections.length);
    }, 5000); // Increased from 3000 to 5000

    return () => clearInterval(timer);
  }, [isHovering]);

  return (
    <section 
      ref={containerRef}
      className={`py-24 bg-white ${className}`}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-16">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl font-bold tracking-tight text-gray-900 mb-4"
          >
            Everything you need to run your business
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-xl text-gray-500 max-w-2xl mx-auto"
          >
            Manage clients, get paid, and grow your business—all in one place.
          </motion.p>
        </div>

        <div className="flex flex-col lg:flex-row items-center gap-12">
          {/* Feature navigation */}
          <div className="w-full lg:w-1/3">
            <div 
              className="space-y-3 relative"
              onMouseEnter={() => setIsHovering(true)}
              onMouseLeave={() => setIsHovering(false)}
            >
              {featureSections.map((feature, index) => (
                <motion.button
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={isInView ? { opacity: 1, x: 0 } : {}}
                  transition={{ duration: 0.5, delay: 0.1 * index }}
                  className={`block text-left w-full px-6 py-4 rounded-lg transition-colors relative min-h-[80px] ${
                    currentFeatureIndex === index
                      ? "bg-blue-100 border-l-4 border-blue-500"
                      : hoverIndex === index
                      ? "bg-gray-100"
                      : "hover:bg-gray-100"
                  }`}
                  onClick={() => setCurrentFeatureIndex(index)}
                  onMouseEnter={() => setHoverIndex(index)}
                  onMouseLeave={() => setHoverIndex(null)}
                >
                  <div className="flex h-full">
                    <div className="flex-1 pr-4">
                      <h3 className={`font-semibold ${
                        currentFeatureIndex === index ? "text-blue-700" : "text-gray-800"
                      }`}>
                        {feature.title}
                      </h3>
                      <p className="text-gray-500 mt-1 text-sm line-clamp-2">
                        {feature.description}
                      </p>
                    </div>
                    <div className="w-4 h-full flex items-center justify-center flex-shrink-0">
                      {currentFeatureIndex === index && (
                        <motion.div 
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: "spring", stiffness: 300, damping: 20 }}
                          className="w-2 h-2 rounded-full bg-blue-500"
                        />
                      )}
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Feature display */}
          <div className="w-full lg:w-2/3">
            <div className="bg-white rounded-xl shadow-xl p-3 overflow-hidden relative" style={{ minHeight: '400px' }}>
              {featureSections.map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ 
                    opacity: currentFeatureIndex === index ? 1 : 0,
                    scale: currentFeatureIndex === index ? 1 : 0.95,
                  }}
                  transition={{ duration: 0.4 }}
                  className="rounded-lg overflow-hidden flex justify-center items-center bg-transparent"
                  style={{ 
                    position: 'absolute', 
                    top: '12px', 
                    left: '12px', 
                    right: '12px',
                    display: currentFeatureIndex === index ? 'flex' : 'none',
                    minHeight: '376px'
                  }}
                >
                  <img 
                    src={feature.image} 
                    alt={feature.title} 
                    className="max-w-[350px] lg:max-w-[550px] mx-auto h-auto rounded-lg" 
                  />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FeatureShowcase; 
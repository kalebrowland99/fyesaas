import React, { useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import Spinner from "../../common/Spinner";

interface CtaSectionProps {
  className?: string;
  onCtaClick?: () => Promise<void> | void;
}

const CtaSection: React.FC<CtaSectionProps> = ({ 
  className = "", 
  onCtaClick = () => Promise.resolve() 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: false, amount: 0.3 });
  const [isLoading, setIsLoading] = useState(false);

  const handleClick = async () => {
    if (onCtaClick) {
      setIsLoading(true);
      try {
        await onCtaClick();
      } catch (error) {
        console.error("CTA click error:", error);
        // Optionally, handle error display here
      } finally {
        setIsLoading(false);
      }
    }
    window.location.href = "/signup";
  };

  return (
    <section
      ref={containerRef}
      className={`py-24 bg-gradient-to-br from-purple-700 to-indigo-800 overflow-hidden ${className}`}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 relative">
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-72 h-72 bg-white opacity-10 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-400 opacity-20 rounded-full translate-x-1/3 translate-y-1/3 blur-3xl"></div>
        
        <div className="relative z-10 flex flex-col items-center text-center">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5 }}
            className="text-4xl md:text-5xl font-bold tracking-tight text-white mb-6 max-w-3xl"
          >
            Ready to streamline your business and delight your clients?
          </motion.h2>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-xl text-purple-100 mb-10 max-w-2xl"
          >
            Join hundreds of businesses that use ChatMRR to manage their clients, 
            get paid faster, and grow their business—all in one place.
          </motion.p>
          
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-center">
            <motion.button
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.2 }}
              className={`cta-button px-8 py-4 bg-white text-purple-700 rounded-full font-bold text-lg shadow-lg hover:shadow-xl transition-all hover:bg-gray-50 hover:transform hover:scale-105 flex items-center justify-center min-w-[200px] min-h-[56px] ${isLoading ? 'opacity-80' : ''}`}
              onClick={handleClick}
              disabled={isLoading}
            >
              {isLoading ? (
                "Processing..."
              ) : (
                "Try it out ✨"
              )}
            </motion.button>
            
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex items-center text-white"
            >
              <span className="mr-3 text-purple-200">No techy experience required</span>
              <svg className="h-5 w-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </motion.div>
          </div>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-16 grid grid-cols-3 gap-8 text-center"
          >
            {[
              { label: "Setup Time", value: "5 Minutes" },
              { label: "Customer Support", value: "24/7" },
              { label: "Cancel Anytime", value: "No Lock-in" }
            ].map((stat, index) => (
              <div key={index} className="text-white">
                <div className="text-2xl md:text-3xl font-bold">{stat.value}</div>
                <div className="text-sm text-purple-200 mt-1">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
        
        {/* Testimonial snippet at the bottom */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-16 bg-white bg-opacity-10 p-6 rounded-xl max-w-3xl mx-auto text-center border border-white border-opacity-20"
        >
          <div className="flex justify-center mb-4">
            {[...Array(5)].map((_, i) => (
              <svg key={i} className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            ))}
          </div>
          <p className="text-white italic mb-4">
            "Since implementing ChatMRR, we've increased our client retention by 40% and 
            decreased our admin time by 60%. It's been a game-changer for our business."
          </p>
          <div className="flex items-center justify-center">
            <img 
              src="https://api.dicebear.com/7.x/personas/jpg?seed=sophie&backgroundColor=b6e3f4" 
              alt="Sophie Chen" 
              className="w-10 h-10 rounded-full mr-3 border-2 border-purple-300" 
              loading="lazy"
            />
            <div className="text-left">
              <div className="text-white font-semibold">Jackie Villarial</div>
              <div className="text-purple-200 text-sm">Founder, Villarial Design Studio</div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default CtaSection; 
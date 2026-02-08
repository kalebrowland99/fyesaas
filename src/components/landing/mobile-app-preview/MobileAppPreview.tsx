import React, { useRef, useState, useEffect } from "react";
import { motion, useInView } from "framer-motion";

interface MobileAppPreviewProps {
  className?: string;
}

const MobileAppPreview: React.FC<MobileAppPreviewProps> = ({ className = "" }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: false, amount: 0.3 });
  
  // Add image preloading state
  const [appScreenshotLoaded, setAppScreenshotLoaded] = useState(false);
  
  // Preload the app screenshot
  useEffect(() => {
    const img = new Image();
    img.src = "/images/app-screenshot.webp";
    img.onload = () => setAppScreenshotLoaded(true);
    img.onerror = () => setAppScreenshotLoaded(true); // Still show UI even if image fails
    
    // Fallback timeout after 2 seconds
    const timeout = setTimeout(() => setAppScreenshotLoaded(true), 2000);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <section
      ref={containerRef}
      className={`py-12 sm:py-24 bg-white overflow-hidden ${className}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="lg:grid lg:grid-cols-12 lg:gap-12 items-center">
          
          {/* Right side - Mobile app preview */}
          <div className="lg:col-span-7 relative mb-12 lg:mb-0">
            <div className="flex justify-center relative z-10">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="relative"
                style={{ 
                  opacity: appScreenshotLoaded ? 1 : 0,
                  transition: "opacity 0.5s ease-in-out"
                }}
              >
                {/* Phone frame */}
                <div className="relative shadow-xl rounded-[40px] overflow-hidden border-8 border-black w-[230px] sm:w-[270px] h-[460px] sm:h-[540px] bg-white">
                  {/* App screenshot */}
                  <img 
                    src="/images/app-screenshot.webp" 
                    alt="ChatMRR mobile app" 
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  
                  {/* Phone elements */}
                  <div className="absolute top-0 left-0 right-0 h-6 bg-black flex justify-center items-end pb-0.5">
                    <div className="w-20 h-4 bg-black rounded-b-lg"></div>
                  </div>
                  <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-16 h-1 bg-gray-700 rounded-full"></div>

                  {/* Static notifications inside the phone */}
                  <div className="absolute top-0 left-0 right-0 h-full flex flex-col justify-center gap-6 px-4">
                    <div className="bg-purple-100 rounded-xl p-3 shadow-sm">
                      <div className="flex items-center gap-2">
                        <div className="h-10 w-10 bg-purple-600 rounded-full flex items-center justify-center">
                          <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                        </div>
                        <div>
                          <div className="text-sm font-semibold">New Client</div>
                          <div className="text-xs text-gray-500">Just added</div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-green-100 rounded-xl p-3 shadow-sm">
                      <div className="flex items-center gap-2">
                        <div className="h-10 w-10 bg-green-600 rounded-full flex items-center justify-center">
                          <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <div>
                          <div className="text-sm font-semibold">Payment Received</div>
                          <div className="text-xs text-gray-500">$1,250.00</div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-blue-100 rounded-xl p-3 shadow-sm">
                      <div className="flex items-center gap-2">
                        <div className="h-10 w-10 bg-blue-600 rounded-full flex items-center justify-center">
                          <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <div>
                          <div className="text-sm font-semibold">New Appointment</div>
                          <div className="text-xs text-gray-500">3:00pm Tomorrow</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
            
            {/* Background decoration */}
            <div className="absolute -z-10 top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-br from-purple-100 to-indigo-100 rounded-full opacity-70 blur-3xl"></div>
          </div>

          {/* Left side - Text content */}
          <div className="lg:col-span-5">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={isInView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-gray-900 mb-4 sm:mb-6">
                Take your business anywhere with our mobile app
              </h2>
              <p className="text-base sm:text-lg lg:text-xl text-gray-500 mb-6 sm:mb-8">
                The ChatMRR mobile app lets you stay connected with clients, 
                manage your schedule, and keep your business running smoothly—no 
                matter where you are (coming soon).
              </p>
              
              <div className="space-y-3 sm:space-y-4">
                {/* App features list */}
                {[
                  "Send invoices and get paid on the go",
                  "Schedule appointments with real-time calendar sync",
                  "Respond to client inquiries instantly",
                  "Access client information and files anytime",
                  "Track time and expenses while mobile"
                ].map((feature, index) => (
                  <motion.div 
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.4, delay: 0.2 + (index * 0.1) }}
                    className="flex items-start"
                  >
                    <svg className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600 mt-0.5 mr-2 sm:mr-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-base sm:text-lg text-gray-600">{feature}</span>
                  </motion.div>
                ))}
              </div>
              
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: 0.5 }}
                className="flex flex-wrap gap-3 sm:gap-4 mt-6 sm:mt-8"
              >
                <a href="#" className="transition-transform hover:scale-105">
                  <img 
                    src="https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg" 
                    alt="Download on the App Store" 
                    className="h-10 sm:h-12"
                    loading="lazy" 
                  />
                </a>
                <a href="#" className="transition-transform hover:scale-105">
                  <img 
                    src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" 
                    alt="Get it on Google Play" 
                    className="h-10 sm:h-12"
                    loading="lazy" 
                  />
                </a>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MobileAppPreview; 
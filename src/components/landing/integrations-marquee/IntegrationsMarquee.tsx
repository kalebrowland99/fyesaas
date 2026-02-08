import React, { useEffect, useRef, useState } from "react";
import { motion, useAnimation, useInView } from "framer-motion";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

interface IntegrationsMarqueeProps {
  className?: string;
}

interface Integration {
  name: string;
  // Change logo type back to string path
  logo: string;
  category: string;
}

// Only use logos that we have in the public/logos directory
const integrations: Integration[] = [
  {
    name: "Google Contacts",
    logo: "/logos/google-contacts.svg",
    category: "Client management",
  },
  { name: "Meta", logo: "/logos/meta.svg", category: "Marketing" },
  { name: "QuickBooks", logo: "/logos/quickbooks.svg", category: "Accounting" },
  { name: "Zoom", logo: "/logos/zoom.svg", category: "Communication" },
  { name: "Zapier", logo: "/logos/zapier.svg", category: "Automation" },
  { name: "Calendly", logo: "/logos/calendly.svg", category: "Scheduling" },
  {
    name: "Google Calendar",
    logo: "/logos/google-calendar.svg",
    category: "Calendar",
  },
  // Use the public paths again
  { name: "Chrome", logo: "/logos/chrome.svg", category: "Browser extension" },
  { name: "Gmail", logo: "/logos/gmail.svg", category: "Email" },
  { name: "Flodesk", logo: "/logos/flodesk.svg", category: "Email marketing" },
];

// Create duplicate arrays for infinite scrolling effect - ensure we have enough items
const topRowIntegrations = [...integrations.slice(0, 5), ...integrations.slice(0, 5)];
const bottomRowIntegrations = [...integrations.slice(5), ...integrations.slice(5)];

const IntegrationsMarquee: React.FC<IntegrationsMarqueeProps> = ({ className = "" }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: false, amount: 0.2 });

  const topRowControls = useAnimation();
  const bottomRowControls = useAnimation();

  // New preloading state to prevent showing spinners
  // Revert to preloading images explicitly here
  const [imagesLoaded, setImagesLoaded] = useState(false);

  // Preload all logo images when component mounts
  useEffect(() => {
    const allLogos = [...integrations.map(integration => integration.logo)];
    let loadedCount = 0;
    const totalImages = allLogos.length;

    // Skip preloading if we've already loaded images or running in SSR
    if (typeof window === 'undefined' || imagesLoaded) {
      return;
    }

    const maxWaitTimeout = setTimeout(() => {
      setImagesLoaded(true);
    }, 2000);

    allLogos.forEach(logoSrc => {
      const img = new Image();
      img.src = logoSrc;

      const handleLoad = () => {
        loadedCount++;
        if (loadedCount === totalImages) {
          clearTimeout(maxWaitTimeout);
          setImagesLoaded(true);
        }
      };

      img.onload = handleLoad;
      img.onerror = handleLoad; // Count errors as "loaded" to avoid blocking the UI
    });

    return () => {
      clearTimeout(maxWaitTimeout);
    };
  }, [integrations, imagesLoaded]); // Added dependencies

  // Start animations when component mounts or when unpaused
  useEffect(() => {
    if (!imagesLoaded) return; // Wait for images to be loaded

    topRowControls.start({
      x: "-50%",
      transition: {
        duration: 20,
        ease: "linear",
        repeat: Infinity,
        repeatType: "loop",
      },
    });

    bottomRowControls.start({
      x: "0%",
      transition: {
        duration: 20,
        ease: "linear",
        repeat: Infinity,
        repeatType: "loop",
      },
    });
  }, [imagesLoaded, topRowControls, bottomRowControls]);

  return (
    <section
      id="integrations"
      ref={containerRef}
      className={`pt-12 sm:pt-16 pb-24 bg-gray-50 overflow-hidden ${className}`}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-16">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5 }}
            className="text-4xl font-bold tracking-tight text-gray-900 mb-4"
          >
            Integrates with your favorite tools
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-xl text-gray-500 max-w-2xl mx-auto"
          >
            Connect ChatMRR with the apps you already use to streamline your workflow.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-8"
          >
            <a 
              href="/signup" 
              className="cta-button bg-[#6B46FF] text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl text-[16px] sm:text-xl font-semibold hover:bg-[#5B3AE8] transition-all shadow-lg shadow-[#6B46FF]/20 inline-block"
            >
              Try it out <ArrowRight className="ml-2 h-4 w-4 inline" />
            </a>
          </motion.div>
        </div>

        <div
          className="relative mt-10"
        >
          {/* Top row - moving left */}
          <div className="overflow-hidden mb-8 w-full">
            <motion.div
              className="flex whitespace-nowrap"
              initial={{ x: "0%" }}
              animate={topRowControls}
              style={{
                width: "fit-content",
                display: "flex",
                opacity: imagesLoaded ? 1 : 0,
                transition: "opacity 0.5s ease-in-out"
              }}
            >
              {topRowIntegrations.map((integration, index) => (
                <div
                  key={`${integration.name}-${index}`}
                  className="inline-flex flex-col items-center mx-4 w-24 sm:mx-8 sm:w-32"
                >
                  <div className="bg-white h-16 w-16 sm:h-20 sm:w-20 rounded-full shadow-sm flex items-center justify-center p-3 sm:p-4 mb-2">
                    {/* Render the logo as an img tag */}
                    <img
                      src={integration.logo}
                      alt={integration.name}
                      className="max-h-16 max-w-16"
                      loading="lazy"
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-700">{integration.name}</span>
                  <span className="text-xs text-gray-500">{integration.category}</span>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Bottom row - moving right */}
          <div className="overflow-hidden w-full">
            <motion.div
              className="flex whitespace-nowrap"
              initial={{ x: "-50%" }}
              animate={bottomRowControls}
              style={{
                width: "fit-content",
                display: "flex",
                opacity: imagesLoaded ? 1 : 0,
                transition: "opacity 0.5s ease-in-out"
              }}
            >
              {bottomRowIntegrations.map((integration, index) => (
                <div
                  key={`${integration.name}-${index}`}
                  className="inline-flex flex-col items-center mx-4 w-24 sm:mx-8 sm:w-32"
                >
                  <div className="bg-white h-16 w-16 sm:h-20 sm:w-20 rounded-full shadow-sm flex items-center justify-center p-3 sm:p-4 mb-2">
                    {/* Render the logo as an img tag */}
                    <img
                      src={integration.logo}
                      alt={integration.name}
                      className="max-h-16 max-w-16"
                      loading="lazy"
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-700">{integration.name}</span>
                  <span className="text-xs text-gray-500">{integration.category}</span>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Gradient overlays for smooth edges */}
          <div className="absolute top-0 left-0 bottom-0 w-16 bg-gradient-to-r from-gray-50 to-transparent z-10"></div>
          <div className="absolute top-0 right-0 bottom-0 w-16 bg-gradient-to-l from-gray-50 to-transparent z-10"></div>
        </div>
      </div>
    </section>
  );
};

export default IntegrationsMarquee; 
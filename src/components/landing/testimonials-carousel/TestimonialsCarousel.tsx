import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useInView } from "framer-motion";

interface TestimonialsCarouselProps {
  className?: string;
}

interface Testimonial {
  name: string;
  company: string;
  role: string;
  quote: string;
  image: string;
}

// Use local images instead of external API calls
const testimonials: Testimonial[] = [
  {
    name: "Jordan Lee",
    company: "PixelCraft Studios",
    role: "Web Designer",
    quote: "ChatMRR has made booking clients a breeze.",
    image: "/images/testimonials/profile.svg",
  },
  {
    name: "Morgan Rivera",
    company: "Social Spark Media",
    role: "Social Media Manager",
    quote: "ChatMRR has truly helped to streamline my services.",
    image: "/images/testimonials/profile.svg",
  },
  {
    name: "Taylor Brooks",
    company: "Bold Maven Media",
    role: "Web Designer",
    quote: "ChatMRR's customer service is amazing.",
    image: "/images/testimonials/profile.svg",
  },
  {
    name: "Casey Nguyen",
    company: "FrameWave Productions",
    role: "Cinematographer",
    quote: "Our clients always compliment our billing system.",
    image: "/images/testimonials/profile.svg",
  },
  {
    name: "Riley Bennett",
    company: "Eventful Moments Co.",
    role: "Event Rental Business Owner",
    quote: "My clients love how simple it is to use.",
    image: "/images/testimonials/profile.svg",
  },
];

const TestimonialsCarousel: React.FC<TestimonialsCarouselProps> = ({ className = "" }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: false, amount: 0.3 });
  
  // Add image preloading state
  const [imagesLoaded, setImagesLoaded] = useState(false);
  
  // Preload testimonial images
  useEffect(() => {
    let loadedCount = 0;
    const totalImages = testimonials.length;
    
    testimonials.forEach(testimonial => {
      const img = new Image();
      img.src = testimonial.image;
      img.onload = () => {
        loadedCount++;
        if (loadedCount === totalImages) {
          setImagesLoaded(true);
        }
      };
      img.onerror = () => {
        loadedCount++;
        if (loadedCount === totalImages) {
          setImagesLoaded(true);
        }
      };
    });
    
    // Fallback timeout
    const timeout = setTimeout(() => setImagesLoaded(true), 2000);
    return () => clearTimeout(timeout);
  }, []);
  
  // Increase rotation interval to reduce network activity and re-renders
  useEffect(() => {
    if (!isInView || isPaused) return;
    
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % testimonials.length);
    }, 5000); // Increased from 2000ms to 5000ms
    
    return () => clearInterval(timer);
  }, [isInView, isPaused]);

  // Don't show content until images are loaded
  const contentOpacity = imagesLoaded ? 1 : 0;

  return (
    <section 
      ref={containerRef}
      className={`py-12 sm:py-24 bg-white ${className}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-16">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5 }}
            className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-gray-900 mb-2 sm:mb-4"
          >
            Loved by thousands of businesses
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-base sm:text-lg md:text-xl text-gray-500 max-w-2xl mx-auto"
          >
            See what our customers have to say about ChatMRR
          </motion.p>
        </div>
        
        <div className="relative max-w-3xl mx-auto">
          {/* Testimonial cards carousel */}
          <div className="relative h-[300px] sm:h-[320px] overflow-hidden" style={{ opacity: contentOpacity, transition: "opacity 0.5s ease-in-out" }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={currentIndex}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4, ease: "easeInOut" }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <div className="bg-white rounded-xl shadow-lg p-4 sm:p-8 max-w-2xl mx-auto">
                  <div className="flex flex-col items-center text-center">
                    <div className="mb-4 sm:mb-6">
                      <img 
                        src={testimonials[currentIndex].image} 
                        alt={testimonials[currentIndex].name}
                        className="w-20 h-20 sm:w-28 sm:h-28 rounded-full object-cover mx-auto"
                        loading="lazy"
                      />
                    </div>
                    <div className="flex mb-3 sm:mb-4">
                      {[...Array(5)].map((_, i) => (
                        <svg key={i} className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      ))}
                    </div>
                    <p className="text-lg sm:text-xl italic text-gray-700 mb-4 sm:mb-6">"{testimonials[currentIndex].quote}"</p>
                    <div>
                      <h4 className="font-semibold text-gray-900">{testimonials[currentIndex].name}</h4>
                      <p className="text-xs sm:text-sm text-gray-500">
                        {testimonials[currentIndex].role} at {testimonials[currentIndex].company}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
          
          {/* Navigation dots */}
          <div className="flex justify-center gap-1.5 mt-6 sm:mt-8">
            {testimonials.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className="p-1 focus:outline-none"
                aria-label={`Go to testimonial ${index + 1}`}
              >
                <div
                  className={`w-2.5 h-2.5 rounded-full ${
                    currentIndex === index ? "bg-purple-500" : "bg-gray-200"
                  }`}
              />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default TestimonialsCarousel; 
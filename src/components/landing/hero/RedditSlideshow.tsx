import React, { useState, useEffect, useRef } from 'react';
import { motion, useAnimation, useInView } from 'framer-motion';

const RedditSlideshow: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: false, amount: 0.2 });
  
  const slideControls = useAnimation();
  const [imagesLoaded, setImagesLoaded] = useState(false);
  
  // Create duplicate array for infinite scrolling effect
  const images = [1, 2, 3, 4, 5, 6, 7, 1, 2, 3, 4, 5, 6, 7];
  
  // Preload all images when component mounts
  useEffect(() => {
    let loadedCount = 0;
    const totalImages = 7; // Total unique images
    
    for (let i = 1; i <= totalImages; i++) {
      const img = new Image();
      img.src = `/images/subreddit/subreddit${i}.svg`;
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
    }
    
    // Set loaded after a timeout as a fallback
    const timeout = setTimeout(() => setImagesLoaded(true), 2000);
    return () => clearTimeout(timeout);
  }, []);
  
  // Start animation when component mounts
  useEffect(() => {
    if (!isInView) return;
    
    slideControls.start({
      x: "-50%",
      transition: {
        duration: 30,
        ease: "linear",
        repeat: Infinity,
        repeatType: "loop",
      },
    });
  }, [isInView, slideControls]);

  return (
    <div 
      ref={containerRef}
      className="relative -mx-4 sm:-mx-8"
    >
      {/* Single row of images */}
      <div className="overflow-hidden w-full">
        <motion.div 
          className="flex whitespace-nowrap"
          initial={{ x: "0%" }}
          animate={slideControls}
          style={{ 
            width: "fit-content",
            display: "flex",
            opacity: imagesLoaded ? 1 : 0,
            transition: "opacity 0.5s ease-in-out"
          }}
        >
          {images.map((imageNum, index) => (
            <div 
              key={`image-${imageNum}-${index}`} 
              className="inline-block mx-4"
            >
              <img
                src={`/images/subreddit/subreddit${imageNum}.svg`}
                alt={`Reddit screenshot ${imageNum}`}
                className="h-[65px] w-auto rounded-lg"
                style={{
                  objectFit: 'cover',
                  maxWidth: 'none'
                }}
                loading="lazy"
              />
            </div>
          ))}
        </motion.div>
      </div>
      
      {/* Gradient overlays for smooth edges */}
      <div className="absolute top-0 left-0 bottom-0 w-24 bg-gradient-to-r from-white to-transparent z-10"></div>
      <div className="absolute top-0 right-0 bottom-0 w-24 bg-gradient-to-l from-white to-transparent z-10"></div>
    </div>
  );
};

export default RedditSlideshow; 
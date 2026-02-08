import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface DinosaurPeekProps {
  onGameToggle: (isGameActive: boolean) => void;
  isGameActive: boolean;
  isTourActive?: boolean;
}

const DinosaurPeek: React.FC<DinosaurPeekProps> = ({ onGameToggle, isGameActive, isTourActive = false }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isTourActive) {
      // During tour, keep Carl visible (peaked)
      setIsVisible(true);
      return;
    }

    if (!isGameActive) {
      // Normal peek behavior when not in tour and not in game
      setTimeout(() => {
        setIsVisible(true);
      }, 1000);
      
      const interval = setInterval(() => {
        setIsVisible((prev) => !prev);
      }, 5000);
      
      return () => clearInterval(interval);
    } else {
      // Hide during game
      setIsVisible(false);
    }
  }, [isGameActive, isTourActive]);

  const handleDinoClick = () => {
    // Don't allow clicking during tour
    if (isTourActive) return;
    
    onGameToggle(!isGameActive);
    setIsVisible(false);
  };

  return (
    <motion.div
      className="dino-game absolute w-8 left-2/3 transform -translate-x-1/2 bottom-0 z-10 cursor-pointer"
      initial={{ y: 40 }}
      animate={{ y: isVisible ? 15 : 40 }}
      transition={{ duration: 0.7, ease: "easeInOut" }}
      onClick={handleDinoClick}
    >
      <img 
        src="./images/dino.png" 
        alt="Dinosaur peeking" 
        className="w-full h-auto"
      />
    </motion.div>
  );
};

export default DinosaurPeek; 
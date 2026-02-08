import React, { useRef, useState, useEffect } from "react";
import { 
  motion, 
  useScroll, 
  useTransform, 
  useSpring, 
  useMotionValueEvent 
} from "framer-motion";
import { stats } from "../data/stats";
import { ArrowRight } from "lucide-react";

interface StatsSectionProps {
  className?: string;
}

const StatsSection: React.FC<StatsSectionProps> = ({ className = "" }) => {
  const statsRef = useRef<HTMLDivElement>(null);
  const [scrollYProgress, setScrollYProgress] = useState(0);
  
  const { scrollYProgress: scrollProgress } = useScroll({
    target: statsRef,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollProgress, {
    stiffness: 200,
    damping: 40,
    restDelta: 0.001,
  });

  useMotionValueEvent(smoothProgress, "change", (latest) => {
    setScrollYProgress(latest);
  });

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setScrollYProgress(1);
          }
        });
      },
      {
        threshold: 0.2,
      }
    );

    if (statsRef.current) {
      observer.observe(statsRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div className={`px-4 sm:px-8 max-w-[1280px] mx-auto -mt-8 sm:-mt-12 ${className}`}>
      {/* Stats Section */}
      <div 
        ref={statsRef} 
        className="grid grid-cols-1 sm:grid-cols-3 gap-12 sm:gap-8"
      >
        {stats.map((stat, index) => {
          const highlightProgress = useTransform(
            smoothProgress,
            [0.05 + index * 0.1, 0.2 + index * 0.1],
            [0, 1]
          );

          return (
            <div key={index} className="text-center relative py-6">
              <div className="text-[32px] mb-3">{stat.emoji}</div>
              <motion.div className="text-[30px] sm:text-[36px] font-bold mb-2 tracking-tight relative inline-block">
                <span className="relative z-10">{stat.number}</span>
                <motion.div
                  className="absolute inset-0 bg-[#FFEB3B] opacity-60 mix-blend-multiply"
                  style={{
                    scaleX: highlightProgress,
                    originX: 0,
                    height: "100%",
                    transform: "skew(-12deg) rotate(-2deg)",
                    borderRadius: "3px",
                    top: "5%",
                    left: "-2%",
                    right: "-2%",
                    width: "104%",
                  }}
                  transition={{
                    ease: [0.4, 0, 0.2, 1],
                    duration: 0.3,
                  }}
                />
              </motion.div>
              <div className="text-[13px] sm:text-[15px] text-gray-600 font-normal max-w-[250px] mx-auto">
                {stat.description}
              </div>
            </div>
          );
        })}
      </div>

      <div className="text-center mt-12">
        <a 
          href="/signup" 
          className="cta-button bg-[#6B46FF] text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl text-[16px] sm:text-xl font-semibold hover:bg-[#5B3AE8] transition-all shadow-lg shadow-[#6B46FF]/20 inline-block"
        >
          Try it out <ArrowRight className="ml-2 h-4 w-4 inline" />
        </a>
      </div>
    </div>
  );
};

export default StatsSection; 
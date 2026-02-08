import React, { useState } from "react";
import { features, FeatureCard } from "../data/features";
import confetti from "canvas-confetti";

interface FeaturesGridProps {
  className?: string;
}

const FeaturesGrid: React.FC<FeaturesGridProps> = ({ className = "" }) => {
  const [selectedFeatures, setSelectedFeatures] = useState<number[]>([]);

  const triggerConfetti = () => {
    const button = document.querySelector(".cta-button");
    if (!button) return;

    const rect = button.getBoundingClientRect();
    const x = (rect.left + rect.width / 2) / window.innerWidth;
    const y = (rect.top + rect.height / 2) / window.innerHeight;

    // Center burst
    confetti({
      particleCount: 15,
      spread: 120,
      origin: { x, y: y + 0.05 },
      colors: [
        "#FF5733",
        "#33FF57",
        "#3357FF",
        "#FF33F5",
        "#FFD700",
        "#6B46FF",
      ],
      ticks: 130,
      disableForReducedMotion: true,
      scalar: 0.6,
      gravity: 0.65,
      decay: 0.87,
      startVelocity: 20,
    });

    // Left side burst
    confetti({
      particleCount: 12,
      angle: 60,
      spread: 70,
      origin: { x: x - 0.03, y: y + 0.05 },
      colors: [
        "#FF5733",
        "#33FF57",
        "#3357FF",
        "#FF33F5",
        "#FFD700",
        "#6B46FF",
      ],
      ticks: 130,
      disableForReducedMotion: true,
      scalar: 0.6,
      gravity: 0.65,
      decay: 0.87,
      startVelocity: 20,
    });

    // Right side burst
    confetti({
      particleCount: 12,
      angle: 120,
      spread: 70,
      origin: { x: x + 0.03, y: y + 0.05 },
      colors: [
        "#FF5733",
        "#33FF57",
        "#3357FF",
        "#FF33F5",
        "#FFD700",
        "#6B46FF",
      ],
      ticks: 130,
      disableForReducedMotion: true,
      scalar: 0.6,
      gravity: 0.65,
      decay: 0.87,
      startVelocity: 20,
    });

    // Bottom burst
    confetti({
      particleCount: 10,
      angle: 90,
      spread: 60,
      origin: { x, y: y + 0.07 },
      colors: [
        "#FF5733",
        "#33FF57",
        "#3357FF",
        "#FF33F5",
        "#FFD700",
        "#6B46FF",
      ],
      ticks: 130,
      disableForReducedMotion: true,
      scalar: 0.6,
      gravity: 0.65,
      decay: 0.87,
      startVelocity: 20,
    });
  };

  const toggleFeature = (index: number) => {
    if (selectedFeatures.includes(index)) {
      setSelectedFeatures(selectedFeatures.filter((i) => i !== index));
    } else {
      setSelectedFeatures([...selectedFeatures, index]);
      triggerConfetti();
    }
  };

  return (
    <>
      <style>
        {`
          @media (max-height: 710px) {
            .features-grid {
              gap: 0.25rem !important;
            }
            .feature-box {
              padding: 0.375rem !important;
              border-radius: 0.5rem !important;
            }
            .feature-icon {
              margin-bottom: 0.25rem !important;
            }
            .feature-text {
              font-size: 9px !important;
              line-height: 1.2 !important;
            }
          }
          @media (max-height: 560px) {
            .features-grid {
              gap: 0.125rem !important;
            }
            .feature-box {
              padding: 0.25rem !important;
              border-radius: 0.375rem !important;
            }
            .feature-icon {
              margin-bottom: 0.125rem !important;
            }
            .feature-text {
              font-size: 8px !important;
              line-height: 1.1 !important;
            }
          }
          @media (max-height: 500px) {
            .features-grid {
              gap: 0.0625rem !important;
            }
            .feature-box {
              padding: 0.1875rem !important;
              border-radius: 0.25rem !important;
            }
            .feature-icon {
              margin-bottom: 0.0625rem !important;
            }
            .feature-text {
              font-size: 7px !important;
              line-height: 1.05 !important;
            }
          }
        `}
      </style>
      <div className={`features-grid grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-1.5 sm:gap-4 ${className}`}>
        {features.map((feature, index) => {
          const IconComponent = feature.icon;
          return (
            <button
              key={index}
              onClick={() => toggleFeature(index)}
              className={`feature-box p-2 sm:p-6 rounded-xl border transition-all ${
                selectedFeatures.includes(index)
                  ? "border-[#6366F1] bg-[#EEF2FF] shadow-[0_0_0_4px_rgba(99,102,241,0.1)] scale-105"
                  : "border-gray-200 hover:border-gray-300 hover:shadow-md"
              }`}
            >
              <div className="feature-icon flex justify-center mb-1.5 sm:mb-4 transition-transform">
                <div
                  className={`transform ${
                    selectedFeatures.includes(index) ? "scale-110" : ""
                  }`}
                >
                  <IconComponent />
                </div>
              </div>
              <div
                className={`feature-text text-[10px] sm:text-[13px] font-medium leading-tight text-center transition-all ${
                  selectedFeatures.includes(index) ? "text-[#6366F1]" : ""
                }`}
              >
                {feature.title}
              </div>
            </button>
          );
        })}
      </div>
    </>
  );
};

export default FeaturesGrid; 
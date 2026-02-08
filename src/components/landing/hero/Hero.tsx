import React from "react";
import { FeaturesGrid } from "../features-grid";
import { CtaButton } from "../cta-button";
import { AuroraBackground } from "../../ui/aurora-background";
import { useNavigate } from "react-router-dom";

const Hero: React.FC = () => {
  const navigate = useNavigate();

  const handleDebugLogin = () => {
    // Set a debug flag in localStorage to bypass auth checks
    localStorage.setItem('chatmrr_debug_mode', 'true');
    navigate('/dashboard');
  };

  return (
    <AuroraBackground>
      <style>
        {`
          @media (max-height: 710px) {
            .hero-main {
              padding-top: 8rem !important;
              padding-bottom: 2rem !important;
            }
            .hero-title {
              font-size: 24px !important;
              margin-bottom: 0.75rem !important;
            }
            .hero-subtitle {
              font-size: 14px !important;
              margin-bottom: 1.5rem !important;
            }
            .hero-features {
              margin-bottom: 1.5rem !important;
            }
            .hero-cta {
              margin-bottom: 4rem !important;
            }
          }
          @media (max-height: 560px) {
            .hero-main {
              padding-top: 6rem !important;
              padding-bottom: 1rem !important;
            }
            .hero-title {
              font-size: 20px !important;
              margin-bottom: 0.5rem !important;
              line-height: 1.1 !important;
            }
            .hero-subtitle {
              font-size: 12px !important;
              margin-bottom: 1rem !important;
            }
            .hero-features {
              margin-bottom: 1rem !important;
            }
            .hero-cta {
              margin-bottom: 2rem !important;
            }
          }
          @media (max-height: 500px) {
            .hero-main {
              padding-top: 4rem !important;
              padding-bottom: 0.5rem !important;
            }
            .hero-title {
              font-size: 18px !important;
              margin-bottom: 0.25rem !important;
              line-height: 1.05 !important;
            }
            .hero-subtitle {
              font-size: 11px !important;
              margin-bottom: 0.75rem !important;
            }
            .hero-features {
              margin-bottom: 0.75rem !important;
            }
            .hero-cta {
              margin-bottom: 1rem !important;
            }
          }
        `}
      </style>
      <main className="hero-main px-4 sm:px-8 pt-40 sm:pt-48 pb-12 sm:pb-24 max-w-[1280px] mx-auto relative z-10">
        <h1 className="hero-title text-[28px] sm:text-[48px] md:text-[64px] leading-[1.1] font-bold text-center mb-4 sm:mb-6">
          Client relationships start
          <br className="hidden sm:block" />
          <span className="sm:hidden"> and grow</span>
          <span className="hidden sm:inline"> and grow</span> on ChatMRR
        </h1>
        <h2 className="hero-subtitle text-[16px] sm:text-[22px] md:text-[28px] text-center mb-8 sm:mb-16 text-gray-600 font-normal">
          What do you want to do with ChatMRR?
        </h2>

        {/* Feature Grid */}
        <FeaturesGrid className="hero-features mb-8 sm:mb-16" />

        {/* CTA Button */}
        <CtaButton href="/signup" className="hero-cta mb-8 sm:mb-16">
          Try it out ✨
        </CtaButton>

        {/* Debug Login Button - Only visible in development */}
        {import.meta.env.DEV && (
          <div className="text-center mb-24 sm:mb-32">
            <button
              onClick={handleDebugLogin}
              className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-medium text-sm transition-colors duration-200 shadow-lg"
            >
              🚀 Debug Login (Skip Auth)
            </button>
            <p className="text-xs text-gray-500 mt-2">Development only - bypasses authentication</p>
          </div>
        )}
      </main>
    </AuroraBackground>
  );
};

export default Hero; 
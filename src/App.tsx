import { triggerConfetti } from "./utils/confettiEffects";
import { preloadCriticalImages, CRITICAL_IMAGES } from "./utils/imageOptimization";
import { useEffect, lazy, Suspense } from "react";
import { deferNonCriticalCode, preloadComponentsOnIdle } from "./utils/performanceOptimizations";
import Spinner from "./components/common/Spinner";


// Loading placeholder component
const ComponentPlaceholder = () => (
  <div className="w-full py-16 flex justify-center items-center">
    <Spinner size="h-12 w-12" delayMs={800} />
  </div>
);

// Lazy load landing page components
const Navbar = lazy(() => import("./components/landing/navbar/Navbar"));
const Hero = lazy(() => import("./components/landing/hero").then(module => ({ default: module.Hero })));
const MarqueeDemo = lazy(() => import("./components/ui/marquee-demo").then(module => ({ default: module.MarqueeDemo })));
const HeroScrollDemo = lazy(() => import("./components/ui/container-scroll-demo").then(module => ({ default: module.HeroScrollDemo })));
const StatsSection = lazy(() => import("./components/landing/stats-section").then(module => ({ default: module.StatsSection })));
const FeatureShowcase = lazy(() => import("./components/landing/feature-showcase").then(module => ({ default: module.FeatureShowcase })));
const BentoDemo = lazy(() => import("./components/ui/bento-demo").then(module => ({ default: module.BentoDemo })));
const Testimonials = lazy(() => import("./components/ui/testimonials-demo"));
const IntegrationsMarquee = lazy(() => import("./components/landing/integrations-marquee").then(module => ({ default: module.IntegrationsMarquee })));
const MobileAppPreview = lazy(() => import("./components/landing/mobile-app-preview").then(module => ({ default: module.MobileAppPreview })));
const CtaSection = lazy(() => import("./components/landing/cta-section").then(module => ({ default: module.CtaSection })));
const Footer = lazy(() => import("./components/landing/footer").then(module => ({ default: module.Footer })));
const LandingPagePreloader = lazy(() => import("./components/landing/LandingPagePreloader"));

// Component imports for preloading
const componentImports = [
  () => import("./components/ui/marquee-demo").then(module => ({ default: module.MarqueeDemo })),
  () => import("./components/ui/container-scroll-demo").then(module => ({ default: module.HeroScrollDemo })),
  () => import("./components/landing/feature-showcase").then(module => ({ default: module.FeatureShowcase })),
  () => import("./components/ui/bento-demo").then(module => ({ default: module.BentoDemo })),
  () => import("./components/ui/testimonials-demo"),
  () => import("./components/landing/integrations-marquee").then(module => ({ default: module.IntegrationsMarquee })),
  () => import("./components/landing/mobile-app-preview").then(module => ({ default: module.MobileAppPreview })),
  () => import("./components/landing/cta-section").then(module => ({ default: module.CtaSection })),
  () => import("./components/landing/footer").then(module => ({ default: module.Footer })),
];

function App() {
  // Preload critical images when the app mounts
  useEffect(() => {
    // Critical images are loaded immediately
    preloadCriticalImages(CRITICAL_IMAGES);

    // Non-critical components are preloaded during browser idle time
    deferNonCriticalCode(() => {
      preloadComponentsOnIdle(componentImports);
    });
  }, []);

  // Simplify to just trigger confetti without tracking Lead event
  const handleCtaClick = () => {
    triggerConfetti();
  };

  return (
    <div className="min-h-screen bg-white">
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="font-bold text-[32px] mb-4">
            ChatMRR
          </div>
          <div className="h-1 w-32 bg-gray-200 mx-auto rounded-full overflow-hidden">
            <div 
              className="h-full bg-[#6B46FF] rounded-full"
              style={{ 
                width: '70%', 
                animation: 'loadingBar 1.5s infinite',
              }}
            />
          </div>
          <style>
            {`
              @keyframes loadingBar {
                0% { transform: translateX(-100%); }
                100% { transform: translateX(100%); }
              }
            `}
          </style>
        </div>
      </div>}>
        <LandingPagePreloader>
          {/* Navigation */}
          <Suspense fallback={null}>
            <Navbar />
          </Suspense>

          {/* Hero Section */}
          <Suspense fallback={null}>
            <Hero />
          </Suspense>

          {/* Integrations Marquee Section */}
          <Suspense fallback={null}>
            <MarqueeDemo />
          </Suspense>

          {/* Container Scroll Animation Section */}
          <Suspense fallback={null}>
            <HeroScrollDemo />
          </Suspense>

          {/* Stats Section */}
          <Suspense fallback={null}>
            <StatsSection />
          </Suspense>

          {/* Bento Grid Section */}
          <Suspense fallback={null}>
            <BentoDemo />
          </Suspense>

          {/* Integrations Marquee Section */}
          <Suspense fallback={null}>
            <div className="-mx-4 sm:-mx-8" style={{ marginLeft: '-50vw', marginRight: '-50vw', left: '50%', right: '50%', width: '100vw', position: 'relative' }}>
              <IntegrationsMarquee />
            </div>
          </Suspense>

          {/* Testimonials Section */}
          <Suspense fallback={null}>
            <Testimonials />
          </Suspense>



          {/* Mobile App Preview Section */}
          <Suspense fallback={null}>
            <MobileAppPreview />
          </Suspense>

          {/* Call to Action Section - Removed tracking, just use confetti */}
          <Suspense fallback={null}>
            <CtaSection onCtaClick={handleCtaClick} />
          </Suspense>

          {/* Footer */}
          <Suspense fallback={null}>
            <Footer />
          </Suspense>
        </LandingPagePreloader>
      </Suspense>
    </div>
  );
}

export default App;

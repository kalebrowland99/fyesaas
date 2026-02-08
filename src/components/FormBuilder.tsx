import { useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import confetti from 'canvas-confetti';

const FormBuilder = () => {
  const navigate = useNavigate();
  const { formId } = useParams();
  const [activeBlock, setActiveBlock] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const onClose = () => {
    navigate('/dashboard');
  };

  const triggerConfetti = () => {
    setShowConfetti(true);
    
    // Create a custom canvas for better control
    const canvas = document.createElement('canvas');
    canvas.className = '__confetti';
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.zIndex = '100000';
    canvas.style.pointerEvents = 'none';
    document.body.appendChild(canvas);
    
    // Use our custom canvas for confetti
    const myConfetti = confetti.create(canvas, {
      resize: true,
      useWorker: true
    });
    
    // Brighter colors
    const brightColors = [
      '#FF1493', // bright pink
      '#00FFFF', // cyan
      '#FF4500', // orange red
      '#7FFF00', // chartreuse
      '#FFD700', // gold
      '#FF00FF', // magenta
      '#00FF00', // lime
      '#1E90FF', // dodger blue
      '#FFFF00', // yellow
      '#FF69B4', // hot pink
      '#00FA9A', // spring green
      '#FF6347'  // tomato
    ];
    
    // Left side burst - from far left border of modal
    myConfetti({
      particleCount: 100,
      angle: 45, // Angled upward from left border
      spread: 70,
      origin: { x: 0.05, y: 0.6 }, // Position at left border of modal
      colors: brightColors,
      ticks: 200,
      disableForReducedMotion: true,
      scalar: 0.9,
      gravity: 0.3,
      decay: 0.94,
      startVelocity: 45,
      zIndex: 100000,
    });
    
    // Right side burst - from far right border of modal
    myConfetti({
      particleCount: 100,
      angle: 135, // Angled upward from right border
      spread: 70,
      origin: { x: 0.95, y: 0.6 }, // Position at right border of modal
      colors: brightColors,
      ticks: 200,
      disableForReducedMotion: true,
      scalar: 0.9,
      gravity: 0.3,
      decay: 0.94,
      startVelocity: 45,
      zIndex: 100000,
    });
    
    // Clean up after animation completes
    setTimeout(() => {
      setShowConfetti(false);
      document.body.removeChild(canvas);
    }, 4000);
  };

  const handlePublish = () => {
    setIsPublishing(true);
    // Simulate publishing process
    setTimeout(() => {
      triggerConfetti();
      // Show share modal after confetti (would be handled by parent component)
      setIsPublishing(false);
    }, 300);
  };

  return (
    <div className="fixed inset-0 bg-white z-50 flex flex-col">
      {/* Confetti container with highest z-index */}
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-[10000]"></div>
      )}
      
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-gray-200 shadow-sm">
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="text-gray-600">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M19 12H5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12 19L5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <div>
            <h1 className="text-xl font-medium text-gray-900">New Lead Form</h1>
            <p className="text-xs text-gray-500">Lead form | Last saved 25 minutes ago by you</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Button group */}
          <div className="flex">
            {/* Page/Layout icon */}
            <button className="p-3 border border-r-0 rounded-l-md hover:bg-gray-50 text-gray-500">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="6" y="6" width="8" height="8" rx="1" stroke="currentColor" strokeWidth="1.5"/>
                <rect x="10" y="10" width="8" height="8" rx="1" stroke="currentColor" strokeWidth="1.5"/>
              </svg>
            </button>
            {/* Theme/Palette icon */}
            <button className="p-3 border border-r-0 hover:bg-gray-50 text-gray-500">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M17 10C16.5 8 14.5 6.5 12 6.5C9.5 6.5 7.5 8 7 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                <path d="M7 14C7.5 16 9.5 17.5 12 17.5C14.5 17.5 16.5 16 17 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
            {/* Settings icon */}
            <button className="p-3 border border-r-0 hover:bg-gray-50 text-gray-500">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 12L7 7M12 12L17 17M12 12L17 7M12 12L7 17" stroke="currentColor" strokeWidth="1.5"/>
              </svg>
            </button>
            {/* More options icon */}
            <button className="p-3 border rounded-r-md hover:bg-gray-50 text-gray-500">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="6" cy="12" r="1" fill="currentColor"/>
                <circle cx="12" cy="12" r="1" fill="currentColor"/>
                <circle cx="18" cy="12" r="1" fill="currentColor"/>
              </svg>
            </button>
          </div>
          
          {/* Preview button */}
          <button className="px-6 py-3 text-gray-700 font-medium rounded-md bg-gray-100 hover:bg-gray-200">
            PREVIEW
          </button>
          
          {/* Publish button */}
          <button 
            className={`px-6 py-3 bg-[#3b82f6] text-white rounded-md hover:bg-blue-600 font-medium flex items-center justify-center transition-all ${isPublishing ? 'opacity-85' : ''}`}
            onClick={handlePublish}
            disabled={isPublishing}
          >
            {isPublishing ? (
              <span className="flex items-center">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                PUBLISHING...
              </span>
            ) : (
              "PUBLISH"
            )}
          </button>
        </div>
      </header>
      
      <div className="flex flex-1 overflow-hidden border-t border-gray-200">
        {/* Left content area */}
        <div className="flex-1 bg-white border-r border-gray-200">
          {/* Next button container */}
          <div className="p-4 flex justify-end border-b border-gray-200 hover:shadow-[0_0_0_1px_#3982c6] transition-shadow duration-150 group">
            <button className="px-10 py-3 bg-[#3982c6] text-white rounded-md font-medium text-base shadow-sm">
              Next
            </button>
          </div>
          
          {/* Main content area */}
          <div className="px-20 py-16 flex flex-col items-center">
            {/* Star icon */}
            <div className="mb-14">
              <svg width="60" height="60" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M32 8L37.0627 24.9373L54 30L37.0627 35.0627L32 52L26.9373 35.0627L10 30L26.9373 24.9373L32 8Z" stroke="#D1D5DB" strokeWidth="2"/>
              </svg>
            </div>
            
            <div className="text-center mb-24">
              <h2 className="text-3xl font-bold mb-2">GB</h2>
              <p className="text-gray-600">Kaleb Rowland | (615) 478-6315 | kaleb@615.company</p>
            </div>
            
            <div className="w-full max-w-xl space-y-14">
              <div className="space-y-1 relative">
                <label className="block font-medium text-gray-700">Full Name</label>
                <input 
                  type="text" 
                  placeholder="Enter your full name" 
                  className="w-full border border-gray-300 rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
                />
                <p className="text-xs text-gray-500 mt-1">* This question is required</p>
                <button className="absolute right-3 top-8 text-gray-400">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 3L13.4102 7.82993H18.511L14.5504 10.8701L15.9607 15.7L12 12.66L8.03934 15.7L9.44959 10.8701L5.48898 7.82993H10.5898L12 3Z" stroke="currentColor" strokeWidth="1.5"/>
                  </svg>
                </button>
              </div>
              
              <div className="space-y-1 relative">
                <label className="block font-medium text-gray-700">Email</label>
                <input 
                  type="email" 
                  placeholder="Enter your email address" 
                  className="w-full border border-gray-300 rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
                />
                <p className="text-xs text-gray-500 mt-1">* This question is required</p>
                <button className="absolute right-3 top-8 text-gray-400">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 3L13.4102 7.82993H18.511L14.5504 10.8701L15.9607 15.7L12 12.66L8.03934 15.7L9.44959 10.8701L5.48898 7.82993H10.5898L12 3Z" stroke="currentColor" strokeWidth="1.5"/>
                  </svg>
                </button>
              </div>
            </div>
            
            {/* Add button at bottom */}
            <div className="relative flex justify-center my-8">
              <button className="w-12 h-12 rounded-full bg-blue-500 text-white flex items-center justify-center shadow-md">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 5V19M5 12H19" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
        
        {/* Right sidebar */}
        <div className="w-72 bg-gray-50 p-6">
          <div className="flex flex-col space-y-8">
            {/* Theme selector */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-white border border-gray-300"></div>
                <div className="w-5 h-5 rounded-full bg-black"></div>
                <div className="w-5 h-5 rounded-full bg-[#3b82f6]"></div>
                <span className="ml-1 text-lg font-medium">Aa</span>
              </div>
              <a href="#" className="text-[#3b82f6] text-sm font-medium">Customize theme</a>
            </div>
            
            {/* Vertical dots menu */}
            <div className="flex items-center justify-center">
              <button className="text-gray-400">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="6" r="1.5" fill="#9CA3AF"/>
                  <circle cx="12" cy="12" r="1.5" fill="#9CA3AF"/>
                  <circle cx="12" cy="18" r="1.5" fill="#9CA3AF"/>
                </svg>
              </button>
            </div>
            
            {/* Page card */}
            <div className="border border-[#3b82f6] rounded-lg p-5 bg-white shadow-sm">
              <div className="flex flex-col space-y-2 mb-6">
                <div className="w-full h-3 bg-gray-200 rounded"></div>
                <div className="w-3/4 h-3 bg-gray-200 rounded"></div>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Nice to meet you</span>
                <div className="flex items-center gap-1">
                  <button className="text-gray-400 rounded-full p-1 hover:bg-gray-100">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="12" cy="12" r="9" stroke="#9CA3AF" strokeWidth="1.5"/>
                      <path d="M12 8V12M12 16V16.01" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                  <button className="text-gray-400 rounded-full p-1 hover:bg-gray-100">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 5V19M5 12H19" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                </div>
              </div>
            </div>
            
            {/* Add page button */}
            <div className="flex items-center gap-3 mt-2">
              <div className="w-16 h-16 bg-gray-100 flex items-center justify-center rounded-lg">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 5V19M5 12H19" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span className="text-gray-500">Add page</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FormBuilder; 
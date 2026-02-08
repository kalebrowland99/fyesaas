import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabase';
import confetti from 'canvas-confetti';
import { HandThumbUpIcon, HandThumbDownIcon, BuildingStorefrontIcon, WifiIcon, BanknotesIcon, CurrencyDollarIcon, ChartBarIcon, TrophyIcon, ClockIcon, GlobeAltIcon, ArrowPathIcon, ArchiveBoxIcon, UserGroupIcon, CalendarIcon, ChatBubbleLeftRightIcon, CreditCardIcon, FolderIcon } from '@heroicons/react/24/solid';

interface OnboardingSlide {
  id: number;
  question: string;
  subtitle: string;
  options: { id: string; label: string }[];
  customComponent?: (props: { onNext: (value?: string) => void; navigate: (path: string) => void; answers?: Record<number, string>; onSelectionChange?: (value: string) => void }) => React.ReactElement;
  slideType?: 'loading' | 'congratulations' | 'toast-almost-done' | 'toast-finish-line' | 'regular';
}

const LoadingSlide = ({ text }: { text: string }) => {
  const [percentage, setPercentage] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    const startInterval = () => {
      interval = setInterval(() => {
        setPercentage(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          
          // Check if we need to pause at specific percentages
          if ((prev === 23 || prev === 51 || prev === 78) && !isPaused) {
            setIsPaused(true);
            clearInterval(interval);
            
            // Resume after 1 second pause
            setTimeout(() => {
              setIsPaused(false);
              setPercentage(prev + 1);
              startInterval(); // Restart the interval
            }, 1000);
            
            return prev + 1; // Move to the pause percentage
          }
          
          return prev + 1;
        });
      }, 60);
    };
    
    if (!isPaused) {
      startInterval();
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPaused]);

  // Calculate which checkmarks should be visible based on percentage
  const getCheckmarkVisibility = (index: number) => {
    const thresholds = [20, 40, 60, 80, 100]; // Percentage thresholds for each checkmark
    return percentage >= thresholds[index];
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] px-4">
      <motion.div
        className="text-center flex flex-col items-center w-full max-w-md"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Large percentage */}
        <motion.div 
          className="text-7xl sm:text-8xl font-bold mb-6"
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          {percentage}%
        </motion.div>
        
        {/* Main text */}
        <h1 className="text-2xl sm:text-3xl font-bold mb-8 leading-tight">
          We're setting<br />everything up for you
        </h1>
        
        {/* Progress bar */}
        <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
          <motion.div
            className="bg-gradient-to-r from-pink-400 via-purple-400 to-blue-400 h-2 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
        
        {/* Dynamic text */}
        <motion.p 
          key={text}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-gray-600 text-lg mb-8"
        >
          {text}
        </motion.p>
        
        {/* Feature checklist */}
        <motion.div
          className="w-full bg-black rounded-2xl p-6 text-white"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.6 }}
        >
          <div className="text-lg font-medium mb-4">Setting up your custom...</div>
          <div className="space-y-3">
            {[
              'Business insights',
              'Growth strategies', 
              'Customer management',
              'Revenue tracking',
              'Performance metrics'
            ].map((item, index) => (
              <motion.div
                key={item}
                className="flex items-center justify-between"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1.5 + index * 0.1 }}
              >
                <div className="flex items-center">
                  <span className="mr-3">•</span>
                  <span>{item}</span>
                </div>
                <motion.div
                  className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center"
                  initial={{ scale: 0 }}
                  animate={{ scale: getCheckmarkVisibility(index) ? 1 : 0 }}
                  transition={{ duration: 0.4, ease: "backOut" }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <motion.path
                      d="M20 6L9 17L4 12"
                      stroke="white"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: getCheckmarkVisibility(index) ? 1 : 0 }}
                      transition={{ duration: 0.3, delay: 0.1 }}
                    />
                  </svg>
                </motion.div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

const FileUploader = ({ onNext, onSelectionChange }: { onNext: (value?: string) => void; onSelectionChange?: (value: string) => void }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [showSkip, setShowSkip] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const triggerInteraction = () => {
    if (!hasInteracted) {
      setHasInteracted(true);
      // Remove the onSelectionChange call here - we only want to enable the button after upload
      // Show skip button after 2 second delay
      setTimeout(() => {
        setShowSkip(true);
      }, 2000);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragIn = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragOut = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    triggerInteraction();

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        handleFileUpload(file);
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    triggerInteraction();
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (file.type.startsWith('image/')) {
        handleFileUpload(file);
      }
    }
  };

  const handleUploadAreaClick = () => {
    triggerInteraction();
    if (!file) {
      fileInputRef.current?.click();
    }
  };

  const handleFileUpload = async (file: File) => {
    setFile(file);
    setIsUploading(true);

    // Create preview URL
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);

    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        throw new Error('User not authenticated');
      }

      // Generate unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `logo_${Date.now()}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars') // Using avatars bucket for logos
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        throw uploadError;
      }

      // Get the file path (we'll store the path, not the full URL)
      const uploadedLogoPath = filePath;

      // Update user profile with logo URL
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          avatar_url: uploadedLogoPath, // Store logo as avatar_url for now
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (updateError) {
        throw updateError;
      }

      console.log('Logo uploaded successfully:', uploadedLogoPath);
      
      // Pass the logo URL to the next step
    setTimeout(() => {
      setIsUploading(false);
        setLogoUrl(uploadedLogoPath);
        if (onSelectionChange) {
          onSelectionChange('uploaded');
        }
      }, 500);

    } catch (error) {
      console.error('Error uploading logo:', error);
      setIsUploading(false);
      // You might want to show an error message to the user here
      alert('Failed to upload logo. Please try again.');
      setFile(null);
      setPreviewUrl(null);
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center min-h-[50vh]">
      <div className="w-full max-w-xl flex flex-col items-center">
        <motion.div
          className={`w-full h-64 border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-6 transition-colors relative
            ${isDragging ? 'border-black bg-gray-50' : file ? 'border-green-500' : 'border-gray-300 hover:border-gray-400'}`}
          onDragEnter={handleDragIn}
          onDragLeave={handleDragOut}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={handleUploadAreaClick}
          whileHover={{ scale: file ? 1 : 1.01 }}
          animate={isDragging ? { scale: 1.02 } : { scale: 1 }}
          style={{ cursor: file ? 'default' : 'pointer' }}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept="image/*"
            className="hidden"
          />
          
          {isUploading ? (
            <div className="flex flex-col items-center gap-4">
              <motion.div
                className="w-12 h-12 border-4 border-gray-200 border-t-black rounded-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
              <p className="text-gray-600">Uploading your logo...</p>
            </div>
          ) : file && previewUrl ? (
            <div className="flex flex-col items-center gap-4 w-full">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="relative w-full h-full flex items-center justify-center"
              >
                <img 
                  src={previewUrl} 
                  alt="Uploaded logo" 
                  className="max-w-full max-h-32 object-contain"
                />
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="absolute top-0 right-0 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center -translate-y-1/2 translate-x-1/2"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M20 6L9 17L4 12"
                      stroke="white"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </motion.div>
              </motion.div>
              <p className="text-gray-600 text-center">Logo uploaded successfully!</p>
            </div>
          ) : (
            <>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" className="mb-4 text-gray-400">
                <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M7 10L12 15L17 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <p className="text-lg font-medium mb-2">Drop your logo here</p>
              <p className="text-gray-500 text-center">or click to select a file</p>
            </>
          )}
        </motion.div>

        <div className="w-full mt-6 flex flex-col items-center min-h-[80px] relative">
          {/* Remove the "Continue customization" button - it's no longer needed */}
          
          {/* Skip for now button - visible after 2 second delay */}
          {showSkip && (
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-gray-500 text-sm hover:text-gray-700 transition-colors py-2"
              onClick={() => onNext()}
            >
              Skip for now
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
};

const ColorPicker = ({ onNext, onSelectionChange }: { onNext: (value?: string) => void; onSelectionChange?: (value: string) => void }) => {
  const [selectedColor, setSelectedColor] = useState<string | null>(null); // Start with null instead of a default color
  const [showPicker, setShowPicker] = useState(false);
  const [hasSelectedColor, setHasSelectedColor] = useState(false);

  const defaultColors = useMemo(() => [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEEAD',
    '#D4A5A5', '#9B786F', '#A8E6CF', '#DCEDC1', '#FFD3B6',
    '#FF8B94', '#355C7D', '#725A7A', '#C06C84', '#F67280'
  ], []);

  // Remove the useEffect that was calling onSelectionChange on mount

  return (
    <div className="w-full flex flex-col items-center justify-center min-h-[50vh]">
      <div className="w-full max-w-xl flex flex-col items-center">
        <motion.div
          className="w-full rounded-xl flex flex-col items-center justify-start p-6 bg-white"
        >
          <div className="grid grid-cols-5 gap-3 w-full mb-6">
            {defaultColors.map((color) => (
              <motion.button
                key={color}
                className="w-full pt-[100%] relative rounded-lg overflow-hidden"
                style={{ backgroundColor: color }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setSelectedColor(color);
                  setHasSelectedColor(true);
                  if (onSelectionChange) {
                    onSelectionChange(color);
                  }
                }}
              >
                {selectedColor === color && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-20"
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M20 6L9 17L4 12"
                        stroke="white"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </motion.div>
                )}
              </motion.button>
            ))}
          </div>

          <div className="w-full flex items-center gap-3 mb-4">
            <div className="flex-1 h-[1px] bg-gray-200" />
            <span className="text-gray-500 text-sm">or</span>
            <div className="flex-1 h-[1px] bg-gray-200" />
          </div>

          <motion.button
            className="w-full py-4 px-6 rounded-xl text-center font-medium bg-gray-100 hover:bg-gray-200 transition-colors relative overflow-hidden"
            onClick={() => {
              setShowPicker(true);
              setHasSelectedColor(true);
              if (onSelectionChange) {
                onSelectionChange('custom-picker');
              }
            }}
          >
            Choose custom color
          </motion.button>

          {showPicker && (
            <div className="mt-4 w-full">
              <input
                type="color"
                className="w-full h-12 rounded-lg cursor-pointer"
                value={selectedColor || '#6366F1'}
                onChange={(e) => {
                  setSelectedColor(e.target.value);
                  setHasSelectedColor(true);
                  if (onSelectionChange) {
                    onSelectionChange(e.target.value);
                  }
                }}
              />
            </div>
          )}
        </motion.div>

        <div className="w-full mt-6 flex flex-col items-center min-h-[80px] relative">
          {/* Remove the "Continue customization" button - it's no longer needed */}
        </div>
      </div>
    </div>
  );
};

const GoalInputSlide = ({ onNext }: { onNext: (value?: string) => void }) => {
  const [goalText, setGoalText] = useState('');
  
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && goalText.trim()) {
      onNext(goalText.trim());
    }
  };

  const handleSubmit = () => {
    if (goalText.trim()) {
      onNext(goalText.trim());
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-300px)]">
      <div className="relative flex items-center w-full">
        <input
          type="text"
          placeholder="Write your business problems here..."
          value={goalText}
          onChange={(e) => setGoalText(e.target.value)}
          onKeyPress={handleKeyPress}
          className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-black focus:outline-none transition-colors pr-12"
        />
        <motion.button
          className={`absolute right-2 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
            goalText.trim() 
              ? 'bg-black text-white hover:bg-gray-900' 
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
          onClick={handleSubmit}
          whileHover={{ scale: goalText.trim() ? 1.05 : 1 }}
          whileTap={{ scale: goalText.trim() ? 0.95 : 1 }}
          disabled={!goalText.trim()}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </motion.button>
      </div>
    </div>
  );
};

const BusinessTypeSlide = ({ onNext }: { onNext: (value?: string) => void }) => {
  const [businessType, setBusinessType] = useState('');
  
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && businessType.trim()) {
      onNext(businessType.trim());
    }
  };

  const handleSubmit = () => {
    if (businessType.trim()) {
      onNext(businessType.trim());
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-300px)]">
      <div className="relative flex items-center w-full">
        <input
          type="text"
          placeholder="Enter your business type..."
          value={businessType}
          onChange={(e) => setBusinessType(e.target.value)}
          onKeyPress={handleKeyPress}
          className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-black focus:outline-none transition-colors pr-12"
        />
        <motion.button
          className={`absolute right-2 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
            businessType.trim() 
              ? 'bg-black text-white hover:bg-gray-900' 
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
          onClick={handleSubmit}
          whileHover={{ scale: businessType.trim() ? 1.05 : 1 }}
          whileTap={{ scale: businessType.trim() ? 0.95 : 1 }}
          disabled={!businessType.trim()}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </motion.button>
      </div>
    </div>
  );
};

const RevenuePickerSlide = ({ onNext, onSelectionChange }: { onNext: (value?: string) => void; onSelectionChange?: (value: string) => void }) => {
  const [selectedRevenue, setSelectedRevenue] = useState(25000);
  const [selectedIndex, setSelectedIndex] = useState(5); // Default to $25k which is index 5
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartY, setDragStartY] = useState(0);
  const [dragStartIndex, setDragStartIndex] = useState(0);
  
  const revenueOptions = [
    0, 5000, 10000, 15000, 20000, 25000, 30000, 40000, 50000, 
    75000, 100000, 150000, 200000, 300000, 500000, 1000000
  ];
  
  const formatRevenue = (value: number) => {
    if (value === 0) return '$0';
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}k`;
    return `$${value.toLocaleString()}`;
  };

  const handleSelect = (index: number) => {
    setSelectedIndex(index);
    setSelectedRevenue(revenueOptions[index]);
    // Notify parent of selection
    if (onSelectionChange) {
      onSelectionChange(revenueOptions[index].toString());
    }
  };

  // Notify parent of initial selection
  useEffect(() => {
    if (onSelectionChange) {
      onSelectionChange(selectedRevenue.toString());
    }
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStartY(e.clientY);
    setDragStartIndex(selectedIndex);
    e.preventDefault();
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    
    const deltaY = e.clientY - dragStartY;
    const stepsToMove = Math.round(deltaY / 48); // 48px per step
    const newIndex = Math.max(0, Math.min(revenueOptions.length - 1, dragStartIndex - stepsToMove));
    
    if (newIndex !== selectedIndex) {
      handleSelect(newIndex);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    setDragStartY(e.touches[0].clientY);
    setDragStartIndex(selectedIndex);
    e.preventDefault();
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    
    e.preventDefault(); // Prevent page scrolling
    const deltaY = e.touches[0].clientY - dragStartY;
    const stepsToMove = Math.round(deltaY / 48); // 48px per step
    const newIndex = Math.max(0, Math.min(revenueOptions.length - 1, dragStartIndex - stepsToMove));
    
    if (newIndex !== selectedIndex) {
      handleSelect(newIndex);
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault(); // Prevent page scrolling
    const direction = e.deltaY > 0 ? 1 : -1;
    const newIndex = Math.max(0, Math.min(revenueOptions.length - 1, selectedIndex + direction));
    
    if (newIndex !== selectedIndex) {
      handleSelect(newIndex);
    }
  };
  
  return (
    <div className="flex flex-col items-center w-full h-full">
      <div className="w-full max-w-md flex flex-col h-full">
        {/* Display current selection */}
        <div className="text-center mb-6 flex-shrink-0">
          <div className="text-5xl sm:text-6xl font-bold mb-2">{formatRevenue(selectedRevenue)}</div>
          <div className="text-gray-500 text-lg">Per Year</div>
        </div>
        
        {/* iOS-style picker */}
        <div className="flex-1 flex items-center justify-center">
          <div className="relative w-full max-w-xs">
            {/* Selection highlight overlay */}
            <div className="absolute inset-x-0 top-1/2 transform -translate-y-1/2 h-12 bg-gray-100 rounded-lg z-10 pointer-events-none" />
            
            {/* Picker container with drag support */}
            <div 
              className="h-60 overflow-hidden relative select-none cursor-grab active:cursor-grabbing touch-none"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onWheel={handleWheel}
              style={{ overscrollBehavior: 'contain' }}
            >
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                {/* Render visible options with proper spacing */}
                {revenueOptions.map((value, index) => {
                  const offset = index - selectedIndex;
                  const isVisible = Math.abs(offset) <= 4; // Show 4 items above and below
                  
                  if (!isVisible) return null;
                  
                  const translateY = offset * 48; // 48px spacing between items
                  const isSelected = index === selectedIndex;
                  
                  // Calculate opacity based on distance from center
                  let opacity = 1;
                  if (Math.abs(offset) === 1) opacity = 0.7;
                  else if (Math.abs(offset) === 2) opacity = 0.5;
                  else if (Math.abs(offset) === 3) opacity = 0.3;
                  else if (Math.abs(offset) >= 4) opacity = 0.2;
                  
                  return (
                    <button
                      key={value}
                      className={`absolute w-full h-12 flex items-center justify-center text-center transition-all duration-200 ${
                        isSelected 
                          ? 'text-black font-medium text-lg z-20' 
                          : 'text-gray-600 text-base'
                      }`}
                      style={{
                        transform: `translateY(${translateY}px)`,
                        opacity: opacity,
                        fontSize: isSelected ? '18px' : '16px',
                      }}
                      onClick={() => handleSelect(index)}
                    >
                      {formatRevenue(value)}
                    </button>
                  );
                })}
              </div>
              
              {/* Top and bottom fade gradients */}
              <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-white to-transparent pointer-events-none z-30" />
              <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent pointer-events-none z-30" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const TimeframeSlide = ({ onNext, answers = {}, onSelectionChange }: { onNext: (value?: string) => void; answers?: Record<number, string>; onSelectionChange?: (value: string) => void }) => {
  const [selectedTimeframe, setSelectedTimeframe] = useState(3); // Default to 60 days (Recommended)
  const [showRecommendedNotification, setShowRecommendedNotification] = useState(false);
  
  const timeframeOptions = [
    { value: 0, label: '180 days', icon: '🦥', description: 'Slow and steady' },
    { value: 1, label: '120 days', icon: '🐢', description: 'Steady progress' },
    { value: 2, label: '90 days', icon: '🐾', description: 'Quick pace' },
    { value: 3, label: '60 days', icon: '🐰', description: 'Recommended' },
    { value: 4, label: '30 days', icon: '🐎', description: 'Fast track' }
  ];
  
  const currentOption = timeframeOptions[selectedTimeframe];
  
  // Get income goal from slide 8
  const incomeGoal = answers[8];
  const incomeMap: Record<string, string> = {
    'casual': '$1k per month',
    'formal': '$5k per month',
    'creative': '$10k per month',
    'direct': '$50k per month'
  };
  const incomeText = incomeMap[incomeGoal] || incomeGoal || 'your income goal';
  
  // Notify parent immediately when component mounts and when selection changes
  useEffect(() => {
    if (onSelectionChange && currentOption) {
      onSelectionChange(currentOption.label);
    }
  }, [selectedTimeframe, currentOption.label, onSelectionChange]);

  const handleTimeframeChange = (newTimeframe: number) => {
    setSelectedTimeframe(newTimeframe);
    const newOption = timeframeOptions[newTimeframe];
    if (onSelectionChange) {
      onSelectionChange(newOption.label);
    }
  };
  
  const handleRecommendedClick = () => {
    if (selectedTimeframe === 3) {
      // Already on recommended (60 days), show notification animation
      setShowRecommendedNotification(true);
      setTimeout(() => setShowRecommendedNotification(false), 1000);
    } else {
      // Not on recommended, set to recommended (60 days)
      handleTimeframeChange(3);
    }
  };
  
  return (
    <div className="flex flex-col items-center w-full h-full pt-8">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="text-gray-600 text-base mb-2">{incomeText} in</div>
          <div className="text-3xl font-bold mb-2">{currentOption.label}</div>
        </div>
        
        {/* Animal icons */}
        <div className="flex justify-between items-center mb-4 px-2">
          {timeframeOptions.map((option, index) => (
            <div key={index} className="flex flex-col items-center">
              <div className={`text-3xl mb-2 transition-all duration-200 ${
                selectedTimeframe === index ? 'scale-110' : 'scale-100 opacity-70'
              }`}>
                {option.icon}
              </div>
            </div>
          ))}
        </div>
        
        {/* Custom slider */}
        <div className="mb-6 px-2">
          <div className="relative">
            {/* Slider track */}
            <div className="h-2 bg-gray-200 rounded-full relative">
              {/* Progress fill */}
              <div 
                className="h-2 bg-black rounded-full transition-all duration-300"
                style={{ width: `${(selectedTimeframe / (timeframeOptions.length - 1)) * 100}%` }}
              />
              {/* Animated slider thumb */}
              <motion.div 
                className="absolute w-5 h-5 bg-white border-2 border-black rounded-full transition-all duration-300 cursor-pointer"
                style={{ 
                  left: `calc(${(selectedTimeframe / (timeframeOptions.length - 1)) * 100}% - 10px)`,
                  top: '-6px' // Position above the bar to center on it
                }}
                animate={showRecommendedNotification ? {
                  scale: [1, 1.4, 1.2, 1],
                  borderColor: ["#000000", "#22c55e", "#22c55e", "#000000"],
                } : {}}
                transition={{ 
                  duration: 0.8,
                  times: [0, 0.3, 0.7, 1],
                  ease: "easeInOut"
                }}
              />
            </div>
            
            {/* Invisible input for interaction */}
            <input
              type="range"
              min="0"
              max={timeframeOptions.length - 1}
              value={selectedTimeframe}
              onChange={(e) => handleTimeframeChange(parseInt(e.target.value))}
              onInput={(e) => handleTimeframeChange(parseInt((e.target as HTMLInputElement).value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
          
          {/* Labels */}
          <div className="flex justify-between text-sm text-gray-600 mt-2 px-1">
            {timeframeOptions.map((option, index) => (
              <span key={index} className={selectedTimeframe === index ? 'font-medium text-black' : ''}>
                {option.label}
              </span>
            ))}
          </div>
        </div>
        
        {/* Always visible Recommended button */}
        <div className="mb-4">
          <motion.button
            onClick={handleRecommendedClick}
            className="w-full py-3 px-4 rounded-lg text-center font-medium transition-all bg-gray-100 text-gray-700 hover:bg-gray-200 relative overflow-hidden"
            animate={showRecommendedNotification ? {
              backgroundColor: ["rgb(243 244 246)", "rgb(34 197 94)", "rgb(243 244 246)"],
              color: ["rgb(55 65 81)", "rgb(255 255 255)", "rgb(55 65 81)"]
            } : {}}
            transition={{ duration: 0.8 }}
          >
            {showRecommendedNotification && (
              <motion.div
                className="absolute inset-0 flex items-center justify-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 0.8 }}
              >
                <span className="text-white font-medium">✓ Already on Recommended!</span>
              </motion.div>
            )}
            <span className={showRecommendedNotification ? 'opacity-0' : 'opacity-100'}>
              Recommended
            </span>
          </motion.button>
        </div>
      </div>
    </div>
  );
};

const GoalRealisticSlide = ({ onNext, answers = {}, onSelectionChange }: { onNext: (value?: string) => void; answers?: Record<number, string>; onSelectionChange?: (value: string) => void }) => {
  // Get answers from previous slides
  const incomeGoal = answers[8];
  const biggerGoal = answers[9];
  
  // Map answers to readable text
  const incomeMap: Record<string, string> = {
    'casual': '$1k per month',
    'formal': '$5k per month',
    'creative': '$10k per month',
    'direct': '$50k per month'
  };
  
  const biggerGoalMap: Record<string, string> = {
    'financial_freedom': 'financial freedom',
    'time_freedom': 'time freedom', 
    'location_freedom': 'location freedom'
  };
  
  const incomeText = (incomeMap[incomeGoal] || incomeGoal || 'your income goal').toLowerCase();
  const biggerGoalText = (biggerGoalMap[biggerGoal] || biggerGoal || 'your bigger goal').toLowerCase();

  // Notify parent that this slide is "selected" on mount
  useEffect(() => {
    if (onSelectionChange) {
      onSelectionChange('viewed');
    }
  }, [onSelectionChange]);

  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-4 -mt-12">
      <motion.div
        className="max-w-lg"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <h2 className="text-2xl sm:text-3xl font-bold leading-tight mb-4">
          Hitting{' '}
          <span className="text-[#D4A574]">{incomeText}</span>{' '}
          and unlocking{' '}
          <span className="text-[#D4A574]">{biggerGoalText}</span>{' '}
          is a realistic target. It's not hard at all!
        </h2>
        
        <p className="text-gray-600 text-base leading-relaxed">
          90% of users say that the change is obvious after using Gummybook and it is easier to scale their business.
        </p>
      </motion.div>
    </div>
  );
};

const AccomplishmentInputSlide = ({ onNext, onSelectionChange }: { onNext: (value?: string) => void; onSelectionChange?: (value: string | null) => void }) => {
  const [inputValue, setInputValue] = useState('');
  const [isValid, setIsValid] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setInputValue(value);
    const valid = value.length >= 3;
    setIsValid(valid);
    
    if (onSelectionChange) {
      onSelectionChange(valid ? value : null); // Pass value when valid, null when invalid
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.ctrlKey && isValid) {
      onNext(inputValue);
    }
  };

  const handleSubmit = () => {
    if (isValid) {
      onNext(inputValue);
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center min-h-[50vh]">
      <div className="w-full max-w-xl flex flex-col items-center">
        <motion.div
          className="w-full rounded-xl flex flex-col items-center justify-start p-6 bg-white"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="w-full">
            <textarea
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyPress}
              placeholder="I honestly have no system, everything's in my head.."
              className="w-full h-32 p-4 border-2 rounded-xl resize-none focus:outline-none focus:border-black transition-colors text-gray-900 placeholder-gray-500"
              style={{ 
                borderColor: inputValue.length > 0 ? (isValid ? '#22c55e' : '#ef4444') : '#e5e7eb'
              }}
            />
          </div>
          
          {/* Submit button right under the textarea */}
          <motion.button
            onClick={handleSubmit}
            disabled={!isValid}
            className={`w-full mt-4 py-4 px-6 rounded-xl font-medium transition-all relative overflow-hidden text-lg
              ${isValid
                ? 'bg-black text-white hover:bg-gray-900 cursor-pointer' 
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
            whileHover={isValid ? { scale: 1.02 } : {}}
            whileTap={isValid ? { scale: 0.98 } : {}}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.4 }}
          >
            Submit
          </motion.button>
        </motion.div>
      </div>
    </div>
  );
};

const slides: OnboardingSlide[] = [
  {
    id: 1,
    question: "Choose your Gender",
    subtitle: "This will be used to calibrate your custom dashboard.",
    options: [
      { id: 'male', label: 'Male' },
      { id: 'female', label: 'Female' },
      { id: 'other', label: 'Other' }
    ]
  },
  {
    id: 2,
    question: "How long have you been running your business?",
    subtitle: "This will be used to calibrate your custom profile.",
    options: [
      { id: '0_2_years', label: '0-2 years' },
      { id: '3_5_years', label: '3-5 years' },
      { id: '6_plus_years', label: '6+ years' },
    ]
  },
  {
    id: 3,
    question: "Where did you hear about us?",
    subtitle: "",
    options: [
      { id: 'reddit', label: 'Reddit' },
      { id: 'facebook', label: 'Facebook' },
      { id: 'instagram', label: 'Instagram' },
      { id: 'youtube', label: 'YouTube' },
      { id: 'tiktok', label: 'TikTok' },
      { id: 'tv', label: 'TV' },
      { id: 'podcast', label: 'Podcast' },
      { id: 'google', label: 'Google' }
    ]
  },
  {
    id: 4,
    question: "Have you tried other business tracking apps?",
    subtitle: "",
    options: [
      { id: 'no', label: 'No' },
      { id: 'yes', label: 'Yes' }
    ]
  },
  {
    id: 5,
    question: "Gummybook creates long-term results",
    subtitle: "",
    options: [],
    customComponent: ({ onNext, onSelectionChange }) => (
      <div className="flex flex-col items-center w-full h-full">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="w-full h-full flex items-center justify-center max-w-lg mx-auto sm:items-start sm:pt-16"
          style={{
            transform: 'scale(0.9)', // Reduced from 1.1 to 0.9 for better desktop sizing
            transformOrigin: 'center center'
          }}
        >
          <svg viewBox="0 0 200 160" className="w-full max-h-full max-w-md" preserveAspectRatio="xMidYMid meet">
            {/* Title */}
            <text x="100" y="20" className="text-[7px] sm:text-[9px]" textAnchor="middle" style={{ fontWeight: 500 }}>
              Organization increases income
            </text>

            {/* Month labels */}
            <text x="40" y="135" className="text-[5px] sm:text-[4px]">Month 1</text>
            <text x="160" y="135" className="text-[5px] sm:text-[4px]">Month 6</text>

            {/* Normal writing label */}
            <text x="45" y="110" className="text-[5px] sm:text-[6px]">Without a CRM</text>

            {/* Animated curves */}
            <motion.path
              d="M40 50 C70 50, 80 95, 100 95 C120 95, 130 120, 160 120"
              stroke="black"
              strokeWidth="1"
              className="stroke-[1.5] sm:stroke-[1.5]"
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.5, ease: "easeInOut" }}
            />

            {/* Green curve with gradient fill */}
            <defs>
              <linearGradient id="greenGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" style={{ stopColor: '#22c55e', stopOpacity: 0.2 }} />
                <stop offset="100%" style={{ stopColor: '#22c55e', stopOpacity: 0 }} />
              </linearGradient>
            </defs>
            <motion.path
              d="M40 50 C70 50, 80 90, 100 95 C120 100, 130 50, 160 40 L160 135 L40 135 Z"
              fill="url(#greenGradient)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 1.5 }}
            />
            <motion.path
              d="M40 50 C70 50, 80 90, 100 95 C120 100, 130 50, 160 40"
              stroke="#22c55e"
              strokeWidth="1"
              className="stroke-[1.5] sm:stroke-[1.5]"
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.5, ease: "easeInOut" }}
            />

            {/* Start and end dots */}
            <motion.circle cx="40" cy="50" r="4" fill="black"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            />
            <motion.circle cx="160" cy="120" r="4" fill="black"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.3 }}
            />

            {/* Percentage text */}
            <motion.text
              x="100"
              y="145"
              textAnchor="middle"
              className="text-[5px] sm:text-[4px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2 }}
            >
              80% of users see an uptick
            </motion.text>
            <motion.text
              x="100"
              y="150"
              textAnchor="middle"
              className="text-[5px] sm:text-[4px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2.2 }}
              onAnimationComplete={() => {
                // Enable bottom button when the last animation completes
                if (onSelectionChange) {
                  onSelectionChange('viewed');
                }
              }}
            >
              in revenue even 6 month later
            </motion.text>
          </svg>
        </motion.div>
      </div>
    )
  },
  {
    id: 6,
    question: "What's your current annual revenue?",
    subtitle: "This will be used to calibrate your custom dashboard.",
    options: [],
    customComponent: ({ onNext, onSelectionChange }) => <RevenuePickerSlide onNext={onNext} onSelectionChange={onSelectionChange} />
  },
  {
    id: 7,
    question: "What type of business do you have?",
    subtitle: "We will customize your dashboard to fit your industry",
    options: [
      { id: 'real_life', label: 'Real-life business' },
      { id: 'online', label: 'Online business' }
    ]
  },
  {
    id: 8,
    question: "What's your realistic goal?",
    subtitle: "We'll customize your dashboard to help you achieve this goal.",
    options: [
      { id: 'casual', label: '$1,000 per month' },
      { id: 'formal', label: '$5,000 per month' },
      { id: 'creative', label: '$10,000 per month' },
      { id: 'direct', label: '$50,000+ per month' }
    ]
  },
  {
    id: 9,
    question: "What motivates you to keep building?",
    subtitle: "We will add personal messages to your dashboard to keep you motivated!",
    options: [
      { id: 'financial_freedom', label: 'Financial Freedom' },
      { id: 'time_freedom', label: 'Time Freedom' },
      { id: 'location_freedom', label: 'Location Freedom' }
    ]
  },
  {
    id: 10,
    question: "",
    subtitle: "",
    options: [],
    customComponent: ({ onNext, answers, onSelectionChange }) => <GoalRealisticSlide onNext={onNext} answers={answers} onSelectionChange={onSelectionChange} />
  },
  {
    id: 11,
    question: "How fast do you want to reach your goal?",
    subtitle: "",
    options: [],
    customComponent: ({ onNext, answers, onSelectionChange }) => <TimeframeSlide onNext={onNext} answers={answers} onSelectionChange={onSelectionChange} />
  },
  {
    id: 12,
    question: "Gain twice as much with Gummybook vs on your own.",
    subtitle: "",
    options: [],
    customComponent: ({ onNext, onSelectionChange }) => (
      <div className="flex flex-col items-center w-full min-h-[50vh]">
        <motion.div
          className="w-full max-w-md mb-8 rounded-3xl p-8 relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.1) 0%, rgba(34, 197, 94, 0.1) 100%)'
          }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          onAnimationComplete={() => {
            // Enable bottom button when animation completes
            if (onSelectionChange) {
              onSelectionChange('viewed');
            }
          }}
        >
          <div className="flex items-end justify-center gap-8 h-80 pt-16">
            {/* Left bar - Without Gummybook */}
            <div className="flex flex-col items-center relative">
              <div className="text-sm font-semibold text-black mb-4 text-center">
                Without<br />Gummybook
              </div>
              <motion.div
                className="bg-gray-300 rounded-2xl flex items-center justify-center relative"
                style={{ width: '100px' }}
                initial={{ height: 0 }}
                animate={{ height: '100px' }}
                transition={{ duration: 1, delay: 0.5 }}
              >
                <div className="text-lg font-bold text-gray-700">20%</div>
              </motion.div>
            </div>

            {/* Right bar - With Gummybook */}
            <div className="flex flex-col items-center relative">
              <div className="text-sm font-semibold text-black mb-4 text-center">
                With<br />Gummybook
              </div>
              <motion.div
                className="bg-black rounded-2xl flex items-center justify-center relative"
                style={{ width: '100px' }}
                initial={{ height: 0 }}
                animate={{ height: '220px' }}
                transition={{ duration: 1, delay: 1 }}
              >
                <div className="text-lg font-bold text-white">2X</div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    )
  },
  {
    id: 13,
    question: "What's stopping you from reaching your goals?",
    subtitle: "",
    options: [
      { id: 'consistency', label: 'Lack of consistency' },
      { id: 'organization', label: 'Lack of organization' },
      { id: 'support', label: 'Lack of support' },
      { id: 'busy_schedule', label: 'Busy schedule' }
    ]
  },
  {
    id: 14,
    question: "How can Gummybook help you with running your business?",
    subtitle: "",
    options: [
      { id: 'client_management', label: 'Clients' },
      { id: 'communication_tools', label: 'Communication' },
      { id: 'invoicing_payments', label: 'Payments' },
      { id: 'project_management', label: 'Projects' }
    ],
  },
  {
    id: 15,
    question: "What slows you down the most day-to-day?",
    subtitle: "We'll use this answer to personalize your dashboard.",
    options: [],
    customComponent: ({ onNext, onSelectionChange }) => <AccomplishmentInputSlide onNext={onNext} onSelectionChange={onSelectionChange} />
  },
  {
    id: 16,
    question: "You have great potential to crush your goal",
    subtitle: "",
    options: [],
    customComponent: ({ onNext, onSelectionChange }) => (
      <div className="flex flex-col items-center w-full min-h-[50vh] pt-12">
        <motion.div
          className="w-full max-w-md mb-8 bg-[#F8F8F8] rounded-3xl p-8 relative"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1 }}
        >
          <svg viewBox="0 0 400 200" className="w-full h-full">
            {/* "Your income transition" text at top left */}
            <text x="50" y="25" className="text-lg fill-gray-800 font-medium">Your income transition</text>
            
            {/* Background filled area under the curve */}
            <defs>
              <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" style={{ stopColor: '#D4A574', stopOpacity: 0.3 }} />
                <stop offset="100%" style={{ stopColor: '#D4A574', stopOpacity: 0.1 }} />
              </linearGradient>
            </defs>
            
            {/* Dotted horizontal line */}
            <line x1="50" y1="110" x2="280" y2="110" stroke="#CCCCCC" strokeWidth="1" strokeDasharray="3,3" />
            
            {/* Filled area under curve */}
            <motion.path
              d="M50 150 C120 150, 140 120, 180 110 C220 100, 280 60, 350 40 L350 160 L50 160 Z"
              fill="url(#areaGradient)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 1 }}
            />
            
            {/* Main growth curve */}
            <motion.path
              d="M50 150 C120 150, 140 120, 180 110 C220 100, 280 60, 350 40"
              stroke="#8B6F47"
              strokeWidth="3"
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 2, ease: "easeInOut" }}
            />
            
            {/* Data points */}
            <motion.circle
              cx="50"
              cy="150"
              r="4"
              fill="#8B6F47"
              stroke="white"
              strokeWidth="2"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.5, duration: 0.3 }}
            />
            <motion.circle
              cx="180"
              cy="110"
              r="4"
              fill="#8B6F47"
              stroke="white"
              strokeWidth="2"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 1.2, duration: 0.3 }}
            />
            <motion.circle
              cx="350"
              cy="40"
              r="4"
              fill="#8B6F47"
              stroke="white"
              strokeWidth="2"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 2, duration: 0.3 }}
            />
            
            {/* Trophy icon at the exact end point */}
            <motion.circle
              cx="350"
              cy="40"
              r="15"
              fill="#D4A574"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 2.2, duration: 0.5 }}
            />
            <motion.text
              x="350"
              y="46"
              textAnchor="middle"
              className="text-base fill-white"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 2.4, duration: 0.3 }}
            >
              🏆
            </motion.text>
            
            {/* Dotted vertical line from trophy */}
            <line x1="350" y1="55" x2="350" y2="160" stroke="#CCCCCC" strokeWidth="1" strokeDasharray="3,3" />
            
            {/* Time labels */}
            <text x="50" y="185" textAnchor="middle" className="text-sm fill-gray-700 font-medium">3 Days</text>
            <text x="180" y="185" textAnchor="middle" className="text-sm fill-gray-700 font-medium">7 Days</text>
            <text x="350" y="185" textAnchor="middle" className="text-sm fill-gray-700 font-medium">30 Days</text>
          </svg>

          {/* Text at bottom of grey container */}
          <motion.div
            className="text-center mt-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.5 }}
            onAnimationComplete={() => {
              // Enable bottom button when animation completes
              if (onSelectionChange) {
                onSelectionChange('viewed');
              }
            }}
          >
            <p className="text-gray-600 text-sm leading-relaxed">
              Based on GB's historical data, your goal is usually delayed at first, but after 1-2 weeks, you can reach your goal quickly!
            </p>
          </motion.div>
        </motion.div>
      </div>
    )
  },
  {
    id: 17,
    question: "",
    subtitle: "",
    options: [],
    customComponent: ({ onNext, navigate, onSelectionChange }) => (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] -mt-16">
        <motion.div
          className="w-full max-w-xl mx-auto flex flex-col items-center text-center px-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="w-full"
            onAnimationComplete={() => {
              // Enable bottom button when animation completes
              if (onSelectionChange) {
                onSelectionChange('viewed');
              }
            }}
          >
            <div className="flex items-center justify-center gap-2 mb-6">
              <div className="w-5 h-5 rounded-full bg-[#F4A261] flex items-center justify-center">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                  <motion.path
                    d="M20 6L9 17L4 12"
                    stroke="white"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ delay: 0.2, duration: 0.3, ease: "easeOut" }}
                  />
                </svg>
              </div>
              <div className="text-xl text-black">All done!</div>
            </div>
            <h2 className="text-[42px] sm:text-[48px] font-medium mb-6 leading-[1.1]">Thank you for<br />trusting us</h2>
            <p className="text-gray-600 text-xl mx-auto max-w-lg">
              We promise to always keep your personal information private and secure.
            </p>
          </motion.div>
        </motion.div>
      </div>
    )
  },
  {
    id: 18,
    question: "Please upload your logo",
    subtitle: "We'll add it to different files, such as customized invoices or contract templates.",
    options: [],
    customComponent: ({ onNext, onSelectionChange }) => <FileUploader onNext={onNext} onSelectionChange={onSelectionChange} />
  },
  {
    id: 19,
    question: "Do you also use a brand color?",
    subtitle: "If so, add these so we can customize your files to reflect your brand palette.",
    options: [],
    customComponent: ({ onNext, onSelectionChange }) => <ColorPicker onNext={onNext} onSelectionChange={onSelectionChange} />
  },
  {
    id: 20,
    question: "Our happy business owners",
    subtitle: "",
    options: [],
    customComponent: ({ onNext, onSelectionChange }) => (
      <div className="flex flex-col items-center w-full max-w-2xl mx-auto">
        <div className="flex gap-2 mb-8">
          {[1, 2, 3, 4, 5].map((_, i) => (
            <motion.svg
              key={i}
              width="32"
              height="32"
              className="sm:w-[40px] sm:h-[40px]"
              viewBox="0 0 24 24"
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.1 }}
            >
              <path
                d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                fill="#FFD700"
                stroke="#FFD700"
                strokeWidth="1"
              />
            </motion.svg>
          ))}
        </div>

        <motion.h2
          className="text-xl sm:text-2xl text-center mb-8 sm:mb-12 px-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          Gummybook was made for people like you
        </motion.h2>

        <motion.div
          className="flex items-center justify-center gap-2 mb-4 px-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
        >
          <div className="flex -space-x-4">
            <img className="w-12 h-12 rounded-full border-2 border-white" src="/images/onboarding/onb3.png" alt="User" />
            <img className="w-12 h-12 rounded-full border-2 border-white" src="/images/onboarding/onb5.png" alt="User" />
            <img className="w-12 h-12 rounded-full border-2 border-white" src="/images/onboarding/onb1.png" alt="User" />
          </div>
          <span className="text-sm text-gray-600">+ 1000 Gummybook users</span>
        </motion.div>

        <div className="w-full max-w-lg space-y-4 px-4">
          <motion.div
            className="bg-gray-200 rounded-xl p-4 text-left"
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.0 }}
          >
            <div className="flex items-center gap-3 mb-2">
              <img className="w-10 h-10 rounded-full" src="/images/onboarding/onb4.png" alt="Marley Bryle" />
              <div>
                <div className="font-medium">Marley Bryle</div>
                <div className="flex">
                  {Array(5).fill(null).map((_, i) => (
                    <svg key={i} width="16" height="16" viewBox="0 0 24 24">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="#FFD700" />
                    </svg>
                  ))}
                </div>
              </div>
            </div>
            <p className="text-sm leading-relaxed">
              "I finally feel like I have control of my business! Thought it'd never see the light of day lol."
            </p>
          </motion.div>

          <motion.div
            className="bg-gray-200 rounded-xl p-4 text-left"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.2 }}
            onAnimationComplete={() => {
              // Enable bottom button when animation completes
              if (onSelectionChange) {
                onSelectionChange('viewed');
              }
            }}
          >
            <div className="flex items-center gap-3 mb-2">
              <img className="w-10 h-10 rounded-full" src="/images/onboarding/onb2.png" alt="Benny Marcs" />
              <div>
                <div className="font-medium">Jennifer Vong</div>
                <div className="flex">
                  {Array(5).fill(null).map((_, i) => (
                    <svg key={i} width="16" height="16" viewBox="0 0 24 24">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="#FFD700" />
                    </svg>
                  ))}
                </div>
              </div>
            </div>
            <p className="text-sm leading-relaxed">
              "I love the simplicity of Gummybook, and also how the emails don't hit spam like other sites I used. It's made managing my business THAT much easier."
            </p>
          </motion.div>
        </div>
      </div>
    )
  },
  {
    id: 21,
    question: "",
    subtitle: "",
    options: [],
    customComponent: ({ onNext, onSelectionChange }) => (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        <motion.div
          className="text-center flex flex-col items-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Circular animation with hand */}
          <motion.div
            className="relative w-80 h-80 mb-8"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1, ease: "easeOut" }}
          >
            <svg viewBox="0 0 320 320" className="w-full h-full">
              {/* Gradient definitions */}
              <defs>
                <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" style={{ stopColor: '#F4D4E8', stopOpacity: 0.8 }} />
                  <stop offset="50%" style={{ stopColor: '#EDD4F4', stopOpacity: 0.8 }} />
                  <stop offset="100%" style={{ stopColor: '#D4E4FC', stopOpacity: 0.8 }} />
                </linearGradient>
              </defs>
              
              {/* Animated gradient ring */}
              <motion.circle
                cx="160"
                cy="160"
                r="120"
                fill="none"
                stroke="url(#ringGradient)"
                strokeWidth="40"
                initial={{ pathLength: 0, rotate: 0 }}
                animate={{ pathLength: 1, rotate: 360 }}
                transition={{ 
                  pathLength: { duration: 2, ease: "easeInOut" },
                  rotate: { duration: 8, repeat: Infinity, ease: "linear" }
                }}
                style={{ transformOrigin: "160px 160px" }}
              />
              
              {/* Small dots around the circle */}
              {[...Array(12)].map((_, index) => {
                const angle = (index * 30) * (Math.PI / 180);
                const x = 160 + Math.cos(angle) * 140;
                const y = 160 + Math.sin(angle) * 140;
                return (
                  <motion.circle
                    key={index}
                    cx={x}
                    cy={y}
                    r="3"
                    fill="#999"
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 + index * 0.1, duration: 0.3 }}
                  />
                );
              })}
              
              {/* White center circle */}
              <motion.circle
                cx="160"
                cy="160"
                r="80"
                fill="white"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5, duration: 0.6, ease: "easeOut" }}
              />
              
              {/* Touch ID image */}
              <motion.image
                x="120"
                y="120"
                width="80"
                height="80"
                href="/images/onboarding/touchid.png"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1.5, duration: 0.8 }}
              />
            </svg>
          </motion.div>
          
          {/* All done! text with checkmark */}
          <motion.div
            className="flex items-center gap-2 mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.5, duration: 0.6 }}
          >
            <div className="w-6 h-6 rounded-full bg-[#D4A574] flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <motion.path
                  d="M20 6L9 17L4 12"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: 2.7, duration: 0.4 }}
                />
              </svg>
            </div>
            <span className="text-lg font-medium text-[#D4A574]">All done!</span>
          </motion.div>
          
          <motion.h1 
            className="text-4xl font-bold mb-16"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 3, duration: 0.6 }}
            onAnimationComplete={() => {
              // Enable bottom button when animation completes
              if (onSelectionChange) {
                onSelectionChange('viewed');
              }
            }}
          >
            Time to generate<br />your custom profile!
          </motion.h1>
        </motion.div>
      </div>
    )
  },
  {
    id: 22,
    question: "",
    subtitle: "",
    options: [],
    slideType: 'loading',
    customComponent: ({ onNext }) => <LoadingSlide text="Analyzing your answers.." />
  },
  {
    id: 23,
    question: "",
    subtitle: "",
    options: [],
    slideType: 'congratulations',
    customComponent: ({ onNext, navigate, answers }) => (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        <motion.div
          className="text-center flex flex-col items-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          onAnimationComplete={() => {
            // First burst (left side)
            confetti({
              particleCount: 50,
              angle: 60,
              spread: 80,
              origin: { x: 0 },
              colors: ['#FF1461', '#18FF92', '#5A87FF', '#FBF38C']
            });

            // Second burst (right side)
            setTimeout(() => {
              confetti({
                particleCount: 50,
                angle: 120,
                spread: 80,
                origin: { x: 1 },
                colors: ['#FF1461', '#18FF92', '#5A87FF', '#FBF38C']
              });
            }, 150);
          }}
        >
          <motion.div 
            className="w-16 h-16 bg-black rounded-full flex items-center justify-center mb-6"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", duration: 0.6, delay: 0.2 }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <motion.path
                d="M20 6L9 17L4 12"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.6, delay: 0.8 }}
              />
            </svg>
          </motion.div>
          
          <motion.h1 
            className="text-4xl font-bold mb-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            Congratulations
          </motion.h1>
          <motion.p
            className="text-2xl mb-16"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
          >
            your custom profile is ready!
          </motion.p>
        </motion.div>

        <motion.button
          className="w-full max-w-xl py-4 px-6 rounded-full text-center font-medium bg-black text-white transition-all relative overflow-hidden"
          onClick={async () => {
            console.log('🎯 Starting onboarding completion...');
            try {
              const { data: { user } } = await supabase.auth.getUser();
              if (user) {
                console.log('📝 Updating onboarding_completed for user:', user.id);
                // First, update the critical onboarding completion flag
                const { error: onboardingError } = await supabase
                  .from('profiles')
                  .update({
                    onboarding_completed: true,
                    updated_at: new Date().toISOString()
                  })
                  .eq('id', user.id);
                
                if (onboardingError) {
                  console.error('❌ Failed to update onboarding_completed:', onboardingError);
                } else {
                  console.log('✅ Successfully updated onboarding_completed');
                }
                
                // Then try to update the tour flag separately (might fail if column doesn't exist)
                console.log('🎯 Attempting to set should_start_tour...');
                try {
                  const { error: tourError } = await supabase
                    .from('profiles')
                    .update({
                      should_start_tour: true,
                      updated_at: new Date().toISOString()
                    })
                    .eq('id', user.id);
                  
                  if (tourError) {
                    console.log('⚠️ Tour column update failed:', tourError);
                    localStorage.setItem('gummybook_should_start_tour', 'true');
                  } else {
                    console.log('✅ Successfully set should_start_tour');
                  }
                } catch (tourError) {
                  console.log('⚠️ Tour column update failed (columns may not exist yet):', tourError);
                  // Set localStorage as fallback for tour
                  localStorage.setItem('gummybook_should_start_tour', 'true');
                }
              }
              // Always set localStorage as fallback
              localStorage.setItem('gummybook_onboarding_completed', 'true');
              localStorage.setItem('gummybook_should_start_tour', 'true');
              console.log('🚀 Navigating to dashboard...');
              navigate('/dashboard');
            } catch (error) {
              console.error('❌ Error completing onboarding:', error);
              // Even if database update fails, set localStorage and continue
              localStorage.setItem('gummybook_onboarding_completed', 'true');
              localStorage.setItem('gummybook_should_start_tour', 'true');
              console.log('🚀 Navigating to dashboard (fallback)...');
              navigate('/dashboard');
            }
          }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
        >
          <div className="flex items-center justify-center gap-2">
            <span>Let's get started!</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </motion.button>
      </div>
    )
  },
  {
    id: 24,
    question: "",
    subtitle: "",
    options: [],
    customComponent: ({ onNext, onSelectionChange }) => <AccomplishmentInputSlide onNext={onNext} onSelectionChange={onSelectionChange} />
  }
];

const Onboarding = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [hoveredButton, setHoveredButton] = useState<string | null>(null);
  const [loadingText, setLoadingText] = useState("Analyzing your answers..");
  const navigate = useNavigate();
  const [rippleEffect, setRippleEffect] = useState({ x: 0, y: 0, active: false, buttonId: '' });
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("Almost finished! ✨");
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  const fireConfetti = () => {
    // First burst (left side)
    confetti({
      particleCount: 50,
      angle: 60,
      spread: 80,
      origin: { x: 0 },
      colors: ['#FF1461', '#18FF92', '#5A87FF', '#FBF38C']
    });

    // Second burst (right side)
    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 80,
        origin: { x: 1 },
        colors: ['#FF1461', '#18FF92', '#5A87FF', '#FBF38C']
      });
    }, 150);
  };

  const saveAnswersToDatabase = async (updatedAnswers: Record<number, string>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        await supabase
          .from('profiles')
          .update({
            onboarding_answers: updatedAnswers,
            updated_at: new Date().toISOString()
          })
          .eq('id', user.id);
      }
    } catch (error) {
      console.error('Error saving onboarding answers:', error);
    }
  };

  const handleNextFromAnimationSlide = async () => {
    const updatedAnswers = {
      ...answers,
      [slides[currentSlide].id]: 'viewed'
    };
    
    setAnswers(updatedAnswers);
    
    // If this is the last slide (congratulations), save answers and navigate to dashboard
    if (currentSlide === slides.length - 1) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (user) {
          // First, update the critical onboarding completion flag
          await supabase
            .from('profiles')
            .update({
              onboarding_answers: updatedAnswers,
              onboarding_completed: true,
              updated_at: new Date().toISOString()
            })
            .eq('id', user.id);
          
          // Then try to update the tour flag separately (might fail if column doesn't exist)
          try {
            await supabase
              .from('profiles')
              .update({
                should_start_tour: true,
                updated_at: new Date().toISOString()
              })
              .eq('id', user.id);
          } catch (tourError) {
            console.log('Tour column update failed (columns may not exist yet):', tourError);
            // Set localStorage as fallback for tour
            localStorage.setItem('gummybook_should_start_tour', 'true');
          }
        }
        
        // Always set localStorage as fallback
        localStorage.setItem('gummybook_onboarding_completed', 'true');
        localStorage.setItem('gummybook_should_start_tour', 'true');
        navigate('/dashboard');
      } catch (error) {
        console.error('Error completing onboarding:', error);
        // Even if database update fails, set localStorage and continue
        localStorage.setItem('gummybook_onboarding_completed', 'true');
        localStorage.setItem('gummybook_should_start_tour', 'true');
        navigate('/dashboard');
      }
    } else {
      // Save answers progressively
      await saveAnswersToDatabase(updatedAnswers);
      setCurrentSlide(prev => prev + 1);
    }
  };

  useEffect(() => {
    // Clear any existing toasts when slide changes
    setShowToast(false);

    // Removed "Almost finished!" toast logic
    // Removed "Finish line!" toast and confetti logic

    // Auto-advance logic for loading slide type
    if (slides[currentSlide]?.slideType === 'loading') {
      const texts = [
        "Analyzing your answers..",
        "Setting up your personalized dashboard..",
        "Preparing your custom templates..",
        "Almost ready to rock.."
      ];
      
      let currentIndex = 0;
      const interval = setInterval(() => {
        currentIndex = (currentIndex + 1) % texts.length;
        setLoadingText(texts[currentIndex]);
      }, 1500);
      
      // Auto-advance after all texts have been shown
      const timeout = setTimeout(() => {
        setCurrentSlide(prev => prev + 1);
      }, 1500 * (texts.length + 1));
      
      return () => {
        clearInterval(interval);
        clearTimeout(timeout);
      };
    }

    // No cleanup needed for toast timers since they're removed
    return () => {};
  }, [currentSlide]);

  // Additional effect to cleanup toast when component unmounts
  useEffect(() => {
    return () => {
      setShowToast(false);
    };
  }, []);

  // Effect to update dynamic goal text in slide 10
  useEffect(() => {
    if (slides[currentSlide]?.id === 10) { // Check if we're on slide with ID 10
      // Update income goal
      const incomeElement = document.getElementById('dynamic-income-goal');
      if (incomeElement) {
        const incomeGoal = answers[8];
        const incomeMap: Record<string, string> = {
          'casual': '$1k per month',
          'formal': '$5k per month',
          'creative': '$10k per month',
          'direct': '$50k per month'
        };
        const incomeText = (incomeMap[incomeGoal] || incomeGoal || 'your income goal').toLowerCase();
        incomeElement.textContent = incomeText;
      }

      // Update bigger goal
      const biggerGoalElement = document.getElementById('dynamic-bigger-goal');
      if (biggerGoalElement) {
        const biggerGoal = answers[9];
        const biggerGoalMap: Record<string, string> = {
          'financial_freedom': 'financial freedom',
          'time_freedom': 'time freedom', 
          'location_freedom': 'location freedom'
        };
        const biggerGoalText = biggerGoalMap[biggerGoal] || biggerGoal || 'your bigger goal';
        biggerGoalElement.textContent = biggerGoalText.toLowerCase();
      }
    }
  }, [currentSlide, answers]);

  const calculateProgress = (slideIndex: number) => {
    // Simple linear progress: current slide / total slides * 100
    const totalSlides = slides.length;
    const progress = ((slideIndex + 1) / totalSlides) * 100;
    return Math.min(progress, 100); // Cap at 100%
  };

  const handleBack = () => {
    if (currentSlide === 0) {
      // If we're on the first slide, navigate away from onboarding
      navigate(-1);
    } else {
      // Only remove the current slide's answer, keep the previous
      setAnswers(prev => {
        const newAnswers = { ...prev };
        delete newAnswers[slides[currentSlide].id];
        return newAnswers;
      });
      // Go to previous slide
      setCurrentSlide(prev => prev - 1);
      // Reset all interaction states completely
      setRippleEffect({ x: 0, y: 0, active: false, buttonId: '' });
      setHoveredButton(null);
      setSelectedOption(null);
      setIsTransitioning(false);
    }
  };

  const handleRipple = (e: React.MouseEvent<HTMLButtonElement>, optionId: string) => {
    // Only set ripple for the clicked button
    const button = e.currentTarget;
    const rect = button.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Clear any existing ripple first
    setRippleEffect({ x: 0, y: 0, active: false, buttonId: '' });
    
    // Set new ripple after a tiny delay
    setTimeout(() => {
      setRippleEffect({ x, y, active: true, buttonId: optionId });
    }, 10);
    
    // Reset ripple effect after animation
    setTimeout(() => {
      setRippleEffect(prev => ({ ...prev, active: false }));
    }, 700);
  };

  const handleOptionSelect = async (optionId: string) => {
    if (isTransitioning) return;
    
    // Clear any existing ripple effects first
    setRippleEffect({ x: 0, y: 0, active: false, buttonId: '' });
    setHoveredButton(null);
    
    // Store the selected option but don't advance slide
    setSelectedOption(optionId);
  };

  const handleContinue = async () => {
    if (isTransitioning || !selectedOption) return;
    setIsTransitioning(true);
    
    // Store the answer
    const updatedAnswers = {
      ...answers,
      [slides[currentSlide].id]: selectedOption
    };
    
    setAnswers(updatedAnswers);

    // Save answers progressively
    await saveAnswersToDatabase(updatedAnswers);

    // Move to next slide
    setCurrentSlide(prev => prev + 1);
    setSelectedOption(null); // Reset selection for next slide
    
    setIsTransitioning(false);
  };

  const currentSlideData = slides[currentSlide];
  const isLoadingSlide = currentSlideData?.slideType === 'loading';
  const hasCustomComponent = !!currentSlideData.customComponent;
  const isRevenueSlide = currentSlideData?.id === 6; // Revenue picker slide
  const isGoalRealisticSlide = currentSlideData?.id === 10; // Goal realistic slide
  const isLongTermResultsSlide = currentSlideData?.id === 5; // Gummybook creates long-term results slide
  const isTimeframeSlide = currentSlideData?.id === 11; // Timeframe slide
  const isCustomBottomButtonSlide = [12, 16, 17, 18, 19, 20, 21].includes(currentSlideData?.id); // Custom slides with bottom buttons (excluding slide 15)
  const showBottomButton = !isLoadingSlide && (!hasCustomComponent || isRevenueSlide || isGoalRealisticSlide || isLongTermResultsSlide || isTimeframeSlide || isCustomBottomButtonSlide) && (currentSlideData.options.length > 0 || isRevenueSlide || isGoalRealisticSlide || isLongTermResultsSlide || isTimeframeSlide || isCustomBottomButtonSlide);
  const isBottomButtonEnabled = selectedOption !== null;

  // Helper function to get dynamic question text
  const getDynamicQuestion = (slide: OnboardingSlide): string => {
    // No longer need to process slide 10 since it has empty question
    return slide.question;
  };
  
  const renderCustomComponent = () => {
    if (!currentSlideData.customComponent) return null;

    // Handle loading slide type
    if (currentSlideData.slideType === 'loading') {
      return <LoadingSlide text={loadingText} />;
    } 
    
    // Handle congratulations slide type
    if (currentSlideData.slideType === 'congratulations') {
      return currentSlideData.customComponent({ onNext: handleNextFromAnimationSlide, navigate, answers });
    }

    // Handle revenue picker slide with selection callback
    if (isRevenueSlide) {
      return currentSlideData.customComponent({ 
        onNext: async (value?: string) => {
          const updatedAnswers = {
            ...answers,
            [currentSlideData.id]: value || 'viewed'
          };
          
          setAnswers(updatedAnswers);
          
          // Save answers progressively
          await saveAnswersToDatabase(updatedAnswers);
          
          setCurrentSlide(prev => prev + 1);
        },
        navigate,
        answers,
        onSelectionChange: (value: string) => {
          setSelectedOption(value);
        }
      });
    }

    // Handle goal realistic slide with selection callback
    if (isGoalRealisticSlide) {
      return currentSlideData.customComponent({ 
        onNext: async (value?: string) => {
          const updatedAnswers = {
            ...answers,
            [currentSlideData.id]: value || 'viewed'
          };
          
          setAnswers(updatedAnswers);
          
          // Save answers progressively
          await saveAnswersToDatabase(updatedAnswers);
          
          setCurrentSlide(prev => prev + 1);
        },
        navigate,
        answers,
        onSelectionChange: (value: string) => {
          setSelectedOption(value);
        }
      });
    }

    // Handle long-term results slide with selection callback
    if (isLongTermResultsSlide) {
      return currentSlideData.customComponent({ 
        onNext: async (value?: string) => {
          const updatedAnswers = {
            ...answers,
            [currentSlideData.id]: value || 'viewed'
          };
          
          setAnswers(updatedAnswers);
          
          // Save answers progressively
          await saveAnswersToDatabase(updatedAnswers);
          
          setCurrentSlide(prev => prev + 1);
        },
        navigate,
        answers,
        onSelectionChange: (value: string) => {
          setSelectedOption(value);
        }
      });
    }

    // Handle timeframe slide with selection callback
    if (isTimeframeSlide) {
      return currentSlideData.customComponent({ 
        onNext: async (value?: string) => {
          const updatedAnswers = {
            ...answers,
            [currentSlideData.id]: value || 'viewed'
          };
          
          setAnswers(updatedAnswers);
          
          // Save answers progressively
          await saveAnswersToDatabase(updatedAnswers);
          
          setCurrentSlide(prev => prev + 1);
        },
        navigate,
        answers,
        onSelectionChange: (value: string) => {
          setSelectedOption(value);
        }
      });
    }

    // Handle custom bottom button slides with selection callback
    if (isCustomBottomButtonSlide) {
      return currentSlideData.customComponent({ 
        onNext: async (value?: string) => {
          const updatedAnswers = {
            ...answers,
            [currentSlideData.id]: value || 'viewed'
          };
          
          setAnswers(updatedAnswers);
          
          // Save answers progressively
          await saveAnswersToDatabase(updatedAnswers);
          
          setCurrentSlide(prev => prev + 1);
        },
        navigate,
        answers,
        onSelectionChange: (value: string) => {
          setSelectedOption(value);
        }
      });
    }

    // Handle all other custom components
    return currentSlideData.customComponent({ 
      onNext: async (value?: string) => {
        const updatedAnswers = {
          ...answers,
          [currentSlideData.id]: value || 'viewed'
        };
        
        setAnswers(updatedAnswers);
        
        // Save answers progressively
        await saveAnswersToDatabase(updatedAnswers);
        
        setCurrentSlide(prev => prev + 1);
      },
      navigate,
      answers
    });
  };

  // Reset selected option when slide changes and clear any stale state
  useEffect(() => {
    // Clear all states immediately
    setSelectedOption(null);
    setHoveredButton(null);
    setRippleEffect({ x: 0, y: 0, active: false, buttonId: '' });
    setIsTransitioning(false);
    
    // Reset zoom level on mobile devices when slide changes
    const resetZoomOnMobile = () => {
      const isMobile = window.innerWidth < 640;
      if (isMobile) {
        // Reset scroll position to top-left
        window.scrollTo(0, 0);
        document.documentElement.scrollTop = 0;
        document.documentElement.scrollLeft = 0;
        document.body.scrollTop = 0;
        document.body.scrollLeft = 0;
        
        // Get the current viewport meta tag
        let viewportMeta = document.querySelector('meta[name="viewport"]') as HTMLMetaElement;
        
        if (viewportMeta) {
          // Temporarily change the viewport to reset zoom
          const originalContent = viewportMeta.content;
          viewportMeta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
          
          // Restore original viewport settings after a brief moment
          setTimeout(() => {
            viewportMeta.content = originalContent;
            // Ensure scroll position is still at top after viewport reset
            window.scrollTo(0, 0);
          }, 100);
        }
      }
    };
    
    resetZoomOnMobile();
  }, [currentSlide]);

  // Additional effect to clear hover state whenever selectedOption changes
  useEffect(() => {
    if (selectedOption) {
      setHoveredButton(null);
    }
  }, [selectedOption]);

  // Prevent body scrolling on desktop, allow on mobile
  useEffect(() => {
    const isMobile = window.innerWidth < 640;
    
    if (!isMobile) {
      // Disable scrolling on desktop only
      document.body.style.overflow = 'hidden';
      document.body.style.height = '100vh';
    }
    
    return () => {
      // Re-enable scrolling when component unmounts
      document.body.style.overflow = 'auto';
      document.body.style.height = 'auto';
    };
  }, []);

  return (
    <div className="h-screen overflow-hidden sm:overflow-hidden overflow-y-auto bg-white [&>#dock]:hidden [&>.fixed.bottom-6.right-6]:hidden">
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-50 backdrop-blur-xl bg-white/60 dark:bg-black/60 text-black dark:text-white px-6 py-3 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] flex items-center gap-2 border border-white/20"
            style={{
              WebkitBackdropFilter: 'blur(16px)',
              boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.1)'
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="#22c55e" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M8 12L11 15L16 10" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="font-medium text-sm">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="h-full flex flex-col p-4 sm:p-6 pb-24">
        <div className="flex items-center space-x-4 mb-6 flex-shrink-0">
          <button 
            onClick={handleBack}
            disabled={currentSlide === 0}
            className={`w-10 h-10 flex items-center justify-center rounded-full bg-[#F8F8F8] transition-colors
              ${currentSlide === 0 
                ? 'opacity-50 cursor-not-allowed' 
                : 'hover:bg-[#F0F0F0] cursor-pointer'}`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="#666666" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>

          <div className="w-full h-[1.5px] bg-gray-200 rounded-full">
            <div 
              className="h-full bg-black rounded-full transition-all duration-300"
              style={{ width: `${calculateProgress(currentSlide)}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-hidden sm:overflow-hidden overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide}
              initial={{ 
                transform: 'translateX(100%)',
                opacity: 0
              }}
              animate={{ 
                transform: 'translateX(0%)',
                opacity: 1
              }}
              exit={{ 
                transform: 'translateX(-100%)',
                opacity: 0
              }}
              transition={{ 
                duration: 0.2,
                ease: [0.22, 1, 0.36, 1],
                delay: 0.05
              }}
              className="h-full flex flex-col"
            >
              <div className="mb-6 flex-shrink-0">
                <h1 className="text-[28px] sm:text-[38px] font-bold mb-2 leading-tight">{getDynamicQuestion(currentSlideData)}</h1>
                <p className="text-gray-600">
                  {currentSlideData.subtitle}
                </p>
              </div>

              <div className="flex-1 overflow-hidden sm:overflow-hidden overflow-y-auto px-4">
                {currentSlideData.customComponent ? (
                  <div className="h-full overflow-x-hidden overflow-y-auto sm:overflow-y-hidden">
                    {renderCustomComponent()}
                  </div>
                ) : (
                  <div className="flex flex-col justify-start items-center h-full w-full pt-12">
                    <div className="w-full max-w-md space-y-3 max-h-[65vh] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent pb-24 px-4" style={{ scrollBehavior: 'smooth', touchAction: 'pan-y' }}>
                      {currentSlideData.options.map((option) => {
                        // Helper function to get custom icons for slide 2 (business duration), slide 3 (social media), and slide 4 (tracking apps)
                        const getIconForOption = (optionId: string) => {
                          if (currentSlideData.id === 2) {
                            // Business duration slide with dot icons
                            switch (optionId) {
                              case '0_2_years':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <div className="w-3 h-3 bg-gray-800 rounded-full"></div>
                                  </div>
                                );
                              case '3_5_years':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <div className="flex flex-col items-center gap-0.5">
                                      <div className="w-1.5 h-1.5 bg-gray-800 rounded-full"></div>
                                      <div className="flex gap-1">
                                        <div className="w-1.5 h-1.5 bg-gray-800 rounded-full"></div>
                                        <div className="w-1.5 h-1.5 bg-gray-800 rounded-full"></div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              case '6_plus_years':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <div className="grid grid-cols-2 gap-0.5">
                                      <div className="w-1 h-1 bg-gray-800 rounded-full"></div>
                                      <div className="w-1 h-1 bg-gray-800 rounded-full"></div>
                                      <div className="w-1 h-1 bg-gray-800 rounded-full"></div>
                                      <div className="w-1 h-1 bg-gray-800 rounded-full"></div>
                                      <div className="w-1 h-1 bg-gray-800 rounded-full"></div>
                                      <div className="w-1 h-1 bg-gray-800 rounded-full"></div>
                                    </div>
                                  </div>
                                );
                              default:
                                return null;
                            }
                          } else if (currentSlideData.id === 3) {
                            // Social media slide with image placeholders
                            switch (optionId) {
                              case 'podcast':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <img 
                                      src="/images/onboarding/podcast.png" 
                                      alt="Podcast" 
                                      className="w-6 h-6 object-contain"
                                      onError={(e) => {
                                        (e.currentTarget as HTMLElement).style.display = 'none';
                                        (e.currentTarget.nextElementSibling as HTMLElement)!.style.display = 'block';
                                      }}
                                    />
                                    <span className="text-xs font-bold text-gray-800 hidden">PC</span>
                                  </div>
                                );
                              case 'tv':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <img 
                                      src="/images/onboarding/tv.png" 
                                      alt="TV" 
                                      className="w-6 h-6 object-contain"
                                      onError={(e) => {
                                        (e.currentTarget as HTMLElement).style.display = 'none';
                                        (e.currentTarget.nextElementSibling as HTMLElement)!.style.display = 'block';
                                      }}
                                    />
                                    <span className="text-xs font-bold text-gray-800 hidden">TV</span>
                                  </div>
                                );
                              case 'google':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <img 
                                      src="/images/onboarding/google.png" 
                                      alt="Google" 
                                      className="w-6 h-6 object-contain"
                                      onError={(e) => {
                                        (e.currentTarget as HTMLElement).style.display = 'none';
                                        (e.currentTarget.nextElementSibling as HTMLElement)!.style.display = 'block';
                                      }}
                                    />
                                    <span className="text-xs font-bold text-gray-800 hidden">GO</span>
                                  </div>
                                );
                              case 'instagram':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <img 
                                      src="/images/onboarding/instagram.png" 
                                      alt="Instagram" 
                                      className="w-6 h-6 object-contain"
                                      onError={(e) => {
                                        (e.currentTarget as HTMLElement).style.display = 'none';
                                        (e.currentTarget.nextElementSibling as HTMLElement)!.style.display = 'block';
                                      }}
                                    />
                                    <span className="text-xs font-bold text-gray-800 hidden">IG</span>
                                  </div>
                                );
                              case 'facebook':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <img 
                                      src="/images/onboarding/facebook.png" 
                                      alt="Facebook" 
                                      className="w-6 h-6 object-contain"
                                      onError={(e) => {
                                        (e.currentTarget as HTMLElement).style.display = 'none';
                                        (e.currentTarget.nextElementSibling as HTMLElement)!.style.display = 'block';
                                      }}
                                    />
                                    <span className="text-xs font-bold text-gray-800 hidden">FB</span>
                                  </div>
                                );
                              case 'reddit':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <img 
                                      src="/images/onboarding/reddit.png" 
                                      alt="Reddit" 
                                      className="w-6 h-6 object-contain"
                                      onError={(e) => {
                                        (e.currentTarget as HTMLElement).style.display = 'none';
                                        (e.currentTarget.nextElementSibling as HTMLElement)!.style.display = 'block';
                                      }}
                                    />
                                    <span className="text-xs font-bold text-gray-800 hidden">RD</span>
                                  </div>
                                );
                              case 'youtube':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <img 
                                      src="/images/onboarding/youtube.png" 
                                      alt="YouTube" 
                                      className="w-6 h-6 object-contain"
                                      onError={(e) => {
                                        (e.currentTarget as HTMLElement).style.display = 'none';
                                        (e.currentTarget.nextElementSibling as HTMLElement)!.style.display = 'block';
                                      }}
                                    />
                                    <span className="text-xs font-bold text-gray-800 hidden">YT</span>
                                  </div>
                                );
                              case 'tiktok':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <img 
                                      src="/images/onboarding/tiktok.png" 
                                      alt="TikTok" 
                                      className="w-6 h-6 object-contain"
                                      onError={(e) => {
                                        (e.currentTarget as HTMLElement).style.display = 'none';
                                        (e.currentTarget.nextElementSibling as HTMLElement)!.style.display = 'block';
                                      }}
                                    />
                                    <span className="text-xs font-bold text-gray-800 hidden">TT</span>
                                  </div>
                                );
                              default:
                                return null;
                            }
                          } else if (currentSlideData.id === 4) {
                            // Tracking apps slide with thumbs up/down icons
                            switch (optionId) {
                              case 'no':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <HandThumbDownIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              case 'yes':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <HandThumbUpIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              default:
                                return null;
                            }
                          } else if (currentSlideData.id === 7) {
                            // Business type slide with business icons
                            switch (optionId) {
                              case 'real_life':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <BuildingStorefrontIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              case 'online':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <WifiIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              default:
                                return null;
                            }
                          } else if (currentSlideData.id === 8) {
                            // Realistic goal slide with income icons
                            switch (optionId) {
                              case 'casual':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <BanknotesIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              case 'formal':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <CurrencyDollarIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              case 'creative':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <ChartBarIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              case 'direct':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <TrophyIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              default:
                                return null;
                            }
                          } else if (currentSlideData.id === 9) {
                            // Motivation slide with freedom icons
                            switch (optionId) {
                              case 'financial_freedom':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <BanknotesIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              case 'time_freedom':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <ClockIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              case 'location_freedom':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <GlobeAltIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              default:
                                return null;
                            }
                          } else if (currentSlideData.id === 13) {
                            // Stopping goals slide with barrier icons
                            switch (optionId) {
                              case 'consistency':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <ArrowPathIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              case 'organization':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <ArchiveBoxIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              case 'support':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <UserGroupIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              case 'busy_schedule':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <CalendarIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              default:
                                return null;
                            }
                          } else if (currentSlideData.id === 14) {
                            // Business help slide with service icons
                            switch (optionId) {
                              case 'client_management':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <UserGroupIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              case 'communication_tools':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <ChatBubbleLeftRightIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              case 'invoicing_payments':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <CreditCardIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              case 'project_management':
                                return (
                                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                    <FolderIcon className="w-5 h-5 text-gray-800" />
                                  </div>
                                );
                              default:
                                return null;
                            }
                          }
                          return null;
                        };

                        const icon = getIconForOption(option.id);
                        const isSlideWithIcons = currentSlideData.id === 2 || currentSlideData.id === 3 || currentSlideData.id === 4 || currentSlideData.id === 7 || currentSlideData.id === 8 || currentSlideData.id === 9 || currentSlideData.id === 13 || currentSlideData.id === 14;

                        return (
                          <motion.button
                            key={`${currentSlide}-${option.id}`}
                            className={`w-full py-4 px-6 rounded-xl font-medium transition-all relative
                              ${isSlideWithIcons ? 'text-left' : 'text-center'}
                              ${selectedOption === option.id
                                ? 'bg-black text-white' 
                                : hoveredButton === option.id && selectedOption !== option.id
                                ? 'bg-black text-white'
                                : 'bg-gray-100 text-gray-900'}`}
                            style={{
                              // Disable CSS hover when we have a selected option or when this button is not the hovered one
                              ...(selectedOption || (hoveredButton && hoveredButton !== option.id) ? {} : {})
                            }}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              // Immediately clear all hover states
                              setHoveredButton(null);
                              setTimeout(() => setHoveredButton(null), 0); // Double-clear to ensure it sticks
                              handleRipple(e, option.id);
                              handleOptionSelect(option.id);
                            }}
                            onMouseEnter={() => {
                              // Only set hover if no option is selected and this isn't the selected option
                              if (!selectedOption || selectedOption !== option.id) {
                                setHoveredButton(option.id);
                              }
                            }}
                            onMouseLeave={() => {
                              setHoveredButton(null);
                            }}
                            onTouchStart={(e) => {
                              e.preventDefault();
                              setHoveredButton(null); // Clear hover state on touch
                            }}
                            onFocus={() => {
                              // Clear hover state on focus to prevent conflicts
                              if (selectedOption !== option.id) {
                                setHoveredButton(null);
                              }
                            }}
                            onBlur={() => {
                              setHoveredButton(null);
                            }}
                            whileHover={{ scale: selectedOption ? 1 : 1.01 }}
                            whileTap={{ scale: 0.98 }}
                          >
                            {isSlideWithIcons && icon ? (
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="flex-shrink-0">{icon}</div>
                                <span className="truncate">{option.label}</span>
                              </div>
                            ) : (
                              <span className="truncate">{option.label}</span>
                            )}
                            {rippleEffect.active && rippleEffect.buttonId === option.id && (
                              <motion.span
                                initial={{ scale: 0, opacity: 0.35 }}
                                animate={{ scale: 4, opacity: 0 }}
                                transition={{ duration: 0.7, ease: "easeOut" }}
                                className="absolute bg-white/40 rounded-full w-8 h-8 pointer-events-none overflow-hidden"
                                style={{
                                  left: rippleEffect.x - 16,
                                  top: rippleEffect.y - 16,
                                }}
                              />
                            )}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Fixed bottom button */}
      {showBottomButton && (
        <motion.div 
          className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-100 p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
        >
          <motion.button
            onClick={handleContinue}
            disabled={!isBottomButtonEnabled || isTransitioning}
            className={`w-full py-4 px-8 rounded-full font-medium transition-all relative overflow-hidden shadow-lg text-lg
              ${isBottomButtonEnabled && !isTransitioning
                ? 'bg-black text-white hover:bg-gray-900 cursor-pointer' 
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
            whileHover={isBottomButtonEnabled ? { scale: 1.02 } : {}}
            whileTap={isBottomButtonEnabled ? { scale: 0.98 } : {}}
          >
            Continue
          </motion.button>
        </motion.div>
      )}
    </div>
  );
};

export default Onboarding; 
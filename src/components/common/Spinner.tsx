import { useState, useEffect } from 'react';

interface SpinnerProps {
  size?: string;
  color?: string;
  delayMs?: number;
}

export default function Spinner({ 
  size = "h-8 w-8", 
  color = "border-black",
  delayMs = 300
}: SpinnerProps) {
  const [showSpinner, setShowSpinner] = useState(false);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSpinner(true);
    }, delayMs);
    
    return () => clearTimeout(timer);
  }, [delayMs]);
  
  if (!showSpinner) return null;
  
  return (
    <div
      className={`animate-spin rounded-full ${size} border-t-2 border-b-2 ${color}`}
      role="status"
      aria-label="loading"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
} 
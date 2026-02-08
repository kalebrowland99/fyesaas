import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook that provides debounced value updates
 * @param initialValue The initial value
 * @param delay Delay in milliseconds before updating the debounced value
 * @returns [value, debouncedValue, setValue] where setValue is the function to call for debounced updates
 */
export function useDebounce<T>(initialValue: T, delay: number = 500): [T, T, (newValue: T) => void] {
  const [value, setValue] = useState<T>(initialValue);
  const [debouncedValue, setDebouncedValue] = useState<T>(initialValue);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup function
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  // The debounce update function
  const debouncedSetValue = useCallback((newValue: T) => {
    setValue(newValue);
    
    // Clear existing timer
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    
    // Set a new timer for updating the debounced value
    timerRef.current = setTimeout(() => {
      setDebouncedValue(newValue);
    }, delay);
  }, [delay]);

  return [value, debouncedValue, debouncedSetValue];
} 
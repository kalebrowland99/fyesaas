import { useState, useEffect } from 'react';
import { createImagePlaceholder } from '../../utils/imageOptimization';

interface OptimizedImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  placeholderColor?: string;
  priority?: boolean;
}

/**
 * OptimizedImage component that implements:
 * 1. Eager loading for priority images
 * 2. Lazy loading for non-priority images
 * 3. Placeholder during loading
 * 4. Smooth fade-in transition when loaded
 */
export const OptimizedImage = ({
  src,
  alt,
  width,
  height,
  className = '',
  placeholderColor = '#F9F5FF',
  priority = false
}: OptimizedImageProps) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(
    priority ? src : createImagePlaceholder(width, height, placeholderColor)
  );

  useEffect(() => {
    if (!priority) {
      const img = new Image();
      img.src = src;
      img.onload = () => {
        setCurrentSrc(src);
        setIsLoaded(true);
      };
    } else {
      setIsLoaded(true);
    }
  }, [src, priority]);

  return (
    <img
      src={currentSrc}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      className={`${className} transition-opacity duration-500 ${isLoaded ? 'opacity-100' : 'opacity-70'}`}
    />
  );
};

export default OptimizedImage; 
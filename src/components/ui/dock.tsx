'use client';

import {
  motion,
  MotionValue,
  useMotionValue,
  useSpring,
  useTransform,
  type SpringOptions,
  AnimatePresence,
} from 'framer-motion';
import React, {
  Children,
  cloneElement,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { cn } from '../../lib/utils';

// Updated default values for better magnification
const DEFAULT_MAGNIFICATION = 90;
const DEFAULT_DISTANCE = 120;
const DEFAULT_PANEL_HEIGHT = 60;

// Faster spring physics for snappier animation
const STABLE_SPRING = { 
  mass: 0.6,         // Lighter mass for quicker response
  stiffness: 70,     // Higher stiffness for faster movement
  damping: 20,       // Lowered damping for faster response
  restDelta: 0.01    // Slightly higher rest delta for faster settling
};

type DockProps = {
  children: React.ReactNode;
  className?: string;
  distance?: number;
  panelHeight?: number;
  magnification?: number;
  spring?: SpringOptions;
  isMobile?: boolean;
};
type DockItemProps = {
  className?: string;
  children: React.ReactNode;
};
type DockLabelProps = {
  className?: string;
  children: React.ReactNode;
};
type DockIconProps = {
  className?: string;
  children: React.ReactNode;
};

type DocContextType = {
  mouseX: MotionValue;
  spring: SpringOptions;
  magnification: number;
  distance: number;
  isMobile?: boolean;
};
type DockProviderProps = {
  children: React.ReactNode;
  value: DocContextType;
};

const DockContext = createContext<DocContextType | undefined>(undefined);

function DockProvider({ children, value }: DockProviderProps) {
  return <DockContext.Provider value={value}>{children}</DockContext.Provider>;
}

function useDock() {
  const context = useContext(DockContext);
  if (!context) {
    throw new Error('useDock must be used within an DockProvider');
  }
  return context;
}

function Dock({
  children,
  className,
  spring = STABLE_SPRING,
  magnification = DEFAULT_MAGNIFICATION,
  distance = DEFAULT_DISTANCE,
  panelHeight = DEFAULT_PANEL_HEIGHT,
  isMobile = false,
}: DockProps) {
  const mouseX = useMotionValue(Infinity);
  const isHovered = useMotionValue(0);

  // Calculate maxHeight to ensure there's enough space for enlarged items
  const maxHeight = useMemo(() => {
    return panelHeight + (isMobile ? 18 : 24); // Slightly smaller for mobile
  }, [panelHeight, isMobile]);

  const heightRow = useTransform(isHovered, [0, 1], [panelHeight, maxHeight]);
  const height = useSpring(heightRow, spring);

  const handleMouseMove = (e: React.MouseEvent) => {
    isHovered.set(1);
    mouseX.set(e.pageX);
  };

  return (
    <motion.div
      style={{
        height: height,
        scrollbarWidth: 'none',
      }}
      className='mx-0 sm:mx-2 flex max-w-full items-center overflow-visible'
    >
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => {
          setTimeout(() => {
            isHovered.set(0);
            mouseX.set(Infinity);
          }, 20);
        }}
        className={cn(
          'mx-auto flex w-fit gap-1 sm:gap-2 px-2 sm:px-5 overflow-visible relative bg-white',
          className
        )}
        style={{ height: panelHeight }}
        role='toolbar'
        aria-label='Application dock'
      >
        <DockProvider value={{ mouseX, spring, distance, magnification, isMobile }}>
          {children}
        </DockProvider>
      </motion.div>
    </motion.div>
  );
}

function DockItem({ children, className }: DockItemProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { distance, magnification, mouseX, spring, isMobile } = useDock();
  const isHovered = useMotionValue(0);

  const mouseDistance = useTransform(mouseX, (val) => {
    const domRect = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - domRect.x - domRect.width / 2;
  });

  // Maintain smaller base size but allow larger maximum size
  // Use different base size for mobile
  const baseSize = isMobile ? 36 : 50;
  const widthTransform = useTransform(
    mouseDistance,
    [-distance, 0, distance],
    [baseSize, magnification, baseSize]
  );

  const width = useSpring(widthTransform, {
    ...spring,
    stiffness: (spring.stiffness || 70) * 1.1,
  });

  return (
    <motion.div
      ref={ref}
      style={{ width, zIndex: 10 }}
      onHoverStart={() => isHovered.set(1)}
      onHoverEnd={() => isHovered.set(0)}
      onFocus={() => isHovered.set(1)}
      onBlur={() => isHovered.set(0)}
      className={cn(
        'relative inline-flex items-center justify-center overflow-visible',
        className
      )}
      tabIndex={0}
      role='button'
      aria-haspopup='true'
    >
      {Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          return cloneElement(child, { 
            width: width, 
            isHovered: isHovered,
            isMobile: isMobile
          } as any);
        }
        return child;
      })}
    </motion.div>
  );
}

function DockLabel({ children, className, ...rest }: DockLabelProps) {
  const restProps = rest as Record<string, unknown>;
  const isHovered = restProps['isHovered'] as MotionValue<number>;
  const isMobile = restProps['isMobile'] as boolean;
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    
    const unsubscribe = isHovered.on('change', (latest) => {
      clearTimeout(timeoutId);
      
      if (latest === 1) {
        // Show tooltip faster (50ms instead of 100ms)
        timeoutId = setTimeout(() => {
          setIsVisible(true);
        }, 50);
      } else {
        setIsVisible(false);
      }
    });

    return () => {
      unsubscribe();
      clearTimeout(timeoutId);
    };
  }, [isHovered]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 0 }}
          animate={{ opacity: 1, y: 10 }}
          exit={{ opacity: 0, y: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className={cn(
            'absolute left-1/2 w-fit whitespace-pre rounded-md border border-gray-200 bg-gray-100 px-2 py-0.5 text-neutral-700 dark:border-neutral-900 dark:bg-neutral-800 dark:text-white',
            isMobile ? '-bottom-5 text-[10px]' : '-bottom-6 text-xs',
            className
          )}
          role='tooltip'
          style={{ x: '-50%' }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function DockIcon({ children, className, ...rest }: DockIconProps) {
  const restProps = rest as Record<string, unknown>;
  const width = restProps['width'] as MotionValue<number>;
  const isMobile = restProps['isMobile'] as boolean;

  // Make icon sizing more proportional but slightly smaller
  // Different scaling for mobile
  const widthTransform = useTransform(
    width, 
    (val) => Math.max(val * (isMobile ? 0.4 : 0.45), isMobile ? 16 : 20)
  );

  return (
    <motion.div
      style={{ width: widthTransform }}
      className={cn('flex items-center justify-center', className)}
    >
      {children}
    </motion.div>
  );
}

export { Dock, DockIcon, DockItem, DockLabel }; 
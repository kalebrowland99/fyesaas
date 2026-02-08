import React from "react";

interface CtaButtonProps {
  href: string;
  children: React.ReactNode;
  className?: string;
}

const CtaButton: React.FC<CtaButtonProps> = ({ 
  href, 
  children, 
  className = "" 
}) => {
  return (
    <div className={`text-center ${className}`}>
      <a
        href={href}
        className="cta-button bg-[#6B46FF] text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl text-[16px] sm:text-xl font-semibold hover:bg-[#5B3AE8] transition-all shadow-lg shadow-[#6B46FF]/20 inline-block w-full sm:w-auto max-w-[300px]"
      >
        {children}
      </a>
      <p className="text-[13px] sm:text-[15px] text-gray-500 mt-3 sm:mt-4">
        No techy experience required
      </p>
    </div>
  );
};

export default CtaButton; 
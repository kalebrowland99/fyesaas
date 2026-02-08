import React, { useState } from "react";

const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <nav className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 sm:px-8 py-5 max-w-[1280px] mx-auto">
      <div className="text-[20px] sm:text-[28px] font-bold tracking-tight text-black">
        ChatMRR
      </div>
      
      {/* Desktop Navigation */}
      <div className="hidden md:flex items-center gap-12">
        <div className="flex items-center gap-6">
          <a
            href="/login"
            className="text-[15px] font-medium text-black hover:text-gray-600 hover:underline py-2.5 flex items-center"
          >
            Log in
          </a>
          <a
            href="/signup"
            className="bg-black text-white px-5 py-2.5 rounded-lg text-[15px] font-medium hover:bg-gray-800 shadow-sm whitespace-nowrap"
          >
            Try it out ✨
          </a>
        </div>
      </div>

      {/* Mobile Menu Button */}
      <button 
        className="md:hidden p-2 text-black"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        aria-label="Toggle menu"
      >
        {!mobileMenuOpen ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M4 6H20M4 12H20M4 18H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M6 6L18 18M6 18L18 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        )}
      </button>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="absolute top-full right-0 left-0 bg-white/95 backdrop-blur-md shadow-lg rounded-b-lg p-4 flex flex-col gap-4 md:hidden z-50">
          <a
            href="/login"
            className="border border-gray-300 text-black px-5 py-2.5 rounded-lg text-[16px] font-medium hover:bg-gray-100 shadow-sm text-center"
          >
            Log in
          </a>
          <a
            href="/signup"
            className="bg-black text-white px-5 py-2.5 rounded-lg text-[16px] font-medium hover:bg-gray-800 shadow-sm text-center"
          >
            Try it out ✨
          </a>
        </div>
      )}
    </nav>
  );
};

export default Navbar; 
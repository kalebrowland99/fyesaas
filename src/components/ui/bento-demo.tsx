import {
  FileText,
  Send,
  CreditCard,
  Calendar,
} from "lucide-react";

import { BentoCard, BentoGrid } from "@/components/ui/bento-grid";

const BellIcon = () => (
  <div className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center relative">
    <svg 
      width="36" 
      height="36" 
      viewBox="0 0 20 20" 
      fill="none" 
      className="animate-swing"
      style={{
        transformOrigin: '50% 15%',
        animation: 'swing 2s ease-in-out infinite'
      }}
    >
      <path 
        d="M15 6.5C15 5.17392 14.4732 3.90215 13.5355 2.96447C12.5979 2.02678 11.3261 1.5 10 1.5C8.67392 1.5 7.40215 2.02678 6.46447 2.96447C5.52678 3.90215 5 5.17392 5 6.5C5 11.5 2.5 13 2.5 13H17.5C17.5 13 15 11.5 15 6.5Z" 
        stroke="#6B7280" 
        strokeWidth="1.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        fill="none"
      />
      <path 
        d="M11.7317 16.25C11.6125 16.4472 11.4467 16.6123 11.2486 16.7288C11.0505 16.8452 10.8266 16.9090 10.5984 16.9141C10.3701 16.9193 10.1436 16.8656 9.94068 16.7584C9.73777 16.6511 9.56476 16.4937 9.43665 16.3016" 
        stroke="#6B7280" 
        strokeWidth="1.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </svg>
    <div className="absolute top-0 right-0 bg-red-500 rounded-full w-4 h-4 flex items-center justify-center">
      <span className="text-white text-xs font-bold leading-none">1</span>
    </div>
  </div>
);

const features = [
  {
    Icon: FileText,
    name: "Sign Contracts",
    description: "Let clients eSign online from any device",
    background: null,
    className: "col-span-2 row-span-1 md:row-span-2 md:row-start-1 md:row-end-4 md:col-start-2 md:col-end-3",
  },
  {
    Icon: Send,
    name: "Send Invoices",
    description: "Create invoices that get paid on time, every time.",
    background: null,
    className: "col-span-1 row-span-2 md:col-start-1 md:col-end-2 md:row-start-1 md:row-end-3",
  },
  {
    Icon: CreditCard,
    name: "Collect Payments",
    description: "Accept credit cards, and bank transfers.",
    background: null,
    className: "col-span-1 row-span-1 md:col-start-1 md:col-end-2 md:row-start-3 md:row-end-4",
    isSmallCard: true,
    mobileIconAdjust: true,
  },
  {
    Icon: Calendar,
    name: "Schedule Meetings",
    description: "Share availability and confirm client meetings.",
    background: null,
    className: "col-span-1 row-span-1 md:col-start-3 md:col-end-3 md:row-start-1 md:row-end-2",
    isSmallCard: true,
    mobileIconAdjust: true,
    hideMobileDescription: true,
  },
  {
    Icon: BellIcon,
    name: "Smart Notifications",
    description: "Stay updated with intelligent alerts for payments, deadlines, and client activity.",
    background: null,
    className: "col-span-2 row-span-1 md:col-start-3 md:col-end-3 md:row-start-2 md:row-end-4",
    mobileIconAdjust: true,
  },
];

function BentoDemo() {
  return (
    <section className="pt-24 lg:pt-32 pb-12 sm:pb-16 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold tracking-tight text-gray-900 mb-4">
          Everything you need to run your business
          </h2>
          <p className="text-xl text-gray-500 max-w-2xl mx-auto">
          Manage clients, get paid, and grow your business—all in one place.
          </p>
        </div>
        <BentoGrid className="md:grid-rows-3">
          {features.map((feature) => (
            <BentoCard key={feature.name} {...feature} />
          ))}
        </BentoGrid>
      </div>
    </section>
  );
}

export { BentoDemo }; 
import React from 'react';
import { TaskCounter } from '../tasks'; // Adjust path as needed
import InfoIconWithTooltip from '../../common/InfoIconWithTooltip'; // Import the new component

interface StatsRowProps {
  leadCount: number | null;
  userId: string | undefined;
  scrollToSection: (sectionId: string) => void;
  unreadMessageCount: number | null; // Add prop for unread messages
  bookingsValue: number | null; // Add prop for bookings value
  isLoading?: boolean; // Add loading state prop
  taskCount: number; // Add taskCount prop from Dashboard
  onTaskCountChange: (count: number) => void; // Add handler to update taskCount in Dashboard
}

const StatsRow: React.FC<StatsRowProps> = ({ 
  leadCount,
  userId,
  scrollToSection,
  unreadMessageCount,
  bookingsValue,
  isLoading = false,
  taskCount,             // Receive taskCount
  onTaskCountChange    // Receive handler
}) => {
  // Ensure we display non-zero values from localStorage while loading
  // and avoid briefly showing 0 when refreshing
  const displayLeadCount = isLoading && leadCount && leadCount > 0 
    ? leadCount 
    : (leadCount ?? 0);
    
  const displayUnreadCount = isLoading && unreadMessageCount && unreadMessageCount > 0
    ? unreadMessageCount
    : (unreadMessageCount ?? 0);
    
  const displayBookingsValue = isLoading && bookingsValue && bookingsValue > 0
    ? bookingsValue
    : (bookingsValue ?? 0);

  return (
    <div className="bg-white rounded-lg shadow-sm mb-6">
      <div className="flex flex-col sm:flex-row">
        {/* New Leads -> Recent Activity */}
        <div 
          className="flex-1 p-4 cursor-pointer hover:bg-gray-50 transition-colors duration-200 border-b sm:border-b-0" 
          onClick={() => scrollToSection("leads-section")}
        >
          <div className="text-sm text-gray-500 flex items-center gap-1 mb-1">
            New Leads
            <InfoIconWithTooltip tooltipText="Total count of recent form submissions, projects, and clients shown in the panel below." />
          </div>
          <div className="text-2xl sm:text-3xl font-semibold h-7 sm:h-9 flex items-center">
            {displayLeadCount}
          </div>
        </div>

        <div className="hidden sm:flex items-center">
          <div className="h-10 w-px bg-gray-200"></div>
        </div>

        {/* Unread Messages */}
        <div 
          className="flex-1 p-4 cursor-pointer hover:bg-gray-50 transition-colors duration-200 border-b sm:border-b-0" 
          onClick={() => scrollToSection("messages-section")}
        >
          <div className="text-sm text-gray-500 flex items-center gap-1 mb-1">
            Unread messages
            <InfoIconWithTooltip tooltipText="Number of unread messages in your inbox" />
          </div>
          <div className="text-2xl sm:text-3xl font-semibold h-7 sm:h-9 flex items-center">
            {displayUnreadCount}
          </div>
        </div>

        <div className="hidden sm:flex items-center">
          <div className="h-10 w-px bg-gray-200"></div>
        </div>

        {/* Tasks */}
        <div 
          className="flex-1 p-4 cursor-pointer hover:bg-gray-50 transition-colors duration-200 border-b sm:border-b-0" 
          onClick={() => scrollToSection("tasks-section")}
        >
          <div className="text-sm text-gray-500 flex items-center gap-1 mb-1">
            Tasks
            <InfoIconWithTooltip tooltipText="Number of tasks due today" />
          </div>
          <div className="h-7 sm:h-9 flex items-center">
            <TaskCounter 
              userId={userId} 
              initialCount={taskCount}
              onCountChange={onTaskCountChange}
              isParentLoading={isLoading}
            />
          </div>
        </div>

        <div className="hidden sm:flex items-center">
          <div className="h-10 w-px bg-gray-200"></div>
        </div>

        {/* Bookings */}
        <div 
          className="flex-1 p-4 cursor-pointer hover:bg-gray-50 transition-colors duration-200" 
          onClick={() => scrollToSection("payments-section")}
        >
          <div className="text-sm text-gray-500 flex items-center gap-1 mb-1">
            2025 bookings
            <InfoIconWithTooltip tooltipText="Total value of bookings for the year 2025" />
          </div>
          <div className="text-2xl sm:text-3xl font-semibold h-7 sm:h-9 flex items-center">
            {`$${displayBookingsValue}`}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatsRow; 
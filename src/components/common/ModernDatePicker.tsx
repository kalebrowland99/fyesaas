import React, { Fragment, useState } from 'react';
import { Popover, Transition } from '@headlessui/react';
import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';

interface ModernDatePickerProps {
  label: string;
  name: string;
  value: string;
  onChange: (date: string) => void;
  onBlur?: () => void;
  required?: boolean;
  error?: string;
  touched?: boolean;
  disabled?: boolean;
  containerClassName?: string;
  placeholder?: string;
}

const ModernDatePicker: React.FC<ModernDatePickerProps> = ({
  label,
  name,
  value,
  onChange,
  onBlur,
  required = false,
  error,
  touched = false,
  disabled = false,
  containerClassName = '',
  placeholder = 'Select date'
}) => {
  const hasError = touched && error;
  
  // Parse the current date value
  const currentDate = value ? (() => {
    // Parse as local date to avoid timezone issues
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day); // month is 0-indexed
  })() : null;
  
  // Calendar state
  const [viewDate, setViewDate] = useState(currentDate || new Date());
  
  // Helper functions
  const formatDisplayDate = (date: Date | null) => {
    if (!date) return '';
    return date.toLocaleDateString('en-US', { 
      weekday: 'short',
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const formatValueDate = (date: Date) => {
    // Use local date methods instead of UTC to avoid timezone issues
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    
    return days;
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setViewDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      return newDate;
    });
  };

  const selectDate = (date: Date, close: () => void) => {
    onChange(formatValueDate(date));
    close();
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isSelected = (date: Date) => {
    return currentDate && date.toDateString() === currentDate.toDateString();
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  return (
    <div className={`mb-4 ${containerClassName}`}>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      
      <Popover className="relative">
        {({ open, close }) => (
          <>
            <Popover.Button
              className={`relative w-full cursor-default rounded-md border ${
                hasError ? 'border-red-500' : 'border-gray-300'
              } bg-white py-2 pl-3 pr-10 text-left shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 sm:text-sm ${
                disabled ? 'bg-gray-50 text-gray-500' : ''
              }`}
              onBlur={onBlur}
              disabled={disabled}
            >
              <span className={`block truncate ${!currentDate ? 'text-gray-500' : ''}`}>
                {currentDate ? formatDisplayDate(currentDate) : placeholder}
              </span>
              <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
                <CalendarDaysIcon
                  className="h-5 w-5 text-gray-400"
                  aria-hidden="true"
                />
              </span>
            </Popover.Button>

            <Transition
              as={Fragment}
              leave="transition ease-in duration-100"
              leaveFrom="opacity-100"
              leaveTo="opacity-0"
            >
              <Popover.Panel className="absolute z-10 mt-1 w-80 rounded-md bg-white py-4 px-4 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
                {/* Calendar Header */}
                <div className="flex items-center justify-between mb-4">
                  <button
                    type="button"
                    onClick={() => navigateMonth('prev')}
                    className="p-1.5 rounded-md hover:bg-gray-100 transition-colors"
                  >
                    <ChevronLeftIcon className="h-5 w-5 text-gray-600" />
                  </button>
                  
                  <h3 className="text-lg font-semibold text-gray-900">
                    {monthNames[viewDate.getMonth()]} {viewDate.getFullYear()}
                  </h3>
                  
                  <button
                    type="button"
                    onClick={() => navigateMonth('next')}
                    className="p-1.5 rounded-md hover:bg-gray-100 transition-colors"
                  >
                    <ChevronRightIcon className="h-5 w-5 text-gray-600" />
                  </button>
                </div>

                {/* Day Names */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {dayNames.map(day => (
                    <div key={day} className="p-2 text-center text-sm font-medium text-gray-500">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {getDaysInMonth(viewDate).map((date, index) => (
                    <div key={index} className="aspect-square">
                      {date ? (
                        <button
                          type="button"
                          onClick={() => selectDate(date, close)}
                          className={`w-full h-full rounded-md text-sm font-medium transition-colors flex items-center justify-center ${
                            isSelected(date)
                              ? 'bg-blue-600 text-white'
                              : isToday(date)
                              ? 'bg-blue-100 text-blue-800'
                              : 'text-gray-900 hover:bg-gray-100'
                          }`}
                        >
                          {date.getDate()}
                        </button>
                      ) : (
                        <div className="w-full h-full" />
                      )}
                    </div>
                  ))}
                </div>

                {/* Quick Actions */}
                <div className="flex justify-between items-center mt-4 pt-3 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => {
                      onChange('');
                      close();
                    }}
                    className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => selectDate(new Date(), close)}
                    className="text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors"
                  >
                    Today
                  </button>
                </div>
              </Popover.Panel>
            </Transition>
          </>
        )}
      </Popover>

      {hasError && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
};

export default ModernDatePicker;

 
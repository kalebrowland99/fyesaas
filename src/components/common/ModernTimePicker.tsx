import React, { Fragment } from 'react';
import { Listbox, Transition } from '@headlessui/react';
import { ClockIcon, ChevronUpDownIcon, CheckIcon } from '@heroicons/react/24/outline';

interface ModernTimePickerProps {
  label: string;
  name: string;
  value: string;
  onChange: (time: string) => void;
  onBlur?: () => void;
  required?: boolean;
  error?: string;
  touched?: boolean;
  disabled?: boolean;
  containerClassName?: string;
  placeholder?: string;
}

const ModernTimePicker: React.FC<ModernTimePickerProps> = ({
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
  placeholder = 'Select time'
}) => {
  const hasError = touched && error;
  
  // Generate time options (every 15 minutes)
  const generateTimeOptions = () => {
    const times = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        const time24 = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        
        // Convert to 12-hour format for display
        const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
        const ampm = hour < 12 ? 'AM' : 'PM';
        const display = `${hour12}:${minute.toString().padStart(2, '0')} ${ampm}`;
        
        times.push({ value: time24, display });
      }
    }
    return times;
  };

  const timeOptions = generateTimeOptions();
  const selectedOption = timeOptions.find(option => option.value === value);

  const formatTime = (timeValue: string) => {
    const option = timeOptions.find(opt => opt.value === timeValue);
    return option ? option.display : timeValue;
  };

  return (
    <div className={`mb-4 ${containerClassName}`}>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      
      <Listbox value={value} onChange={onChange} disabled={disabled}>
        <div className="relative">
          <Listbox.Button
            className={`relative w-full cursor-default rounded-md border ${
              hasError ? 'border-red-500' : 'border-gray-300'
            } bg-white py-2 pl-3 pr-10 text-left shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 sm:text-sm ${
              disabled ? 'bg-gray-50 text-gray-500' : ''
            }`}
            onBlur={onBlur}
          >
            <div className="flex items-center">
              <ClockIcon className="h-5 w-5 text-gray-400 mr-2" />
              <span className={`block truncate ${!selectedOption ? 'text-gray-500' : ''}`}>
                {selectedOption ? selectedOption.display : placeholder}
              </span>
            </div>
            <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
              <ChevronUpDownIcon
                className="h-5 w-5 text-gray-400"
                aria-hidden="true"
              />
            </span>
          </Listbox.Button>

          <Transition
            as={Fragment}
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <Listbox.Options className="absolute z-10 mt-1 max-h-72 w-full overflow-auto rounded-md bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm">
              {timeOptions.map((option) => (
                <Listbox.Option
                  key={option.value}
                  className={({ active }) =>
                    `relative cursor-default select-none py-3 pl-10 pr-4 ${
                      active ? 'bg-blue-100 text-blue-900' : 'text-gray-900'
                    }`
                  }
                  value={option.value}
                >
                  {({ selected }) => (
                    <>
                      <div className="flex items-center">
                        <ClockIcon className="h-4 w-4 text-gray-400 mr-2" />
                        <span
                          className={`block truncate ${
                            selected ? 'font-medium' : 'font-normal'
                          }`}
                        >
                          {option.display}
                        </span>
                      </div>
                      {selected ? (
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-blue-600">
                          <CheckIcon className="h-5 w-5" aria-hidden="true" />
                        </span>
                      ) : null}
                    </>
                  )}
                </Listbox.Option>
              ))}
            </Listbox.Options>
          </Transition>
        </div>
      </Listbox>

      {hasError && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
};

export default ModernTimePicker; 
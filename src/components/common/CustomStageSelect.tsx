import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { ChevronDown } from 'lucide-react';

interface CustomStageSelectProps {
    stages: string[];
    currentStage: string | null;
    onStageSelect: (stage: string) => void;
    disabled?: boolean;
    portalContainer?: Element; // Optional: for testing, defaults to document.body
}

const CustomStageSelect: React.FC<CustomStageSelectProps> = ({
    stages,
    currentStage,
    onStageSelect,
    disabled = false,
    portalContainer
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const dropdownListRef = useRef<HTMLDivElement>(null);
    const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number; width: number } | null>(null);

    const handleToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (disabled) return;

        if (!isOpen && buttonRef.current) {
            const rect = buttonRef.current.getBoundingClientRect();
            setDropdownPosition({
                top: rect.bottom + window.scrollY + 2, // 2px gap
                left: rect.left + window.scrollX,
                width: rect.width,
            });
        }
        setIsOpen(!isOpen);
    };

    const handleSelect = (stage: string, e: React.MouseEvent) => {
        e.stopPropagation();
        onStageSelect(stage);
        setIsOpen(false);
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            // Check if the click is outside the button AND outside the dropdown list (if it exists)
            if (buttonRef.current && !buttonRef.current.contains(event.target as Node) &&
                (!dropdownListRef.current || !dropdownListRef.current.contains(event.target as Node))) {
                setIsOpen(false);
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]); // Re-attach listener when isOpen changes

    const displayStage = currentStage || 'Select Stage';
    const targetElement = portalContainer || (typeof window !== 'undefined' ? document.body : null);

    const DropdownListContent = (
        <div
            ref={dropdownListRef}
            className="absolute z-40 mt-0 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto"
            style={dropdownPosition ? {
                top: `${dropdownPosition.top}px`,
                left: `${dropdownPosition.left}px`,
                width: `${dropdownPosition.width}px`,
            } : { display: 'none' }}
        >
            {stages.map((stageOption) => (
                <div
                    key={stageOption}
                    onClick={(e) => handleSelect(stageOption, e)}
                    className={`px-4 py-2 text-sm cursor-pointer hover:bg-gray-100 ${currentStage === stageOption ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-gray-900'}`}
                >
                    {stageOption}
                </div>
            ))}
            {!stages.includes(currentStage || '') && currentStage && (
                 <div className="px-4 py-2 text-sm text-gray-500 border-t border-gray-200">
                     Current: {currentStage} (Not in standard list)
                 </div>
            )}
             {stages.length === 0 && (
                <div className="px-4 py-2 text-sm text-gray-500">
                    No stages available.
                </div>
            )}
        </div>
    );

    return (
        <div className="relative w-full"> {/* This outer div is mainly for layout within the card, buttonRef is now on the button */}
            <button
                ref={buttonRef}
                type="button"
                onClick={handleToggle}
                disabled={disabled}
                className="block w-full pl-3 pr-10 py-2 text-sm text-left border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-gray-50 disabled:text-gray-500 cursor-pointer flex justify-between items-center"
            >
                <span>{displayStage}</span>
                <ChevronDown className={`h-5 w-5 text-gray-400 transition-transform duration-200 ${isOpen ? 'transform rotate-180' : ''}`} />
            </button>
            {isOpen && targetElement && ReactDOM.createPortal(DropdownListContent, targetElement)}
        </div>
    );
};

export default CustomStageSelect; 
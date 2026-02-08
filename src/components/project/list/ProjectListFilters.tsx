import React, { useState, useEffect, useRef } from 'react';
import { Search, SlidersHorizontal, X, Plus, HelpCircle } from 'lucide-react';
import Button from '../../common/Button';

interface ProjectListFiltersProps {
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    filterType: string | null;
    setFilterType: (type: string | null) => void;
    projectTypes: string[];
    handleCreateProject: () => void;
    startTour: () => void;
}

const ProjectListFilters: React.FC<ProjectListFiltersProps> = ({
    searchQuery,
    setSearchQuery,
    filterType,
    setFilterType,
    projectTypes,
    handleCreateProject,
    startTour
}) => {
    const [isFiltersOpen, setIsFiltersOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const filterDropdownRef = useRef<HTMLDivElement>(null);
    const filterButtonRef = useRef<HTMLButtonElement>(null);

    // Check if viewport is mobile width
    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 640);
        };
        
        // Check initially
        checkMobile();
        
        // Add resize listener
        window.addEventListener('resize', checkMobile);
        
        // Cleanup
        return () => {
            window.removeEventListener('resize', checkMobile);
        };
    }, []);

    // Click outside handler for the filter dropdown
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                filterDropdownRef.current &&
                !filterDropdownRef.current.contains(event.target as Node) &&
                filterButtonRef.current &&
                !filterButtonRef.current.contains(event.target as Node)
            ) {
                setIsFiltersOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [filterDropdownRef, filterButtonRef]);


    const handleFilterButtonClick = () => {
        if (filterType) {
            setFilterType(null);
            setIsFiltersOpen(false); // Ensure dropdown closes if it was somehow open
        } else {
            setIsFiltersOpen(!isFiltersOpen);
        }
    };

    return (
        <div className="mb-6">
            <div className={`flex ${isMobile ? 'flex-col' : 'justify-between'} items-${isMobile ? 'start' : 'center'} mb-4`}>
                <div className={`${isMobile ? 'w-full mb-3' : 'flex-1'}`}>
                    <h1 className="text-2xl font-bold">Projects</h1>
                </div>
                <div className={`flex items-center ${isMobile ? 'w-full' : ''} space-x-2`}>
                    <Button
                        onClick={startTour}
                        variant="secondary"
                        className={`border-black text-black ${isMobile ? 'flex-1 justify-center text-sm py-1' : ''}`}
                        size={isMobile ? "sm" : "md"}
                    >
                        {isMobile ? "Tour" : "Take the tour"}
                    </Button>
                    <Button
                        onClick={handleCreateProject}
                        variant="primary"
                        className={`intro-create ${isMobile ? 'flex-1 justify-center text-sm py-1' : ''}`}
                        size={isMobile ? "sm" : "md"}
                    >
                        <span className="flex items-center justify-center">
                            <Plus className={`${isMobile ? 'h-4 w-4' : 'h-5 w-5'} mr-1`} />
                            {isMobile ? "New" : "New Project"}
                        </span>
                    </Button>
                </div>
            </div>

            {/* Search and Filter Bar */}
            <div className={`flex ${isMobile ? 'flex-col' : 'flex-wrap'} items-center gap-${isMobile ? '3' : '4'} mb-4`}>
                {/* Search Input */}
                <div className={`relative ${isMobile ? 'w-full' : 'flex-grow max-w-md'}`}>
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                        type="text"
                        className="block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Search projects..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                        <button
                            className="absolute inset-y-0 right-0 pr-3 flex items-center"
                            onClick={() => setSearchQuery("")}
                        >
                            <X className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                        </button>
                    )}
                </div>

                {/* Filter Button / Clear Filter Button */}
                <div className={`relative ${isMobile ? 'w-full' : ''}`}> {/* Wrapper for button and dropdown */}
                    <button
                        ref={filterButtonRef}
                        onClick={handleFilterButtonClick}
                        className={`px-4 py-2 rounded-md flex items-center text-sm ${isMobile ? 'w-full justify-center' : ''} ${filterType ? "bg-red-100 text-red-700 hover:bg-red-200" : (isFiltersOpen ? "bg-gray-200 text-gray-800" : "bg-gray-100 text-gray-700 hover:bg-gray-200")}`}
                    >
                        {filterType ? (
                            <>
                                <X className="h-5 w-5 mr-1" />
                                Clear Filter
                            </>
                        ) : (
                            <>
                                <SlidersHorizontal className="h-5 w-5 mr-1" />
                                Filters
                            </>
                        )}
                    </button>

                    {/* Dropdown Filter Panel */}
                    {isFiltersOpen && !filterType && (
                        <div
                            ref={filterDropdownRef}
                            className={`absolute ${isMobile ? 'left-0 right-0' : 'top-full right-0'} mt-2 ${isMobile ? 'w-full' : 'w-64'} bg-white p-4 rounded-lg shadow-xl z-20 border border-gray-200`}
                        >
                            <h3 className="text-md font-medium mb-3 text-gray-800">Filter by Type</h3>
                            <div>
                                <label htmlFor="projectTypeFilter" className="sr-only">Project Type</label>
                                <select
                                    id="projectTypeFilter"
                                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
                                    value={filterType || ""}
                                    onChange={(e) => {
                                        setFilterType(e.target.value || null);
                                        setIsFiltersOpen(false); // Close dropdown on selection
                                    }}
                                >
                                    <option value="">All Types</option>
                                    {projectTypes.map((type) => (
                                        <option key={type} value={type}>
                                            {type}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Active Filters Indicators (Pill) */}
            {filterType && (
                <div className="flex flex-wrap items-center gap-2 mb-4">
                    <div className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm flex items-center">
                        Type: {filterType}
                        <button
                            onClick={() => {
                                setFilterType(null);
                                setIsFiltersOpen(false); // Ensure dropdown is closed if pill clears filter
                            }}
                            className="ml-2 text-blue-600 hover:text-blue-800"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProjectListFilters; 
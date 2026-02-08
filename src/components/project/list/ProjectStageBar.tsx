import React, { useState, useEffect } from 'react';
import { GripVertical, Edit3, Trash, Check, X, Plus, Settings, ChevronDown } from 'lucide-react';
import { StageCount } from './types';
import { toast } from 'react-hot-toast';

interface ProjectStageBarProps {
    stages: string[];
    stageCounts: StageCount;
    filterStage: string | null;
    handleStageFilter: (stage: string | null) => void;
    isEditingStages: boolean;
    setIsEditingStages: (isEditing: boolean) => void;
    onCustomizeStages: () => void;
    onSaveStageChanges: () => void;
    onCancelStageChanges: () => void;
    editingStageIndex: number | null;
    editingValue: string;
    setEditingValue: (value: string) => void;
    handleStageEditStart: (index: number) => void;
    handleStageEditSave: (index: number) => void;
    handleStageEditCancel: () => void;
    handleStageAdd: () => void;
    handleStageRemove: (index: number) => void;
    stageDragIndex: number | null;
    handleStageDragStart: (index: number) => void;
    handleStageDragOver: (e: React.DragEvent, index: number) => void;
    handleStageDrop: (e: React.DragEvent, index: number) => void;
    handleStageDragEnd: () => void;
}

const ProjectStageBar: React.FC<ProjectStageBarProps> = ({
    stages,
    stageCounts,
    filterStage,
    handleStageFilter,
    isEditingStages,
    setIsEditingStages,
    onCustomizeStages,
    onSaveStageChanges,
    onCancelStageChanges,
    editingStageIndex,
    editingValue,
    setEditingValue,
    handleStageEditStart,
    handleStageEditSave,
    handleStageEditCancel,
    handleStageAdd,
    handleStageRemove,
    stageDragIndex,
    handleStageDragStart,
    handleStageDragOver,
    handleStageDrop,
    handleStageDragEnd
}) => {
    const [isMobile, setIsMobile] = useState(false);
    const [showMobileDropdown, setShowMobileDropdown] = useState(false);
    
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

    // Helper function for getting stage count
    const getStageCount = (stage: string) => {
        // Convert stage name to camelCase for accessing stageCounts
        const key = stage.toLowerCase()
            .replace(/\s+(.)/g, (_, c) => c.toUpperCase())
            .replace(/\s+/g, '')
            .replace(/^(.)/, (_, c) => c.toLowerCase());

        // For dynamically named stages, try to find the count
        return stageCounts[key] !== undefined ? stageCounts[key] : 0;
    };

    // Get the current stage display name
    const getCurrentStageDisplayName = () => {
        if (filterStage === null) return "ALL ACTIVE";
        return filterStage;
    };

    // Handle mobile dropdown toggle
    const toggleMobileDropdown = () => {
        setShowMobileDropdown(!showMobileDropdown);
    };

    // Close dropdown after selection
    const handleMobileStageSelect = (stage: string | null) => {
        handleStageFilter(stage);
        setShowMobileDropdown(false);
    };

    return (
        <div className="mb-8">
            {/* Stages Header */}
            <div className="flex items-center justify-start mb-2">
                {isEditingStages ? (
                    <div className={`flex ${isMobile ? 'flex-col w-full gap-2' : 'space-x-2'}`}>
                        <button
                            className={`px-3 py-1 bg-green-500 text-white rounded-md hover:bg-green-600 flex items-center text-sm ${isMobile ? 'justify-center' : ''}`}
                            onClick={onSaveStageChanges}
                        >
                            <Check className="h-4 w-4 mr-1" />
                            Save Changes
                        </button>
                        <button
                            className={`px-3 py-1 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 flex items-center text-sm ${isMobile ? 'justify-center' : ''}`}
                            onClick={onCancelStageChanges}
                        >
                            <X className="h-4 w-4 mr-1" />
                            Cancel
                        </button>
                    </div>
                ) : (
                    <button
                        onClick={onCustomizeStages}
                        className={`px-3 py-1 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 flex items-center text-sm intro-customize ${isMobile ? 'w-full justify-center' : ''}`}
                    >
                        <Settings className="h-4 w-4 mr-1" />
                        Customize Stages
                    </button>
                )}
            </div>

            {/* Mobile Dropdown View */}
            {isMobile && !isEditingStages && (
                <div className="relative w-full bg-white rounded-lg shadow-sm border border-gray-200">
                    <button 
                        onClick={toggleMobileDropdown}
                        className="flex justify-between items-center w-full px-4 py-3 text-left focus:outline-none"
                    >
                        <div>
                            <div className="text-xs text-gray-500">Current Stage</div>
                            <div className="font-medium">{getCurrentStageDisplayName()}</div>
                        </div>
                        <div className="flex items-center">
                            <div className="mr-2 bg-gray-100 text-gray-700 rounded-full px-2 py-0.5 text-sm">
                                {stageCounts[filterStage === null ? 'active' : filterStage.toLowerCase()] || 0}
                            </div>
                            <ChevronDown className={`h-5 w-5 text-gray-500 transition-transform ${showMobileDropdown ? 'transform rotate-180' : ''}`} />
                        </div>
                    </button>
                    
                    {showMobileDropdown && (
                        <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-64 overflow-y-auto">
                            <div 
                                className={`px-4 py-3 cursor-pointer ${filterStage === null ? 'bg-gray-100' : 'hover:bg-gray-50'}`}
                                onClick={() => handleMobileStageSelect(null)}
                            >
                                <div className="flex justify-between items-center">
                                    <span className="font-medium">ALL ACTIVE</span>
                                    <span className="bg-gray-200 text-gray-700 rounded-full px-2 py-0.5 text-sm">{stageCounts.active || 0}</span>
                                </div>
                            </div>
                            {stages.map((stage, index) => (
                                <div 
                                    key={index}
                                    className={`px-4 py-3 cursor-pointer border-t ${filterStage === stage ? 'bg-gray-100' : 'hover:bg-gray-50'}`}
                                    onClick={() => handleMobileStageSelect(stage)}
                                >
                                    <div className="flex justify-between items-center">
                                        <span className="font-medium">{stage}</span>
                                        <span className="bg-gray-200 text-gray-700 rounded-full px-2 py-0.5 text-sm">{getStageCount(stage)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Desktop Stages Bar and Editing Mode */}
            {(!isMobile || isEditingStages) && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <div className={`${isMobile ? 'flex flex-col' : 'flex flex-wrap'} ${isEditingStages ? "p-2" : ""}`}>
                        {/* Active Projects (always first) */}
                        {!isEditingStages && (
                            <div
                                className={`py-2 px-4 ${isMobile ? 'border-b border-gray-200' : ''} ${filterStage === null ? "bg-gray-100 border-b-2 border-gray-500" : "hover:bg-gray-50"} cursor-pointer transition-colors`}
                                onClick={() => handleStageFilter(null)}
                            >
                                <div className="text-sm mb-1">ALL ACTIVE</div>
                                <div className="text-xl">{stageCounts.active || 0}</div>
                            </div>
                        )}

                        {/* Stage Buttons */}
                        {isEditingStages ? (
                            // Editable Stage List
                            <div className="w-full">
                                <ul className="space-y-1">
                                    {stages.map((stage, index) => (
                                        <li
                                            key={index}
                                            className="flex items-center justify-between bg-white border border-gray-200 rounded-md p-2"
                                            draggable
                                            onDragStart={() => handleStageDragStart(index)}
                                            onDragOver={(e) => handleStageDragOver(e, index)}
                                            onDrop={(e) => handleStageDrop(e, index)}
                                            onDragEnd={handleStageDragEnd}
                                            style={{
                                                opacity: stageDragIndex === index ? 0.5 : 1,
                                            }}
                                        >
                                            <div className="flex items-center">
                                                <GripVertical className="h-5 w-5 text-gray-400 mr-2 cursor-move" />
                                                {editingStageIndex === index ? (
                                                    <input
                                                        type="text"
                                                        value={editingValue}
                                                        onChange={(e) => setEditingValue(e.target.value)}
                                                        className="border rounded px-2 py-1"
                                                        autoFocus
                                                    />
                                                ) : (
                                                    <span>{stage}</span>
                                                )}
                                            </div>
                                            <div className="flex space-x-1">
                                                {editingStageIndex === index ? (
                                                    <>
                                                        <button
                                                            className="text-green-500 hover:text-green-700"
                                                            onClick={() => handleStageEditSave(index)}
                                                            title="Save"
                                                        >
                                                            <Check className="h-5 w-5" />
                                                        </button>
                                                        <button
                                                            className="text-red-500 hover:text-red-700"
                                                            onClick={handleStageEditCancel}
                                                            title="Cancel"
                                                        >
                                                            <X className="h-5 w-5" />
                                                        </button>
                                                    </>
                                                ) : (
                                                    <>
                                                        <button
                                                            className="text-blue-500 hover:text-blue-700"
                                                            onClick={() => handleStageEditStart(index)}
                                                            title="Edit"
                                                        >
                                                            <Edit3 className="h-5 w-5" />
                                                        </button>
                                                        <button
                                                            className="text-red-500 hover:text-red-700"
                                                            onClick={() => handleStageRemove(index)}
                                                            title="Remove"
                                                            disabled={stages.length <= 1}
                                                        >
                                                            <Trash className="h-5 w-5" />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                                <button
                                    className="mt-2 flex items-center text-blue-500 hover:text-blue-700"
                                    onClick={handleStageAdd}
                                >
                                    <Plus className="h-5 w-5 mr-1" />
                                    Add Stage
                                </button>
                            </div>
                        ) : (
                            // Normal Stage Buttons
                            stages.map((stage, index) => (
                                <div
                                    key={index}
                                    className={`py-2 px-4 cursor-pointer transition-colors ${isMobile ? 'border-b border-gray-200' : 'border-l border-gray-200'} ${filterStage === stage ? "bg-gray-100 border-b-2 border-gray-500" : "hover:bg-gray-50"}`}
                                    onClick={() => handleStageFilter(stage as any)}
                                >
                                    <div className="text-sm mb-1">{stage}</div>
                                    <div className="text-xl">{getStageCount(stage)}</div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProjectStageBar; 
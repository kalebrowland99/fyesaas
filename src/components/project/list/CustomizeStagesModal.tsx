import React, { useState, useEffect } from "react";
import { GripVertical, Edit3, Trash, Check, X, Plus } from 'lucide-react';
import { CustomizeStagesModalProps } from "./types";

const CustomizeStagesModal: React.FC<CustomizeStagesModalProps> = ({
    isOpen,
    onClose,
    onSave,
    currentStages,
}) => {
    const [stages, setStages] = useState<{ id: string; name: string }[]>([]);
    const [draggedItemIndex, setDraggedItemIndex] = useState<number | null>(null);
    const [editingStageId, setEditingStageId] = useState<string | null>(null);
    const [editingValue, setEditingValue] = useState("");

    useEffect(() => {
        // Convert string array to object array with IDs for drag and drop
        setStages(
            currentStages.map((stage) => ({
                id: Math.random().toString(36).substring(2, 11),
                name: stage,
            }))
        );
    }, [currentStages]);

    const handleDragStart = (index: number) => {
        setDraggedItemIndex(index);
    };

    const handleDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        if (draggedItemIndex === null) return;

        // Skip if dragging over itself
        if (draggedItemIndex === index) return;
    };

    const handleDrop = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        if (draggedItemIndex === null) return;

        // Skip if dropping on itself
        if (draggedItemIndex === index) return;

        // Reorder array
        const newStages = [...stages];
        const draggedItem = newStages[draggedItemIndex];

        // Remove from original position
        newStages.splice(draggedItemIndex, 1);
        // Insert at new position
        newStages.splice(index, 0, draggedItem);

        setStages(newStages);
        setDraggedItemIndex(null);
    };

    const handleDragEnd = () => {
        setDraggedItemIndex(null);
    };

    const handleAddStage = () => {
        const newStage = {
            id: Math.random().toString(36).substring(2, 11),
            name: "NEW STAGE",
        };
        setStages([...stages, newStage]);
        setEditingStageId(newStage.id);
        setEditingValue(newStage.name);
    };

    const handleRemoveStage = (id: string) => {
        if (stages.length <= 1) {
            alert("You must have at least one stage");
            return;
        }
        setStages(stages.filter((stage) => stage.id !== id));
    };

    const handleStartEditing = (id: string, name: string) => {
        setEditingStageId(id);
        setEditingValue(name);
    };

    const handleSaveEdit = (id: string) => {
        if (!editingValue.trim()) {
            alert("Stage name cannot be empty");
            return;
        }

        setStages(
            stages.map((stage) =>
                stage.id === id ? { ...stage, name: editingValue.toUpperCase() } : stage
            )
        );
        setEditingStageId(null);
        setEditingValue("");
    };

    const handleCancelEdit = () => {
        setEditingStageId(null);
        setEditingValue("");
    };

    const handleSaveChanges = () => {
        onSave(stages.map((stage) => stage.name));
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                <div className="fixed inset-0 transition-opacity" onClick={onClose}>
                    <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
                </div>

                <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>

                <div
                    className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-headline"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                        <div className="sm:flex sm:items-start">
                            <div className="w-full">
                                <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4" id="modal-headline">
                                    Customize Project Stages
                                </h3>
                                <p className="text-sm text-gray-500 mb-4">
                                    Drag stages to reorder, click edit to rename, or add/remove stages as needed.
                                </p>

                                <div className="overflow-hidden border border-gray-200 rounded-md mb-4">
                                    <ul className="divide-y divide-gray-200">
                                        {stages.map((stage, index) => (
                                            <li
                                                key={stage.id}
                                                draggable
                                                onDragStart={() => handleDragStart(index)}
                                                onDragOver={(e) => handleDragOver(e, index)}
                                                onDrop={(e) => handleDrop(e, index)}
                                                onDragEnd={handleDragEnd}
                                                className={`px-4 py-3 flex items-center justify-between bg-white hover:bg-gray-50 ${draggedItemIndex === index ? "opacity-50" : ""
                                                    }`}
                                            >
                                                <div className="flex items-center flex-grow">
                                                    <GripVertical className="mr-2 text-gray-400 cursor-move" />

                                                    {editingStageId === stage.id ? (
                                                        <input
                                                            type="text"
                                                            value={editingValue}
                                                            onChange={(e) => setEditingValue(e.target.value)}
                                                            autoFocus
                                                            className="border-gray-300 focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border rounded-md px-2 py-1"
                                                        />
                                                    ) : (
                                                        <span className="text-gray-900">{stage.name}</span>
                                                    )}
                                                </div>

                                                <div className="flex items-center ml-2">
                                                    {editingStageId === stage.id ? (
                                                        <>
                                                            <button
                                                                onClick={() => handleSaveEdit(stage.id)}
                                                                className="text-green-600 hover:text-green-900 mr-1"
                                                            >
                                                                <Check className="h-5 w-5" />
                                                            </button>
                                                            <button
                                                                onClick={handleCancelEdit}
                                                                className="text-red-600 hover:text-red-900"
                                                            >
                                                                <X className="h-5 w-5" />
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <button
                                                                onClick={() => handleStartEditing(stage.id, stage.name)}
                                                                className="text-blue-600 hover:text-blue-900 mr-1"
                                                            >
                                                                <Edit3 className="h-5 w-5" />
                                                            </button>
                                                            <button
                                                                onClick={() => handleRemoveStage(stage.id)}
                                                                className="text-red-600 hover:text-red-900"
                                                            >
                                                                <Trash className="h-5 w-5" />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleAddStage}
                                    className="mt-2 mb-4 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none"
                                >
                                    <Plus className="h-4 w-4 mr-1" />
                                    Add Stage
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                        <button
                            type="button"
                            onClick={handleSaveChanges}
                            className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm"
                        >
                            Save Changes
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CustomizeStagesModal; 
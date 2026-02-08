import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { HelpCircle } from 'lucide-react';
import ProjectFormModal from "../../ProjectFormModal";
import CustomizeStagesModal from "./CustomizeStagesModal";
import ProjectStageBar from "./ProjectStageBar";
import ProjectListTable from "./ProjectListTable";
import ProjectListFilters from "./ProjectListFilters";
import Spinner from "../../common/Spinner";
import { useProjectList } from "./useProjectList";
import { filterAndSortProjects } from "./utils";
import { EnhancedProject } from "./types";
import introJs from 'intro.js';
import 'intro.js/introjs.css';
import ConfirmDeleteDialog from "../../common/ConfirmDeleteDialog";

const ProjectsList: React.FC = () => {
    const navigate = useNavigate();
    const {
        projects,
        filteredProjects,
        setFilteredProjects,
        stageCounts,
        loading,
        error,
        isFallback,
        dbStatus,
        currentProject,
        setCurrentProject,
        customizedStages,
        loadData,
        handleUpdateProjectStage,
        handleDeleteProject,
        saveCustomizedStages
    } = useProjectList();

    // Filter and sort states
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState<string | null>(null);
    const [filterStage, setFilterStage] = useState<string | null>(null);
    const [sortField, setSortField] = useState<'project_name' | 'project_type' | 'start_date' | 'created_at'>('created_at');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

    // Stage editing states
    const [isEditingStages, setIsEditingStages] = useState(false);
    const [stageDragIndex, setStageDragIndex] = useState<number | null>(null);
    const [editingStageIndex, setEditingStageIndex] = useState<number | null>(null);
    const [editingValue, setEditingValue] = useState("");
    const [stagesBeforeEdit, setStagesBeforeEdit] = useState<string[]>([]);
    const [isCustomizeModalOpen, setIsCustomizeModalOpen] = useState(false);

    // Dropdown for actions menu
    const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
    const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number; width: number } | null>(null);
    const dropdownTriggerRefs = useRef<Record<string, HTMLDivElement | null>>({});
    const portalDropdownRef = useRef<HTMLDivElement | null>(null);

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isTourActive, setIsTourActive] = useState(false);
    const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<string | null>(null);
    const [projectToDeleteName, setProjectToDeleteName] = useState<string | undefined>(undefined);

    // Extract unique project types for filter dropdown
    const projectTypes = [...new Set(projects.map((p: EnhancedProject) => p.project_type).filter(Boolean))].sort() as string[];

    // Handle editing a project
    const handleEditProject = (project: EnhancedProject) => {
        setCurrentProject(project);
        setIsModalOpen(true);
    };

    // Handle opening delete confirmation
    const openDeleteConfirmDialog = (projectId: string, projectName?: string) => {
        setConfirmDeleteProjectId(projectId);
        if (projectName) {
            setProjectToDeleteName(projectName);
        } else {
            const project = projects.find(p => p.id === projectId);
            setProjectToDeleteName(project?.project_name);
        }
    };

    // Handle actual deletion
    const performDeleteProject = async () => {
        if (confirmDeleteProjectId) {
            try {
                await handleDeleteProject(confirmDeleteProjectId); // This is from useProjectList
                toast.success(`Project "${projectToDeleteName || 'Unknown Project'}" deleted successfully.`);
            } catch (err) {
                toast.error("Failed to delete project.");
                console.error("Deletion error:", err);
            } finally {
                setConfirmDeleteProjectId(null);
                setProjectToDeleteName(undefined);
            }
        }
    };

    // Handle creating a new project
    const handleCreateProject = () => {
        setCurrentProject(undefined);
        setIsModalOpen(true);
    };

    // Handle project form submission success
    const handleProjectSuccess = async () => {
        setIsModalOpen(false);
        await loadData();
        toast.success("Project saved successfully!");
    };

    // Toggle sort field and direction
    const toggleSort = (field: 'project_name' | 'project_type' | 'start_date' | 'created_at') => {
        if (sortField === field) {
            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
    };

    // Toggle dropdown menu for a project
    const toggleDropdown = (id: string) => {
        if (activeDropdown === id) {
            setActiveDropdown(null);
            return;
        }

        const triggerEl = dropdownTriggerRefs.current[id];
        if (triggerEl) {
            const rect = triggerEl.getBoundingClientRect();
            const isMobile = window.innerWidth < 768;
            
            let newDropdownPosition;
            if (isMobile) {
                const dropdownWidth = 150; // A more reasonable width for the dropdown content
                // Align the right edge of the dropdown with the right edge of the trigger icon
                let leftPosition = rect.right - dropdownWidth;
                // Ensure it doesn't go off the left edge of the screen
                leftPosition = Math.max(10, leftPosition); 

                newDropdownPosition = {
                    top: rect.bottom + window.scrollY + 2, // Add a small gap
                    left: leftPosition,
                    width: dropdownWidth,
                };
            } else {
                // For desktop, position dropdown at the right side of trigger, standard width
                const desktopDropdownWidth = 160;
                newDropdownPosition = {
                    top: rect.bottom + window.scrollY + 2, // Add a small gap
                    left: rect.right - desktopDropdownWidth, // Align right edges
                    width: desktopDropdownWidth,
                };
            }
            setDropdownPosition(newDropdownPosition);
            setActiveDropdown(id);
        }
    };

    // Handle stage filter change
    const handleStageFilter = (stage: string | null) => {
        setFilterStage(stage);
    };

    // Handle initiating stage customization
    const handleCustomizeStages = () => {
        setIsCustomizeModalOpen(true);
    };

    // Handle starting stage editing mode
    const handleStartEditingStages = () => {
        setStagesBeforeEdit([...customizedStages]);
        setIsEditingStages(true);
    };

    // Handle save custom stages from modal
    const handleSaveCustomizedStages = async (stages: string[]) => {
        await saveCustomizedStages(stages);
    };

    // Handle stage edit actions
    const handleStageEditStart = (index: number) => {
        setEditingStageIndex(index);
        setEditingValue(customizedStages[index]);
    };

    const handleStageEditSave = (index: number) => {
        if (!editingValue.trim()) {
            toast.error("Stage name cannot be empty");
            return;
        }

        const newStages = [...customizedStages];
        newStages[index] = editingValue.toUpperCase();
        saveCustomizedStages(newStages);
        setEditingStageIndex(null);
        setEditingValue("");
    };

    const handleStageEditCancel = () => {
        setEditingStageIndex(null);
        setEditingValue("");
    };

    const handleStageAdd = () => {
        const newStages = [...customizedStages, "NEW STAGE"];
        saveCustomizedStages(newStages);
        handleStageEditStart(newStages.length - 1);
    };

    const handleStageRemove = (index: number) => {
        if (customizedStages.length <= 1) {
            toast.error("You must have at least one stage");
            return;
        }

        const newStages = [...customizedStages];
        newStages.splice(index, 1);
        saveCustomizedStages(newStages);
    };

    // Handle stage drag and drop
    const handleStageDragStart = (index: number) => {
        setStageDragIndex(index);
    };

    const handleStageDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
    };

    const handleStageDrop = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        if (stageDragIndex === null || stageDragIndex === index) return;

        const newStages = [...customizedStages];
        const [removed] = newStages.splice(stageDragIndex, 1);
        newStages.splice(index, 0, removed);

        saveCustomizedStages(newStages);
        setStageDragIndex(null);
    };

    const handleStageDragEnd = () => {
        setStageDragIndex(null);
    };

    // Save stage changes
    const saveStageChanges = async () => {
        await saveCustomizedStages(customizedStages);
        setIsEditingStages(false);
    };

    // Cancel stage changes
    const cancelStageChanges = () => {
        saveCustomizedStages(stagesBeforeEdit);
        setIsEditingStages(false);
        setEditingStageIndex(null);
        setEditingValue("");
    };

    // Start guided tour
    const startTour = () => {
        setIsTourActive(true);
        const tour = introJs();

        tour.setOptions({
            steps: [
                {
                    intro: 'Welcome to the Projects Page! Let me show you around.'
                },
                {
                    element: document.querySelector('.intro-filters') as HTMLElement,
                    intro: 'Here you can search for projects by name, client, or type.'
                },
                {
                    element: document.querySelector('.intro-create') as HTMLElement,
                    intro: 'Click here to create a new project.'
                },
                {
                    element: document.querySelector('.intro-stages') as HTMLElement,
                    intro: 'These are your project stages. Click on a stage to filter projects.'
                },
                {
                    element: document.querySelector('.intro-customize') as HTMLElement,
                    intro: 'You can customize your stages by clicking here.'
                },
                {
                    element: document.querySelector('.intro-table') as HTMLElement,
                    intro: 'Here you\'ll see all your projects. Click on a project to view details.'
                },
                {
                    element: document.querySelector('.intro-actions') as HTMLElement,
                    intro: 'Click here to edit or delete a project.'
                },
            ],
            exitOnOverlayClick: true,
            showStepNumbers: false,
            showBullets: true,
            showProgress: true,
            disableInteraction: false,
            tooltipClass: 'customTooltip',
        });

        tour.onexit(() => {
            setIsTourActive(false);
        });

        tour.oncomplete(() => {
            setIsTourActive(false);
        });

        tour.start();
    };

    // Handle click outside dropdown
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                activeDropdown &&
                portalDropdownRef.current &&
                !portalDropdownRef.current.contains(event.target as Node) &&
                Object.values(dropdownTriggerRefs.current).every(
                    (ref) => !ref || !ref.contains(event.target as Node)
                )
            ) {
                setActiveDropdown(null);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [activeDropdown]);

    // Update filtered projects when filters or sorting change
    useEffect(() => {
        setFilteredProjects(
            filterAndSortProjects(
                projects,
                searchQuery,
                filterType,
                filterStage,
                sortField,
                sortDirection
            )
        );
    }, [projects, searchQuery, filterType, filterStage, sortField, sortDirection, setFilteredProjects]);

    // Show loading state
    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Spinner size="lg" />
            </div>
        );
    }

    // Show error state
    if (error) {
        return (
            <div className="bg-red-100 border-l-4 border-red-500 p-4 mb-8">
                <div className="flex">
                    <div className="flex-shrink-0">
                        <HelpCircle className="h-5 w-5 text-red-500" />
                    </div>
                    <div className="ml-3">
                        <p className="text-sm text-red-700">
                            Error: {error}
                            {isFallback && " (Using fallback data)"}
                        </p>
                        {dbStatus && !dbStatus.exists && (
                            <p className="mt-2 text-sm text-red-700">
                                Database error: {dbStatus.details}
                            </p>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="relative px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto">
            {/* Filters Section */}
            <div className="intro-filters">
                <ProjectListFilters
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    filterType={filterType}
                    setFilterType={setFilterType}
                    projectTypes={projectTypes}
                    handleCreateProject={handleCreateProject}
                    startTour={startTour}
                />
            </div>

            {/* Stages Section */}
            <div className="intro-stages">
                <ProjectStageBar
                    stages={customizedStages}
                    stageCounts={stageCounts}
                    filterStage={filterStage}
                    handleStageFilter={handleStageFilter}
                    isEditingStages={isEditingStages}
                    setIsEditingStages={setIsEditingStages}
                    onCustomizeStages={handleCustomizeStages}
                    onSaveStageChanges={saveStageChanges}
                    onCancelStageChanges={cancelStageChanges}
                    editingStageIndex={editingStageIndex}
                    editingValue={editingValue}
                    setEditingValue={setEditingValue}
                    handleStageEditStart={handleStageEditStart}
                    handleStageEditSave={handleStageEditSave}
                    handleStageEditCancel={handleStageEditCancel}
                    handleStageAdd={handleStageAdd}
                    handleStageRemove={handleStageRemove}
                    stageDragIndex={stageDragIndex}
                    handleStageDragStart={handleStageDragStart}
                    handleStageDragOver={handleStageDragOver}
                    handleStageDrop={handleStageDrop}
                    handleStageDragEnd={handleStageDragEnd}
                />
            </div>

            {/* Projects Table */}
            <div className="intro-table">
                <ProjectListTable
                    projects={filteredProjects}
                    handleEditProject={handleEditProject}
                    handleDeleteProject={openDeleteConfirmDialog}
                    activeDropdown={activeDropdown}
                    setActiveDropdown={setActiveDropdown}
                    dropdownPosition={dropdownPosition}
                    dropdownTriggerRefs={dropdownTriggerRefs}
                    portalDropdownRef={portalDropdownRef}
                    toggleDropdown={toggleDropdown}
                    sortField={sortField}
                    sortDirection={sortDirection}
                    toggleSort={toggleSort}
                    customizedStages={customizedStages}
                    handleUpdateProjectStage={handleUpdateProjectStage}
                />
            </div>

            {/* Project Form Modal */}
            <ProjectFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={handleProjectSuccess}
                project={currentProject}
            />

            {/* Customize Stages Modal */}
            <CustomizeStagesModal
                isOpen={isCustomizeModalOpen}
                onClose={() => setIsCustomizeModalOpen(false)}
                onSave={handleSaveCustomizedStages}
                currentStages={customizedStages}
            />

            <ConfirmDeleteDialog
                isOpen={!!confirmDeleteProjectId}
                onClose={() => {
                    setConfirmDeleteProjectId(null);
                    setProjectToDeleteName(undefined);
                }}
                onConfirm={performDeleteProject}
                itemName={projectToDeleteName}
                title="Delete Project"
                message={
                    <p className="mb-4 text-sm text-gray-600">
                        Are you sure you want to delete the project <span className="font-semibold">{projectToDeleteName || 'this project'}</span>?
                        This will also remove its associated tasks and files. This action cannot be undone.
                    </p>
                }
            />
        </div>
    );
};

export default ProjectsList; 
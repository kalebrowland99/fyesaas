import React, { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { MoreVertical, Pencil, Trash, ArrowUp, ArrowDown, ChevronDown, Calendar, User } from 'lucide-react';
import { EnhancedProject } from './types';
import { formatDate, formatTimeSince } from './utils';
import CustomStageSelect from '../../common/CustomStageSelect';

interface ProjectListTableProps {
    projects: EnhancedProject[];
    handleEditProject: (project: EnhancedProject) => void;
    handleDeleteProject: (projectId: string, projectName?: string) => void;
    activeDropdown: string | null;
    setActiveDropdown: (id: string | null) => void;
    dropdownPosition: { top: number; left: number; width: number } | null;
    dropdownTriggerRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
    portalDropdownRef: React.MutableRefObject<HTMLDivElement | null>;
    toggleDropdown: (id: string) => void;
    sortField: 'project_name' | 'project_type' | 'start_date' | 'created_at';
    sortDirection: 'asc' | 'desc';
    toggleSort: (field: 'project_name' | 'project_type' | 'start_date' | 'created_at') => void;
    customizedStages: string[];
    handleUpdateProjectStage: (projectId: string, stage: string) => Promise<void>;
}

const ProjectListTable: React.FC<ProjectListTableProps> = ({
    projects,
    handleEditProject,
    handleDeleteProject,
    activeDropdown,
    setActiveDropdown,
    dropdownPosition,
    dropdownTriggerRefs,
    portalDropdownRef,
    toggleDropdown,
    sortField,
    sortDirection,
    toggleSort,
    customizedStages,
    handleUpdateProjectStage
}) => {
    const navigate = useNavigate();
    const [isMobile, setIsMobile] = useState(false);
    
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const handleProjectClick = (projectId: string) => {
        navigate(`/projects/${projectId}`);
    };

    const getSortIcon = (field: 'project_name' | 'project_type' | 'start_date' | 'created_at') => {
        if (sortField === field) {
            return sortDirection === 'asc' ? <ArrowUp className="h-4 w-4 inline-block ml-1" /> : <ArrowDown className="h-4 w-4 inline-block ml-1" />;
        }
        return null;
    };

    const handleToggleDropdown = (id: string) => {
        toggleDropdown(id);
    };

    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            {/* Mobile Card View */}
            {isMobile && (
                <div className="divide-y divide-gray-200">
                    {projects.length === 0 ? (
                        <div className="p-4 text-sm text-gray-500 text-center">No projects found</div>
                    ) : (
                        projects.map((project) => (
                            <div 
                                key={project.id}
                                className="p-4 hover:bg-gray-50"
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <div 
                                        className="text-sm font-medium text-gray-900 pr-2 cursor-pointer"
                                        onClick={() => handleProjectClick(project.id)}
                                    >
                                        {project.project_name}
                                    </div>
                                    <div 
                                        className="cursor-pointer text-gray-500 hover:text-gray-700 p-1"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleToggleDropdown(project.id);
                                        }}
                                        ref={(el) => { dropdownTriggerRefs.current[project.id] = el; }}
                                    >
                                        <MoreVertical className="h-5 w-5" />
                                    </div>
                                </div>
                                
                                <div 
                                    className="grid grid-cols-2 gap-2 text-xs text-gray-500 mb-3 cursor-pointer"
                                    onClick={() => handleProjectClick(project.id)}
                                >
                                    <div className="flex items-center">
                                        <span className="inline-block w-16">Type:</span> 
                                        {project.project_type || "—"}
                                    </div>
                                    <div className="flex items-center">
                                        <User className="h-3 w-3 mr-1" />
                                        <span>{project.client_name || "—"}</span>
                                    </div>
                                    <div className="flex items-center">
                                        <Calendar className="h-3 w-3 mr-1" />
                                        <span>{project.start_date ? formatDate(project.start_date) : "—"}</span>
                                    </div>
                                    <div className="flex items-center">
                                        <span className="inline-block w-16">Created:</span>
                                        {formatTimeSince(project.created_at)}
                                    </div>
                                </div>
                                
                                <div className="w-full mt-2">
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                        Project Status
                                    </label>
                                    <CustomStageSelect 
                                        stages={customizedStages}
                                        currentStage={project.stage || null}
                                        onStageSelect={(newStage) => {
                                            handleUpdateProjectStage(project.id, newStage);
                                        }}
                                    />
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}
            
            {/* Desktop Table View */}
            {!isMobile && (
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th
                                scope="col"
                                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                                onClick={() => toggleSort('project_name')}
                            >
                                Project Name {getSortIcon('project_name')}
                            </th>
                            <th
                                scope="col"
                                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                                onClick={() => toggleSort('project_type')}
                            >
                                Type {getSortIcon('project_type')}
                            </th>
                            <th
                                scope="col"
                                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                            >
                                Client
                            </th>
                            <th
                                scope="col"
                                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                                onClick={() => toggleSort('start_date')}
                            >
                                Date {getSortIcon('start_date')}
                            </th>
                            <th
                                scope="col"
                                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                                onClick={() => toggleSort('created_at')}
                            >
                                Created {getSortIcon('created_at')}
                            </th>
                            <th
                                scope="col"
                                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                            >
                                Status
                            </th>
                            <th scope="col" className="relative px-6 py-3">
                                <span className="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {projects.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="px-6 py-4 text-sm text-gray-500 text-center">No projects found</td>
                            </tr>
                        ) : (
                            projects.map((project) => (
                                <tr
                                    key={project.id}
                                    className="hover:bg-gray-50 cursor-pointer"
                                    onClick={() => handleProjectClick(project.id)}
                                >
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-gray-900">
                                            {project.project_name}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-gray-500">
                                            {project.project_type}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-gray-500">
                                            {project.client_name || "—"}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-gray-500">
                                            {project.start_date ? formatDate(project.start_date) : "—"}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-gray-500">
                                            {formatTimeSince(project.created_at)}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="relative w-full">
                                            <select
                                                value={project.stage || ''}
                                                onChange={async (e) => {
                                                    e.stopPropagation();
                                                    await handleUpdateProjectStage(project.id, e.target.value);
                                                }}
                                                onClick={(e) => e.stopPropagation()}
                                                className="block w-full pl-3 pr-10 py-2 text-sm border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 rounded-md shadow-sm appearance-none bg-white hover:border-gray-400 cursor-pointer"
                                            >
                                                {customizedStages.map((stageOption) => (
                                                    <option key={stageOption} value={stageOption}>{stageOption}</option>
                                                ))}
                                                {!customizedStages.includes(project.stage || '') && project.stage && (
                                                    <option key={project.stage} value={project.stage}>{project.stage} (current)</option>
                                                )}
                                                {(!project.stage && !customizedStages.includes('INQUIRY')) && (
                                                    <option key="INQUIRY_fallback" value="INQUIRY">INQUIRY</option>
                                                )}
                                            </select>
                                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                                                <ChevronDown className="h-4 w-4" />
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium relative">
                                        <div
                                            className="cursor-pointer text-gray-500 hover:text-gray-700 intro-actions"
                                            onClick={(e) => { e.stopPropagation(); handleToggleDropdown(project.id); }}
                                            ref={(el) => { dropdownTriggerRefs.current[project.id] = el; }}
                                        >
                                            <MoreVertical className="h-5 w-5" />
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            )}

            {/* Dropdown Portal */}
            {activeDropdown && dropdownPosition && createPortal(
                <div
                    ref={portalDropdownRef}
                    className="absolute z-30 mt-0 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 focus:outline-none"
                    style={{ top: `${dropdownPosition.top}px`, left: `${dropdownPosition.left}px`, width: `${dropdownPosition.width}px` }}
                >
                    <div className="py-1" role="none">
                        <button
                            className="flex items-center text-gray-700 px-4 py-2 text-sm w-full text-left hover:bg-gray-100"
                            onClick={(e) => {
                                e.stopPropagation();
                                const project = projects.find((p) => p.id === activeDropdown);
                                if (project) { handleEditProject(project); setActiveDropdown(null); }
                            }}
                        >
                            <Pencil className="h-4 w-4 mr-2" /> Edit
                        </button>
                        <button
                            className="flex items-center text-red-700 px-4 py-2 text-sm w-full text-left hover:bg-gray-100"
                            onClick={(e) => {
                                e.stopPropagation();
                                const project = projects.find((p) => p.id === activeDropdown);
                                if (project) { handleDeleteProject(project.id, project.project_name); setActiveDropdown(null); }
                            }}
                        >
                            <Trash className="h-4 w-4 mr-2" /> Delete
                        </button>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default ProjectListTable; 
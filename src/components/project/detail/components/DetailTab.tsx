import React from 'react';
import { Project } from '../../../../types/project';
import { formatDate, formatTime } from '../utils';
import { Edit3, Calendar } from 'lucide-react';
import Button from '../../../common/Button';

interface DetailTabProps {
    project: Project;
    onEditProject: () => void;
}

const DetailTab: React.FC<DetailTabProps> = ({
    project,
    onEditProject
}) => {
    return (
        <div className="bg-white rounded-lg p-6 shadow">
            {/* Project Details Section */}
            <div className="flex justify-between mb-6">
                <div className="flex items-center">
                    <h2 className="text-lg font-semibold text-gray-800">Project Details</h2>
                </div>
                <Button
                    onClick={onEditProject}
                    variant="primary"
                    size="sm"
                >
                    <span className="flex items-center justify-center">
                        <Edit3 className="w-4 h-4 mr-1.5" />
                        Edit Project
                    </span>
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Left Column */}
                <div>
                    <div className="mb-6">
                        <h3 className="text-sm font-medium text-gray-500 mb-2">Project Name</h3>
                        <input
                            type="text"
                            value={project.project_name}
                            readOnly
                            className="w-full p-2 border border-gray-300 rounded bg-white"
                        />
                    </div>

                    <div className="mb-6">
                        <h3 className="text-sm font-medium text-gray-500 mb-2">Project Type</h3>
                        <input
                            type="text"
                            value={project.project_type}
                            readOnly
                            className="w-full p-2 border border-gray-300 rounded bg-white"
                        />
                    </div>

                    <div className="mb-6">
                        <div className="flex items-center mb-2">
                            <Calendar className="w-4 h-4 text-gray-500 mr-1" />
                            <h3 className="text-sm font-medium text-gray-500">Date & Location</h3>
                        </div>

                        <div className="mb-4">
                            <label className="block text-xs text-gray-500 mb-1">Project Date</label>
                            <div className="flex space-x-2">
                                <input
                                    type="text"
                                    value={formatDate(project.start_date)}
                                    readOnly
                                    className="flex-1 p-2 border border-gray-300 rounded bg-white"
                                />
                                <input
                                    type="text"
                                    value={formatTime(project.start_time || undefined)}
                                    readOnly
                                    className="w-24 p-2 border border-gray-300 rounded bg-white"
                                />
                            </div>
                        </div>

                        {project.end_date && (
                            <div className="mb-4">
                                <label className="block text-xs text-gray-500 mb-1">End Date</label>
                                <div className="flex space-x-2">
                                    <input
                                        type="text"
                                        value={formatDate(project.end_date)}
                                        readOnly
                                        className="flex-1 p-2 border border-gray-300 rounded bg-white"
                                    />
                                    <input
                                        type="text"
                                        value={formatTime(project.end_time || undefined)}
                                        readOnly
                                        className="w-24 p-2 border border-gray-300 rounded bg-white"
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="block text-xs text-gray-500 mb-1">Timezone</label>
                            <input
                                type="text"
                                value={project.timezone || 'Not specified'}
                                readOnly
                                className="w-full p-2 border border-gray-300 rounded bg-white"
                            />
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div>
                    <div className="mb-6">
                        <h3 className="text-sm font-medium text-gray-500 mb-2">Lead Source</h3>
                        <input
                            type="text"
                            value={project.lead_source || 'Not specified'}
                            readOnly
                            className="w-full p-2 border border-gray-300 rounded bg-white"
                        />
                    </div>

                    {project.notes && (
                        <div className="mb-6">
                            <h3 className="text-sm font-medium text-gray-500 mb-2">Project Overview/Notes</h3>
                            <textarea
                                value={project.notes}
                                readOnly
                                className="w-full p-3 border border-gray-300 rounded bg-gray-50 h-32"
                                placeholder="No project overview/notes provided."
                            />
                        </div>
                    )}

                    <div>
                        <h3 className="text-sm font-medium text-gray-500 mb-2">Created</h3>
                        <p className="text-sm text-gray-700">
                            {project.created_at
                                ? new Date(project.created_at).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                })
                                : 'N/A'}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DetailTab;

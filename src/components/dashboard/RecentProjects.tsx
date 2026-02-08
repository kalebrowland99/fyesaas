import React from 'react';
import { useNavigate } from 'react-router-dom';
import Spinner from '../common/Spinner';

interface Project {
  id: string;
  name: string;
  createdAt: string;
  status?: string;
}

interface RecentProjectsProps {
  projects?: Project[];
  loading?: boolean;
}

const RecentProjects: React.FC<RecentProjectsProps> = ({ 
  projects = [], 
  loading = false 
}) => {
  const navigate = useNavigate();

  const handleProjectClick = (projectId: string) => {
    navigate(`/projects/${projectId}`);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <Spinner size="h-8 w-8" />
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="text-gray-500 text-sm">
        <p>No recent projects found.</p>
        <button 
          onClick={() => navigate('/projects')}
          className="text-blue-500 hover:text-blue-700 mt-1"
        >
          Create your first project
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="space-y-2">
        {projects.map((project) => (
          <div 
            key={project.id}
            onClick={() => handleProjectClick(project.id)}
            className="bg-white rounded-lg border border-gray-200 p-3 cursor-pointer hover:bg-gray-50 transition"
          >
            <div className="flex justify-between items-center">
              <h4 className="font-medium text-gray-900">{project.name}</h4>
              {project.status && (
                <span className={`text-xs px-2 py-1 rounded-full ${
                  project.status === 'active' ? 'bg-green-100 text-green-800' :
                  project.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {project.status}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Created {new Date(project.createdAt).toLocaleDateString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecentProjects; 
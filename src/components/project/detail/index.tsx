import React from "react";
import { useParams } from "react-router-dom";
import DetailView from "./DetailView";

const ProjectDetail: React.FC = () => {
    const { projectId } = useParams<{ projectId: string }>();

    if (!projectId) {
        return <div>Project ID not found</div>;
    }

    return <DetailView projectId={projectId} />;
};

export default ProjectDetail; 
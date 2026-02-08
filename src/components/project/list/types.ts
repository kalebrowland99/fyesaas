import { Project } from "../../../lib/projects";
import { ProjectStage } from "../../../types/project";

// Enhanced Project interface with stage and client_name
export interface EnhancedProject extends Project {
    stage: string; // Explicitly define stage as non-optional string
    client_name?: string;
}

export interface StageCount {
    active: number;
    inquiry: number;
    followUp: number;
    meeting: number;
    proposalSent: number;
    proposalSigned: number;
    retainerPaid: number;
    planning: number;
    completed: number;
    arc: number;
    [key: string]: number;  // Index signature for dynamic stage names
}

// Props for CustomizeStagesModal component
export interface CustomizeStagesModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (stages: string[]) => void;
    currentStages: string[];
}

// Project stats interface
export interface ProjectStats {
    active: number;
    inquiry: number;
    followUp: number;
    meeting: number;
    proposalSent: number;
    proposalSigned: number;
    retainerPaid: number;
    planning: number;
    completed: number;
    arc: number;
}

// Database status interface
export interface DbStatus {
    exists: boolean;
    rowCount?: number | null;
    error: string | null;
    details?: string;
}

export interface ProjectFilterSortState {
    searchQuery: string;
    filterType: string | null;
    filterStage: ProjectStage | null;
    sortField: 'project_name' | 'project_type' | 'start_date' | 'created_at';
    sortDirection: 'asc' | 'desc';
} 
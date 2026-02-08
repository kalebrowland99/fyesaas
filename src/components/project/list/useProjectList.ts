import { useState, useEffect, useCallback } from "react";
import { toast } from "react-hot-toast";
import { getProjectsWithClients } from "../../../lib/projectService";
import { getProjectStats, checkDatabaseStatus, updateProject, deleteProject } from "../../../lib/projects";
import { supabase } from "../../../lib/supabase";
import { PROJECT_STAGES } from "../../../types/project";
import { EnhancedProject, StageCount } from "./types";
import { stageToCountKey } from "./utils";

// Fallback data
const FALLBACK_PROJECTS: EnhancedProject[] = [
    {
        id: "1",
        project_name: "Sarah & John Wedding",
        project_type: "Wedding",
        lead_source: "Instagram",
        start_date: "2024-06-15",
        start_time: "14:00",
        timezone: "UTC-05:00",
        user_id: "00000000-0000-0000-0000-000000000000",
        created_at: "2024-03-01T00:00:00Z",
        updated_at: "2024-03-15T00:00:00Z",
        stage: PROJECT_STAGES[0],
    },
    {
        id: "2",
        project_name: "Corporate Event - Tech Corp",
        project_type: "Corporate",
        lead_source: "Referral",
        start_date: "2024-07-20",
        start_time: "09:00",
        end_date: "2024-07-20",
        end_time: "17:00",
        timezone: "UTC-08:00",
        user_id: "00000000-0000-0000-0000-000000000000",
        created_at: "2024-02-28T00:00:00Z",
        updated_at: "2024-03-14T00:00:00Z",
        stage: PROJECT_STAGES[0],
    },
    {
        id: "3",
        project_name: "Emily & Mike Wedding",
        project_type: "Wedding",
        lead_source: "Google Search",
        start_date: "2024-08-10",
        timezone: "UTC-06:00",
        user_id: "00000000-0000-0000-0000-000000000000",
        created_at: "2024-02-27T00:00:00Z",
        updated_at: "2024-03-13T00:00:00Z",
        stage: PROJECT_STAGES[0],
    },
];

const FALLBACK_STATS: StageCount = {
    active: 3,
    inquiry: 1,
    followUp: 0,
    meeting: 0,
    proposalSent: 1,
    proposalSigned: 0,
    retainerPaid: 0,
    planning: 2,
    completed: 0,
    arc: 0,
};

export function useProjectList() {
    const [projects, setProjects] = useState<EnhancedProject[]>([]);
    const [filteredProjects, setFilteredProjects] = useState<EnhancedProject[]>([]);
    const [stageCounts, setStageCounts] = useState<StageCount>(FALLBACK_STATS);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isFallback, setIsFallback] = useState(false);
    const [dbStatus, setDbStatus] = useState<{
        exists: boolean;
        rowCount?: number | null;
        error: string | null;
        details?: string;
    } | null>(null);
    const [currentProject, setCurrentProject] = useState<EnhancedProject | undefined>(undefined);
    const [customizedStages, setCustomizedStages] = useState<string[]>([]);

    // Load projects data
    const loadData = useCallback(async () => {
        try {
            console.log("Loading projects data...");

            // First check database status
            const status = await checkDatabaseStatus();
            setDbStatus(status as any);
            console.log("Database status:", status);

            if (!status.exists) {
                console.error("Database check failed:", status.error);
                throw new Error(`Database error: ${status.details}`);
            }

            // Check authentication
            const session = await supabase.auth.getSession();
            if (!session.data.session?.user.id) {
                console.error("No authenticated user found");
                throw new Error("Please log in to view projects");
            }

            const userId = session.data.session.user.id;
            console.log("Authenticated user ID:", userId);

            // Load projects with client information
            const { data: projectsData, error: projectsError } =
                await getProjectsWithClients();
            if (projectsError) {
                console.error("Error loading projects:", projectsError);
                throw new Error(`Failed to load projects: ${projectsError.message}`);
            }

            // Filter out projects with invalid 'created_at' (must be a non-empty string)
            const validProjectsData = (projectsData || []).filter(p => {
                if (typeof p.created_at !== 'string' || p.created_at === '') {
                    console.warn('Project data has invalid or missing created_at, filtering out:', p);
                    return false;
                }
                return true;
            });

            // Map valid projectsData to EnhancedProject[] ensuring type compatibility
            const enhancedProjectsData = validProjectsData.map((p: any) => ({
                ...p,
                created_at: p.created_at as string, // Already validated by filter
                client_name: p.client_name || undefined,
                lead_source: p.lead_source || undefined,
                start_time: p.start_time || undefined,
                end_date: p.end_date || undefined,
                end_time: p.end_time || undefined,
                timezone: p.timezone || undefined,
                updated_at: p.updated_at || undefined,
                notes: p.notes || undefined,
                stage: p.stage || PROJECT_STAGES[0], // Ensure stage is a non-optional string
            }));
            setProjects(enhancedProjectsData);
            setFilteredProjects(enhancedProjectsData);

            // Load stats
            const { data: statsData, error: statsError } = await getProjectStats(userId);
            if (statsError) {
                console.error("Error loading project stats:", statsError);
                throw new Error(`Failed to load project statistics: ${statsError}`);
            }
            setStageCounts(statsData || FALLBACK_STATS);
            setIsFallback(false);
        } catch (err) {
            console.error("Error in loadData:", err);
            setError(err instanceof Error ? err.message : "Failed to load projects");
            // Use fallback data
            setProjects(FALLBACK_PROJECTS);
            setFilteredProjects(FALLBACK_PROJECTS);
            setStageCounts(FALLBACK_STATS);
            setIsFallback(true);
        } finally {
            setLoading(false);
        }
    }, []);

    // Load custom stages from local storage
    const loadCustomizedStages = useCallback(async () => {
        try {
            const storedStages = localStorage.getItem("customizedStages");
            if (storedStages) {
                setCustomizedStages(JSON.parse(storedStages));
            } else {
                // Start with default stages if none are stored
                setCustomizedStages(PROJECT_STAGES);
            }
        } catch (err) {
            console.error("Error loading customized stages:", err);
            setCustomizedStages(PROJECT_STAGES);
        }
    }, []);

    // Handle saving customized stages
    const saveCustomizedStages = useCallback(async (stages: string[]) => {
        try {
            localStorage.setItem("customizedStages", JSON.stringify(stages));
            setCustomizedStages(stages);
            toast.success("Project stages updated");
        } catch (err) {
            console.error("Error saving customized stages:", err);
            toast.error("Failed to save project stages");
        }
    }, []);

    // Recalculate stage counts based on current projects
    const recalculateStageCounts = useCallback(() => {
        const counts: Record<string, number> = {
            active: 0,
        };

        // Initialize with 0 for all customized stages
        customizedStages.forEach(stage => {
            const key = stageToCountKey(stage);
            counts[key] = 0;
        });

        // Count projects per stage
        projects.forEach(project => {
            // Count active projects (any project not in COMPLETED or ARCHIVED stage)
            if (project.stage !== "COMPLETED" && project.stage !== "ARCHIVED") {
                counts.active += 1;
            }

            if (project.stage) {
                const key = stageToCountKey(project.stage);
                if (counts[key] !== undefined) {
                    counts[key] += 1;
                } else {
                    counts[key] = 1;
                }
            }
        });

        setStageCounts(counts as StageCount);
    }, [projects, customizedStages]);

    // Update a project's stage
    const handleUpdateProjectStage = useCallback(async (projectId: string, stage: string) => {
        try {
            await updateProject(projectId, { stage: stage } as any); // Cast to any to bypass type error

            // Update local state
            setProjects(prev =>
                prev.map(p => (p.id === projectId ? { ...p, stage } : p))
            );

            recalculateStageCounts();
            toast.success("Project stage updated");
        } catch (err) {
            console.error("Error updating project stage:", err);
            toast.error("Failed to update project stage");
        }
    }, [recalculateStageCounts]);

    // Delete a project
    const handleDeleteProject = useCallback(async (projectId: string) => {
        try {
            await deleteProject(projectId);

            // Update local state
            setProjects(prev => prev.filter(p => p.id !== projectId));
            setFilteredProjects(prev => prev.filter(p => p.id !== projectId));

            recalculateStageCounts();
            toast.success("Project deleted");
        } catch (err) {
            console.error("Error deleting project:", err);
            toast.error("Failed to delete project");
        }
    }, [recalculateStageCounts]);

    // Initial data load
    useEffect(() => {
        loadData();
        loadCustomizedStages();
    }, [loadData, loadCustomizedStages]);

    // Recalculate stage counts when projects or customized stages change
    useEffect(() => {
        if (projects.length > 0) {
            recalculateStageCounts();
        }
    }, [projects, customizedStages, recalculateStageCounts]);

    return {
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
    };
} 
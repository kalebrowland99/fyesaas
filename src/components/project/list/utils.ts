import { ProjectStats, EnhancedProject } from "./types";

/**
 * Formats a date string into a user-friendly format
 */
export function formatDate(dateStr: string): string {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

/**
 * Formats the time since a given date string
 */
export function formatTimeSince(dateStr: string): string {
    if (!dateStr) return "";

    const date = new Date(dateStr);
    const now = new Date();

    if (isNaN(date.getTime())) {
        console.error("Invalid date string:", dateStr);
        return "Invalid date";
    }

    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    // Handle future dates
    if (seconds < 0) {
        return "in the future";
    }

    let interval = Math.floor(seconds / 31536000); // years
    if (interval >= 1) {
        return interval === 1 ? "1 year ago" : `${interval} years ago`;
    }

    interval = Math.floor(seconds / 2592000); // months
    if (interval >= 1) {
        return interval === 1 ? "1 month ago" : `${interval} months ago`;
    }

    interval = Math.floor(seconds / 86400); // days
    if (interval >= 1) {
        return interval === 1 ? "1 day ago" : `${interval} days ago`;
    }

    interval = Math.floor(seconds / 3600); // hours
    if (interval >= 1) {
        return interval === 1 ? "1 hour ago" : `${interval} hours ago`;
    }

    interval = Math.floor(seconds / 60); // minutes
    if (interval >= 1) {
        return interval === 1 ? "1 minute ago" : `${interval} minutes ago`;
    }

    return "just now";
}

/**
 * Maps a project stage to a count key
 */
export function stageToCountKey(stage: string): string {
    const stageMap: Record<string, string> = {
        INQUIRY: "inquiry",
        "FOLLOW UP": "followUp",
        MEETING: "meeting",
        "PROPOSAL SENT": "proposalSent",
        "PROPOSAL SIGNED": "proposalSigned",
        "RETAINER PAID": "retainerPaid",
        PLANNING: "planning",
        COMPLETED: "completed",
        "ARCHIVED": "arc"
    };

    return stageMap[stage] || stage.toLowerCase().replace(/\s+/g, "");
}

/**
 * Filters and sorts projects based on provided criteria
 */
export function filterAndSortProjects(
    projects: EnhancedProject[],
    searchQuery: string,
    filterType: string | null,
    filterStage: string | null,
    sortField: 'project_name' | 'project_type' | 'start_date' | 'created_at',
    sortDirection: 'asc' | 'desc'
): EnhancedProject[] {
    let filtered = projects;

    // Apply search filter
    if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filtered = filtered.filter(
            (p) =>
                p.project_name?.toLowerCase().includes(query) ||
                p.project_type?.toLowerCase().includes(query) ||
                p.client_name?.toLowerCase().includes(query)
        );
    }

    // Apply type filter
    if (filterType) {
        filtered = filtered.filter((p) => p.project_type === filterType);
    }

    // Apply stage filter
    if (filterStage) {
        filtered = filtered.filter((p) => p.stage === filterStage);
    }

    // Apply sorting
    filtered = [...filtered].sort((a, b) => {
        if (!a[sortField] && !b[sortField]) return 0;
        if (!a[sortField]) return 1;
        if (!b[sortField]) return -1;

        let comparison = 0;

        if (sortField === 'created_at' || sortField === 'start_date') {
            // Sort dates
            const dateA = new Date(a[sortField] as string).getTime();
            const dateB = new Date(b[sortField] as string).getTime();
            comparison = dateA - dateB;
        } else {
            // Sort strings
            comparison = (a[sortField] as string).localeCompare(b[sortField] as string);
        }

        return sortDirection === 'asc' ? comparison : -comparison;
    });

    return filtered;
} 
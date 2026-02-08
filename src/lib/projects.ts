import { supabase } from "./supabase";

export interface Project {
  id: string;
  project_name: string;
  project_type: string;
  lead_source?: string;
  timezone?: string;
  start_date: string;
  start_time?: string;
  end_date?: string;
  end_time?: string;
  user_id: string;
  created_at: string;
  updated_at?: string;
}

// Get all projects for a user
export async function getProjects() {
  try {
    console.log("Starting getProjects function...");

    // Log Supabase client state
    console.log("Supabase client state:", {
      hasAuth: !!supabase.auth.getSession(),
    });

    // Fetch projects without filtering by user
    console.log("Executing Supabase query...");
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });

    console.log("Supabase response:", {
      hasData: !!data,
      dataLength: data?.length,
      error: error?.message,
      rawData: data,
    });

    if (error) {
      console.error("Error fetching projects:", error);
      return { data: null, error: error.message };
    }

    // Log the actual data we're returning
    console.log("Returning projects:", {
      count: data?.length || 0,
      projects: data,
    });

    return { data, error: null };
  } catch (err) {
    console.error("Unexpected error in getProjects:", err);
    return {
      data: null,
      error:
        err instanceof Error ? err.message : "An unexpected error occurred",
    };
  }
}

// Get project by ID
export async function getProjectById(projectId: string, userId: string) {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .eq("user_id", userId)
    .single();

  return { data, error };
}

// Create a new project
export async function createProject(
  project: Omit<Project, "id" | "created_at" | "updated_at" | "user_id">
) {
  // Get the current user's ID
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  
  if (sessionError || !sessionData.session?.user.id) {
    return { 
      data: null, 
      error: sessionError || new Error('No authenticated user found')
    };
  }

  const { data, error } = await supabase
    .from("projects")
    .insert([
      {
        ...project,
        user_id: sessionData.session.user.id,
        created_at: new Date().toISOString(),
      },
    ])
    .select()
    .single();

  return { data, error };
}

// Update a project
export async function updateProject(
  projectId: string,
  updates: Partial<Omit<Project, "id" | "user_id" | "created_at" | "updated_at">>
) {
  // Get the current user's ID
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  
  if (sessionError || !sessionData.session?.user.id) {
    return { 
      data: null, 
      error: sessionError || new Error('No authenticated user found')
    };
  }

  const { data, error } = await supabase
    .from("projects")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", projectId)
    .eq("user_id", sessionData.session.user.id)
    .select()
    .single();

  return { data, error };
}

// Delete a project
export async function deleteProject(projectId: string) {
  // Get the current user's ID
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  
  if (sessionError || !sessionData.session?.user.id) {
    return { 
      error: sessionError || new Error('No authenticated user found')
    };
  }

  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("id", projectId)
    .eq("user_id", sessionData.session.user.id);

  return { error };
}

// Get project statistics
export async function getProjectStats(userId: string) {
  const { data, error } = await supabase
    .from("projects")
    .select("stage")
    .eq("user_id", userId);

  if (error) return { error };

  const stats = {
    active: 0,
    inquiry: 0,
    followUp: 0,
    meeting: 0,
    proposalSent: 0,
    proposalSigned: 0,
    retainerPaid: 0,
    planning: 0,
    completed: 0,
    arc: 0,
  };

  // Count by stage value
  data?.forEach((project) => {
    stats.active++;
    
    // Map stage value to the corresponding stat field
    switch (project.stage) {
      case "INQUIRY":
        stats.inquiry++;
        break;
      case "FOLLOW UP":
        stats.followUp++;
        break;
      case "MEETING":
        stats.meeting++;
        break;
      case "PROPOSAL SENT":
        stats.proposalSent++;
        break;
      case "PROPOSAL SIGNED":
        stats.proposalSigned++;
        break;
      case "RETAINER PAID":
        stats.retainerPaid++;
        break;
      case "PLANNING":
        stats.planning++;
        break;
      case "COMPLETED":
        stats.completed++;
        break;
      case "ARC":
        stats.arc++;
        break;
      default:
        // Default for unknown types
        stats.inquiry++;
    }
  });

  return { data: stats, error: null };
}

// Verify database table structure
export async function verifyTableStructure() {
  try {
    console.log("Verifying projects table structure...");

    // Check if the table exists
    const { error: tableError } = await supabase
      .from("projects")
      .select("id")
      .limit(1);

    if (tableError) {
      console.error("Error checking table:", tableError);
      return {
        exists: false,
        error: "Projects table does not exist or is not accessible",
      };
    }

    // Get the current user's ID
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError || !sessionData.session?.user.id) {
      return { 
        exists: true,
        error: sessionError || "No authenticated user found"
      };
    }

    // Check if we can insert a test record
    const testProject = {
      project_name: "Test Project",
      project_type: "Other",
      start_date: new Date().toISOString().split('T')[0],
      user_id: sessionData.session.user.id,
    };

    const { error: insertError } = await supabase
      .from("projects")
      .insert([testProject]);

    if (insertError) {
      console.error("Error inserting test record:", insertError);
      return {
        exists: true,
        error: "Table exists but has incorrect structure",
      };
    }

    // Clean up test record
    await supabase.from("projects").delete().eq("project_name", "Test Project");

    return { exists: true, error: null };
  } catch (err) {
    console.error("Error verifying table structure:", err);
    return {
      exists: false,
      error:
        err instanceof Error ? err.message : "Failed to verify table structure",
    };
  }
}

// Check database table structure and contents
export async function checkDatabaseStatus() {
  try {
    console.log("Checking database status...");

    // First check if the table exists
    const { error: tableError } = await supabase
      .from("projects")
      .select("id")
      .limit(1);

    if (tableError) {
      console.error("Error checking table:", tableError);
      return {
        exists: false,
        error: tableError.message,
        details: "Could not check table existence",
      };
    }

    // Get row count
    const { count, error: countError } = await supabase
      .from("projects")
      .select("*", { count: "exact", head: true });

    if (countError) {
      console.error("Error getting row count:", countError);
      return {
        exists: true,
        error: countError.message,
        details: "Could not get row count",
      };
    }

    return {
      exists: true,
      rowCount: count,
      error: null,
    };
  } catch (err) {
    console.error("Error checking database status:", err);
    return {
      exists: false,
      error: err instanceof Error ? err.message : "Unknown error",
      details: "Exception during database check",
    };
  }
}

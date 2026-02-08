import React from "react";
// import {
//   IconX,
//   IconCalendar,
//   IconBriefcase,
//   IconLink,
//   IconNotes,
//   IconPlus,
// } from "@tabler/icons-react";

import {
  X,
  Calendar,
  Briefcase,
  Link,
  StickyNote, // or FileText
  Plus
} from "lucide-react";

import { CalendarEvent } from "../hooks/useCalendar";

// Define Project interface if not already globally available
interface Project {
  id: string;
  project_name: string;
}

interface EventTooltipProps {
  event: CalendarEvent;
  projects: Project[]; // Add projects prop
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  position?: { x: number; y: number };
}

const EventTooltip: React.FC<EventTooltipProps> = ({
  event,
  projects, // Destructure projects
  onClose,
  onEdit,
  onDelete,
  position,
}) => {
  const formatDate = (dateTimeString: string) => {
    return new Date(dateTimeString).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (dateTimeString: string) => {
    return new Date(dateTimeString).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  // Attempt to get project information from event
  const projectId = event.extendedProperties?.shared?.projectId;
  const project = projects.find(p => p.id === projectId);
  const projectName = project?.project_name || (projectId ? "Project (Name not found)" : null);
  const projectLink = event.extendedProperties?.shared?.project_link || null;

  return (
    <div
      className="fixed z-50"
      style={{
        top: position?.y || "50%",
        left: position?.x || "50%",
        transform: position ? "translateY(-50%)" : "translate(-50%, -50%)",
      }}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="bg-white rounded-lg shadow-xl w-[400px] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center text-white font-medium">
              {event.summary?.[0]?.toUpperCase() || "E"}
            </div>
            <h2 className="text-xl font-semibold">{event.summary}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1"
          >
            <X size={20} />
          </button>
        </div>

        {/* Date */}
        <div className="px-4 py-2 flex items-center gap-3 text-gray-600">
          <Calendar size={20} />
          <span>
            {event.start.date
              ? `All day - ${formatDate(event.start.date)}`
              : `${formatDate(event.start.dateTime || "")} at ${formatTime(event.start.dateTime || "")}`}
          </span>
        </div>

        {/* Project Link - Updated */}
        {(projectName || projectLink) && (
          <div className="px-4 py-2 flex items-center gap-3">
            <Briefcase size={20} className="text-gray-600" />
            {projectLink ? (
              <a
                href={projectLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline cursor-pointer"
              >
                {projectName || 'View Project'}
              </a>
            ) : (
              <span className="text-gray-700">
                {projectName || 'No project assigned'}
              </span>
            )}
            {projectLink && <Link size={16} className="text-gray-400" />}
          </div>
        )}

        {/* Event Type / Location Details */}
        {event.location && (
          <div className="px-4 py-2 flex items-center gap-3">
            {/* TODO: Could use a different icon based on location type if desired */}
            <Briefcase size={20} className="text-gray-600" /> {/* Using Briefcase as a generic icon for now */}
            <span className="text-gray-700">
              {event.location === "Virtual"
                ? "Virtual Meeting"
                : event.location === "Personal"
                  ? "Personal Event"
                  : event.location}
            </span>
            {/* If it's a virtual meeting and you have a specific join link in event.hangoutLink or similar, display it */}
            {event.location === "Virtual" && event.hangoutLink && (
              <a href={event.hangoutLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-sm ml-auto">
                Join Call
              </a>
            )}
          </div>
        )}

        {/* Description */}
        {event.description && (
          <div className="px-4 py-2 flex items-start gap-3">
            <StickyNote size={20} className="text-gray-600 mt-1" />
            <p className="text-gray-600">{event.description}</p>
          </div>
        )}

        {/* Actions */}
        <div className="px-4 py-3 bg-gray-50 flex justify-end gap-4 border-t mt-2">
          <button
            onClick={onDelete}
            className="text-red-600 hover:text-red-700 transition-colors font-medium"
          >
            DELETE
          </button>
          <button
            onClick={onEdit}
            className="text-blue-600 hover:text-blue-700 transition-colors"
          >
            EDIT
          </button>
        </div>
      </div>
    </div>
  );
};

export default EventTooltip;

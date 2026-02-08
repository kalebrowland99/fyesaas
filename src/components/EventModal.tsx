import React, { useState, useEffect, ChangeEvent } from "react";
// import { IconX, IconTrash } from "@tabler/icons-react";
import { X, Trash } from "lucide-react";
import Modal from "./common/Modal";
import FormInput from "./common/FormInput";
import ModernSelect from "./common/ModernSelect";
import FormButton from "./common/FormButton";
import useFormValidation, { ValidationRules, ValidationRule } from "./common/useFormValidation";
import { CalendarEvent } from "../hooks/useCalendar";

// Define a simple Project interface based on the schema provided earlier
interface Project {
  id: string;
  project_name: string;
}

// Define Form State Interface
interface EventFormState {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  isAllDay: boolean;
  eventType: string; // "in-person", "phone", "video", "personal", "other"
  location: string; // for in-person
  phoneNumber: string; // for phone
  videoType: string; // for video, e.g., "google", "zoom"
  projectId: string; // project ID
}

// Initial Form State
const initialFormState: EventFormState = {
  title: "",
  description: "",
  startDate: "",
  endDate: "",
  isAllDay: false,
  eventType: "in-person",
  location: "",
  phoneNumber: "",
  videoType: "google",
  projectId: "",
};

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (event: Omit<CalendarEvent, "id">) => Promise<void>;
  onDelete?: () => void;
  selectedDate?: Date;
  event?: CalendarEvent;
  projects?: Project[];
}

const EventModal: React.FC<EventModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  onDelete,
  selectedDate,
  event,
  projects,
}) => {
  const {
    formData,
    errors,
    touched,
    rules,
    handleChange,
    setFieldValue, // We will need this for isAllDay and date adjustments
    validateForm,
    resetForm,
    markAsTouched,
  } = useFormValidation<EventFormState>(initialFormState);

  // isVisible state for transitions can be removed if Modal handles its own mounting/unmounting animations
  // const [isVisible, setIsVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // submitError will be handled by errors from useFormValidation generally, or a specific state if needed for general form errors

  // useEffect for isVisible can be removed
  // useEffect(() => {
  //   if (isOpen) {
  //     setIsVisible(true);
  //   } else {
  //     setTimeout(() => setIsVisible(false), 200); // Modal handles its own unmount animations
  //   }
  // }, [isOpen]);

  // Combined useEffect for form initialization
  useEffect(() => {
    if (isOpen) {
      if (event) {
        const isAllDayEvent = Boolean(event.start.date);
        let initialStartDate = "";
        let initialEndDate = "";

        if (isAllDayEvent) {
          initialStartDate = event.start.date || "";
          const tempEndDate = new Date(event.end.date || "");
          tempEndDate.setDate(tempEndDate.getDate() - 1);
          initialEndDate = tempEndDate.toISOString().split("T")[0];
        } else {
          initialStartDate = event.start.dateTime ? new Date(event.start.dateTime).toISOString().slice(0, 16) : "";
          initialEndDate = event.end.dateTime ? new Date(event.end.dateTime).toISOString().slice(0, 16) : "";
        }

        resetForm({
          title: event.summary || "",
          description: event.description || "",
          startDate: initialStartDate,
          endDate: initialEndDate,
          isAllDay: isAllDayEvent,
          eventType: event.location === "Virtual" ? "video" : (event.location === "Office" ? "in-person" : "other"), // Basic mapping
          location: event.location !== "Virtual" && event.location !== "Office" && event.eventType !== "phone" ? event.location || "" : "",
          phoneNumber: event.eventType === "phone" ? event.location || "" : "", // Assuming phone number was stored in location for phone type
          videoType: "google", // Default, can be enhanced if stored
          projectId: event.projectId || "",
        });
      } else if (selectedDate) {
        const date = new Date(selectedDate);
        let initialStartDateStr = "";
        let initialEndDateStr = "";
        const currentIsAllDay = formData.isAllDay; // Use formData state for isAllDay here

        if (currentIsAllDay) {
          initialStartDateStr = date.toISOString().split("T")[0];
          initialEndDateStr = date.toISOString().split("T")[0];
        } else {
          date.setHours(date.getHours() + Math.round(date.getMinutes() / 60));
          date.setMinutes(0);
          initialStartDateStr = date.toLocaleString("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).replace(" ", "T");
          const endDateObj = new Date(date);
          endDateObj.setHours(endDateObj.getHours() + 1);
          initialEndDateStr = endDateObj.toLocaleString("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).replace(" ", "T");
        }
        resetForm({
          ...initialFormState, // Reset to default then apply new dates
          isAllDay: currentIsAllDay,
          startDate: initialStartDateStr,
          endDate: initialEndDateStr,
        });
      } else {
        resetForm(initialFormState);
      }
    }
  }, [isOpen, event, selectedDate, resetForm, setFieldValue]); // Removed formData.isAllDay from deps, setFieldValue will handle it

  // Update dates when isAllDay changes
  useEffect(() => {
    if (!isOpen) return; // Only run when modal is open

    const { startDate, isAllDay } = formData;
    let newStartDate = startDate;
    let newEndDate = formData.endDate;

    if (startDate) { // Only proceed if startDate is set
      const dateObj = isAllDay
        ? (startDate.includes("T") ? new Date(startDate.split("T")[0]) : new Date(startDate))
        : (startDate.includes("T") ? new Date(startDate) : new Date(startDate + "T00:00"));

      if (isAllDay) {
        newStartDate = dateObj.toISOString().split("T")[0];
        newEndDate = dateObj.toISOString().split("T")[0]; // For all-day, start and end are typically same initially
      } else {
        // If switching from all-day to timed, set a default time (e.g., 9 AM)
        if (!startDate.includes("T")) {
          dateObj.setHours(9, 0, 0, 0);
        }
        newStartDate = dateObj.toISOString().slice(0, 16);
        const endDateObj = new Date(dateObj);
        endDateObj.setHours(endDateObj.getHours() + 1);
        newEndDate = endDateObj.toISOString().slice(0, 16);
      }
      setFieldValue("startDate", newStartDate);
      setFieldValue("endDate", newEndDate);
    }
  }, [formData.isAllDay, isOpen]); // React to isAllDay changes while modal is open


  const validationRules: ValidationRules = {
    title: [
      rules.required("Title is required"),
      rules.maxLength(100, "Title must be less than 100 characters"),
    ],
    startDate: [rules.required("Start date is required")],
    endDate: [
      rules.required("End date is required"),
      rules.custom((endDateValue) => {
        const currentFormData = formData; // Capture formData in closure
        if (!currentFormData.startDate || !endDateValue) return true;
        return new Date(endDateValue as string) > new Date(currentFormData.startDate as string);
      }, "End date must be after start date"),
    ],
    description: [
      rules.maxLength(1000, "Description must be less than 1000 characters"),
    ],
    phoneNumber: [ // Optional phone validation
      rules.custom((value) => !value || rules.phone().test(value), 'Please enter a valid phone number')
    ]
    // Other fields like location, videoType, project might not need validation or custom rules
  };

  const formatDateForGoogle = (dateStr: string, isEnd: boolean = false) => {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (formData.isAllDay) {
      const date = new Date(dateStr);
      // Ensure we are using the date part correctly, considering local vs UTC from input type="date"
      const localDate = new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());

      if (isEnd) {
        const nextDay = new Date(localDate);
        nextDay.setDate(nextDay.getDate() + 1);
        return {
          date: nextDay.toISOString().split("T")[0],
          timeZone,
        };
      }
      return {
        date: localDate.toISOString().split("T")[0],
        timeZone,
      };
    }
    const date = new Date(dateStr);
    return {
      dateTime: date.toISOString(),
      timeZone,
    };
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSubmitting) return;

    const isFormValid = validateForm(validationRules);
    if (!isFormValid) return;

    setIsSubmitting(true);
    try {
      const baseEventProps = event // If editing, use existing event as base
        ? {
          ...event, // Spread existing event properties
          // Fields below will be overridden by form data or new defaults if applicable
        }
        : { // Defaults for a new event (many will be filled by Google API)
          attendees: [],
          status: 'confirmed',
          htmlLink: '',
          organizer: { email: '' }, // Google will set this to the authenticated user
          recurrence: [],
          reminders: { useDefault: true, overrides: [] },
          visibility: 'default',
          iCalUID: '', // Google will generate
          eventType: 'default', // Google's internal type
          created: new Date().toISOString(),
          updated: new Date().toISOString(),
          colorId: '1', // Default color
          locked: false,
          privateCopy: false,
          source: {},
          attachments: [],
          guestsCanSeeOtherGuests: true,
          guestsCanModify: false,
          guestsCanInviteOthers: false,
        };

      const eventData: Omit<CalendarEvent, "id"> = {
        ...baseEventProps, // Apply base or existing event props
        summary: formData.title.trim(),
        description: formData.description.trim(),
        start: formatDateForGoogle(formData.startDate),
        end: formatDateForGoogle(formData.endDate, true),
        location: formData.eventType === "in-person" ? formData.location :
          formData.eventType === "phone" ? formData.phoneNumber :
            formData.eventType === "video" ? "Virtual" :
              formData.eventType === "personal" ? "Personal" :
                formData.location || "Other",

        // Override status if needed, or keep from baseEventProps
        status: event?.status || 'confirmed',

        // Update 'updated' timestamp for existing events
        ...(event && { updated: new Date().toISOString() }),

        extendedProperties: {
          shared: {
            ...(formData.projectId && { projectId: formData.projectId }),
            // ...(formData.projectLink && { project_link: formData.projectLink }),
          },
          // Preserve private extended properties if they exist and aren't modified by the form
          ...(event?.extendedProperties?.private && { private: event.extendedProperties.private }),
        },
      };

      await onSubmit(eventData);
      setIsSubmitting(false);
    } catch (err) {
      // Handle error - perhaps set a general submit error state
      console.error("Error submitting event form:", err);
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (onDelete && !isSubmitting) {
      setIsSubmitting(true);
      try {
        await onDelete();
      } catch (err) {
        console.error("Error deleting event:", err);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleSelectChange = (e: { target: { name: string; value: string } }) => {
    const { name, value } = e.target;
    setFieldValue(name, value);
  };

  const commonInputProps = (fieldName: keyof Omit<EventFormState, 'isAllDay'>) => ({
    name: fieldName,
    value: String(formData[fieldName]),
    onChange: handleChange,
    onBlur: () => markAsTouched(fieldName),
    error: errors[fieldName],
    touched: touched[fieldName],
    requirements: (validationRules[fieldName] as ValidationRule[])?.map(r => r.message).filter(Boolean) || [],
  });

  const footerContent = (
    <div className="flex items-center justify-between w-full">
      <div>
        {event && onDelete && (
          <FormButton
            type="button"
            variant="danger"
            onClick={handleDelete}
            disabled={isSubmitting}
            icon={<Trash className="w-4 h-4 mr-2" />}
          >
            Delete
          </FormButton>
        )}
      </div>
      <div className="flex gap-3">
        <FormButton
          type="submit"
          variant="primary"
          isLoading={isSubmitting}
          disabled={isSubmitting}
          onClick={handleSubmit}
        >
          {isSubmitting ? "Scheduling..." : "SCHEDULE"}
        </FormButton>
      </div>
    </div>
  );

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={event ? "Edit meeting" : "Create new meeting"}
      footer={footerContent}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit}>
        {errors.form && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md text-sm">
            {errors.form}
          </div>
        )}
        <div className="space-y-6">
          <FormInput
            label="Title"
            {...commonInputProps("title")}
            required
            placeholder="E.g. Brainstorming with Kate"
          />

          {/* Date Section */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-900">
              DATE
            </label>
            <div className="flex items-center gap-2 mb-1">
              <input
                type="checkbox"
                id="isAllDay"
                name="isAllDay"
                checked={formData.isAllDay}
                onChange={(e) => {
                  setFieldValue("isAllDay", e.target.checked);
                }}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 transition-colors duration-150"
              />
              <label htmlFor="isAllDay" className="text-sm text-gray-700">
                All day
              </label>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormInput
                label="Start date"
                type={formData.isAllDay ? "date" : "datetime-local"}
                {...commonInputProps("startDate")}
                required
              />
              <FormInput
                label="End date"
                type={formData.isAllDay ? "date" : "datetime-local"}
                {...commonInputProps("endDate")}
                required
              />
            </div>
          </div>

          {/* Type */}
          <ModernSelect
            label="Type"
            name="eventType"
            value={formData.eventType}
            onChange={handleSelectChange}
            onBlur={() => markAsTouched('eventType')}
            options={[
              { value: "in-person", label: "In person" },
              { value: "phone", label: "Phone call" },
              { value: "video", label: "Video call" },
              { value: "personal", label: "Personal" },
              { value: "other", label: "Other" },
            ]}
            required
            error={errors.eventType}
            touched={touched.eventType}
          />

          {/* Conditional fields based on type */}
          {formData.eventType === "in-person" && (
            <FormInput
              label="Location"
              {...commonInputProps("location")}
              placeholder="Location (optional)"
            />
          )}

          {formData.eventType === "phone" && (
            <FormInput
              label="Phone Number"
              type="tel"
              {...commonInputProps("phoneNumber")}
              placeholder="Phone call number"
            />
          )}

          {formData.eventType === "video" && (
            <ModernSelect
              label="Video Platform"
              name="videoType"
              value={formData.videoType}
              onChange={handleSelectChange}
              onBlur={() => markAsTouched('videoType')}
              options={[
                { value: "google", label: "Google Meet" },
                { value: "zoom", label: "Zoom" },
                // Add other platforms if needed
              ]}
              error={errors.videoType}
              touched={touched.videoType}
            />
          )}

          {/* Project */}
          <ModernSelect
            label="Project"
            name="projectId"
            value={formData.projectId}
            onChange={handleSelectChange}
            onBlur={() => markAsTouched('projectId')}
            options={[
              ...(projects?.map(p => ({ value: p.id, label: p.project_name })) || [])
            ]}
            placeholder="Select a project"
            error={errors.projectId}
            touched={touched.projectId}
          />

          {/* Description */}
          <FormInput
            label="Description"
            type="textarea"
            {...commonInputProps("description")}
            placeholder="Add instructions, an agenda, etc."
          />
        </div>
      </form>
    </Modal>
  );
};

export default EventModal;

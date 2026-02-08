export interface Project {
  id: string; // uuid
  project_name: string;
  project_type: string;
  lead_source?: string | null;
  timezone?: string | null;
  start_date: string; // date string, will be parsed as needed
  start_time?: string | null; // time string
  end_date?: string | null; // date string
  end_time?: string | null; // time string
  notes?: string | null;
  user_id: string; // uuid
  created_at?: string | null; // timestamp string
  updated_at?: string | null; // timestamp string
  stage: string; // e.g., 'INQUIRY', 'ACTIVE', 'COMPLETED'
  client_name?: string | null;
}

export interface ProjectFormData {
  project_name: string;
  project_type: ProjectType;
  lead_source?: LeadSource;
  timezone?: string;
  start_date: string;
  start_time?: string;
  end_date?: string;
  end_time?: string;
}

export interface ProjectParticipant {
  id: string;
  project_id: string;
  client_id: string;
  role?: string;
  notes?: string;
  user_id: string;
  created_at: string;
  updated_at?: string;
  client?: {
    id: string;
    full_name: string;
    email: string;
    phone_number?: string;
    organization?: string;
    job_title?: string;
    user_account_id?: string;
  };
}

export interface ProjectParticipantFormData {
  project_id: string;
  client_id?: string;
  role?: string;
  notes?: string;
  client?: {
    full_name: string;
    email: string;
    phone_number?: string;
    website?: string;
    organization?: string;
    job_title?: string;
    mailing_address?: string;
    private_comments?: string;
  };
}

export type ProjectType =
  | 'Wedding'
  | 'Corporate'
  | 'Design'
  | 'Event'
  | 'Family'
  | 'Music Video'
  | 'Other'
  | 'Party'
  | 'Real Estate';

export type LeadSource =
  | 'Client Referral'
  | 'Facebook'
  | 'Google'
  | 'Instagram'
  | 'Other'
  | 'Personal Website'
  | 'The Knot'
  | 'Tiktok';

export const PROJECT_TYPES: ProjectType[] = [
  'Wedding',
  'Corporate',
  'Design',
  'Event',
  'Family',
  'Music Video',
  'Other',
  'Party',
  'Real Estate'
];

export const LEAD_SOURCES: LeadSource[] = [
  'Client Referral',
  'Facebook',
  'Google',
  'Instagram',
  'Other',
  'Personal Website',
  'The Knot',
  'Tiktok'
];

// All time zones
export const TIMEZONES = [
  'UTC-12:00 (Baker Island)',
  'UTC-11:00 (American Samoa)',
  'UTC-10:00 (Hawaii HST)',
  'UTC-09:30 (Marquesas Islands)',
  'UTC-09:00 (Alaska AKST)',
  'UTC-08:00 (Pacific Time PT, PST/PDT)',
  'UTC-07:00 (Mountain Time MT, MST/MDT)',
  'UTC-06:00 (Central Time CT, CST/CDT)',
  'UTC-05:00 (Eastern Time ET, EST/EDT)',
  'UTC-04:00 (Atlantic AST, Puerto Rico)',
  'UTC-03:30 (Newfoundland NST)',
  'UTC-03:00 (Argentina, Brazil)',
  'UTC-02:00 (South Sandwich Islands)',
  'UTC-01:00 (Azores, Cape Verde)',
  'UTC±00:00 (London GMT, UTC)',
  'UTC+01:00 (Central European CET, Paris)',
  'UTC+02:00 (Eastern European EET, Cairo)',
  'UTC+03:00 (Moscow MSK, Turkey)',
  'UTC+03:30 (Iran IRST)',
  'UTC+04:00 (Dubai GST, Baku)',
  'UTC+04:30 (Afghanistan AFT)',
  'UTC+05:00 (Pakistan PKT, Yekaterinburg)',
  'UTC+05:30 (India IST, Mumbai)',
  'UTC+05:45 (Nepal NPT)',
  'UTC+06:00 (Bangladesh BST, Omsk)',
  'UTC+06:30 (Myanmar MMT)',
  'UTC+07:00 (Thailand ICT, Jakarta)',
  'UTC+08:00 (China CST, Philippines PHT, Singapore)',
  'UTC+08:45 (Australia Eucla)',
  'UTC+09:00 (Japan JST, Korea KST)',
  'UTC+09:30 (Australia ACT, Adelaide)',
  'UTC+10:00 (Australia AEST, Sydney)',
  'UTC+10:30 (Australia ACDT, Lord Howe)',
  'UTC+11:00 (Solomon Islands, Vanuatu)',
  'UTC+12:00 (New Zealand NZST, Fiji)',
  'UTC+12:45 (New Zealand Chatham Islands)',
  'UTC+13:00 (Tonga TOT, Samoa)',
  'UTC+14:00 (Kiribati Line Islands)'
];

// Project stages
export type ProjectStage =
  | 'INQUIRY'
  | 'FOLLOW UP'
  | 'MEETING'
  | 'PROPOSAL SENT'
  | 'PROPOSAL SIGNED'
  | 'RETAINER PAID'
  | 'PLANNING'
  | 'COMPLETED'
  | 'ARC';

export const PROJECT_STAGES: ProjectStage[] = [
  'INQUIRY',
  'FOLLOW UP',
  'MEETING',
  'PROPOSAL SENT',
  'PROPOSAL SIGNED',
  'RETAINER PAID',
  'PLANNING',
  'COMPLETED',
  'ARC'
];

export interface ProjectActivity {
  id: string;
  project_id: string;
  user_id: string;
  activity_type: 'project_created' | 'project_updated' | 'note_added' | 'file_uploaded' | 'contract_created' | 'contract_signed' | 'participant_added' | 'participant_removed' | 'comment_added' | 'participant_invited';
  description: string;
  details?: any; // Can contain structured data about the activity
  metadata?: {
    entity_id?: string;    // ID of the related entity (file, contract, etc.)
    entity_name?: string;  // Name of the related entity 
    entity_type?: string;  // Type of the related entity
  };
  is_private: boolean;
  created_at: string;
  updated_at?: string;
} 
import { useEffect, useState, useCallback } from 'react';
import { Download, ChevronDown, ChevronUp } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import Spinner from "./common/Spinner";

type SubmissionData = Record<string, string | number | boolean | object | null>;

type Submission = {
  id: string;
  form_id: string;
  submission_data: SubmissionData;
  created_at: string;
  user_id?: string;
};

interface SurveySubmissionsListProps {
  formId: string;
}

const SurveySubmissionsList = ({ formId }: SurveySubmissionsListProps) => {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSubmissions, setExpandedSubmissions] = useState<Record<string, boolean>>({});
  const [formName, setFormName] = useState('');

  const fetchFormName = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('forms')
        .select('name')
        .eq('id', formId)
        .single();

      if (error) {
        console.error('Error fetching form name:', error);
        return;
      }

      if (data) {
        setFormName(data.name);
      }
    } catch (error) {
      console.error('Error in fetchFormName:', error);
    }
  }, [formId]);

  const fetchSubmissions = useCallback(async () => {
    try {
      setLoading(true);
      console.log('Fetching submissions for form ID:', formId);

      const { data, error } = await supabase
        .from('form_submissions')
        .select('*')
        .eq('form_id', formId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching submissions:', error);
        setLoading(false);
        return;
      }

      if (data) {
        console.log(`Found ${data.length} submissions`);
        setSubmissions(data);
      } else {
        setSubmissions([]);
      }

      setLoading(false);
    } catch (error) {
      console.error('Error in fetchSubmissions:', error);
      setLoading(false);
    }
  }, [formId]);

  useEffect(() => {
    if (formId) {
      fetchSubmissions();
      fetchFormName();
    }
  }, [formId, fetchSubmissions, fetchFormName]);

  const toggleSubmissionExpanded = (submissionId: string) => {
    setExpandedSubmissions(prev => ({
      ...prev,
      [submissionId]: !prev[submissionId]
    }));
  };

  const exportToCsv = () => {
    if (submissions.length === 0) return;

    // Get all unique keys from all submissions
    const allKeys = new Set<string>();
    submissions.forEach(sub => {
      Object.keys(sub.submission_data || {}).forEach(key => {
        if (key !== 'submittedAt') {
          allKeys.add(key);
        }
      });
    });

    // Convert Set to Array and sort alphabetically
    const headers = Array.from(allKeys).sort();

    // Create CSV header row
    let csv = ['Submission ID', 'Date', ...headers].join(',') + '\n';

    // Add data rows
    submissions.forEach(submission => {
      const row = [
        submission.id,
        submission.created_at ? new Date(submission.created_at).toLocaleString() : 'Unknown date',
      ];

      // Add data for each header
      headers.forEach(header => {
        let cellValue = submission.submission_data && submission.submission_data[header];

        // Handle arrays and objects by converting to JSON string
        if (cellValue !== null && cellValue !== undefined) {
          if (typeof cellValue === 'object') {
            cellValue = JSON.stringify(cellValue).replace(/"/g, '""');
          }
          // Escape commas and quotes for CSV format
          cellValue = String(cellValue).replace(/"/g, '""');
          if (cellValue.includes(',') || cellValue.includes('"') || cellValue.includes('\n')) {
            cellValue = `"${cellValue}"`;
          }
        } else {
          cellValue = '';
        }

        row.push(cellValue);
      });

      csv += row.join(',') + '\n';
    });

    // Trigger download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${formName || 'form'}_submissions.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="p-4 flex justify-center">
        <Spinner />
      </div>
    );
  }

  if (submissions.length === 0) {
    return (
      <div className="p-8 text-center">
        <p className="text-gray-500">No submissions yet for this form.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden">
      <div className="flex justify-between items-center p-4">
        <h2 className="text-lg font-semibold">Submissions ({submissions.length})</h2>
        <button
          onClick={exportToCsv}
          className="flex items-center space-x-1 py-2 px-3 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded"
        >
          <Download size={16} />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Details
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {submissions.map(submission => {
              const isExpanded = expandedSubmissions[submission.id] || false;
              const dateFormatted = submission.created_at
                ? format(new Date(submission.created_at), 'MMM d, yyyy h:mm a')
                : 'Unknown date';

              return (
                <tr key={submission.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {dateFormatted}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    <button
                      className="flex items-center space-x-1 text-gray-700 hover:text-gray-900"
                      onClick={() => toggleSubmissionExpanded(submission.id)}
                    >
                      <span>{isExpanded ? 'Hide' : 'View'} Submission</span>
                      {isExpanded ? <ChevronUp /> : <ChevronDown />}
                    </button>

                    {isExpanded && (
                      <div className="mt-2 p-3 bg-gray-50 rounded text-left">
                        <dl className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
                          {Object.entries(submission.submission_data || {}).map(([key, value]) => {
                            if (key === 'submittedAt') return null;

                            return (
                              <div key={key} className="sm:col-span-1">
                                <dt className="text-sm font-medium text-gray-500">{key}</dt>
                                <dd className="mt-1 text-sm text-gray-900">
                                  {typeof value === 'object'
                                    ? JSON.stringify(value)
                                    : String(value)}
                                </dd>
                              </div>
                            );
                          })}
                        </dl>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SurveySubmissionsList; 
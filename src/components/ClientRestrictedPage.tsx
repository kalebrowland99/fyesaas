import React from 'react';
import { Link } from 'react-router-dom';

const ClientRestrictedPage: React.FC = () => {
    // In the future, we could try to get the client's specific project ID
    // and provide a direct link. For now, a generic message.
    // const [projectId, setProjectId] = useState<string | null>(null);
    // useEffect(() => {
    //   // Logic to find the client's project ID if possible
    //   // e.g., from session, or a quick API call if they only have one project
    // }, []);

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 p-4">
            <div className="bg-white shadow-lg rounded-lg p-8 max-w-md text-center">
                <h1 className="text-3xl font-bold text-gray-800 mb-4">Access Restricted</h1>
                <p className="text-gray-600 mb-2">
                    As a client, your view is focused on specific project details.
                </p>
                <div className="text-left text-gray-600 mb-6 p-4 bg-gray-50 rounded-md">
                    <p className="font-semibold mb-1">You can typically access:</p>
                    <ul className="list-disc list-inside pl-4 text-sm">
                        <li>Your specific project detail page (e.g., <code className="bg-gray-200 px-1 rounded">/projects/your-project-id</code>).</li>
                        <li>The invitation acceptance page (usually accessed via an email link).</li>
                    </ul>
                    <p className="mt-2 text-sm">
                        If you are trying to access your project, please use the direct link provided to you or ensure the URL is correct.
                    </p>
                </div>
                <p className="text-gray-600 mb-6">
                    You do not have permission to view the page you were trying to reach.
                </p>

            </div>
        </div>
    );
};

export default ClientRestrictedPage; 
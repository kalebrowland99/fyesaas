import React, { useState, useEffect, Suspense, lazy } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Client } from '../../types/client';
import { getClientById, updateClient } from '../../lib/clientService';
import ClientFormModal from '../ClientFormModal';
import Spinner from '../common/Spinner';
import { supabase } from '../../lib/supabase';
import { useUser } from '../../hooks/useUser';
import Button from '../common/Button';
import { Project } from '../../types/project';
import FeatureComingSoonModal from '../common/FeatureComingSoonModal';

// Dynamically import the modal
const ClientNoteDeleteModal = lazy(() => import('./ClientNoteDeleteModal'));

interface ClientNote {
  id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at?: string;
  notable_type: string;
  notable_id: string;
  created_by?: string;
}

enum ClientTab {
  Communication = 'Communication',
  Payments = 'Payments',
  Notes = 'Notes',
  Details = 'Details'
}

const ClientDetailView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useUser();

  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ClientTab>(ClientTab.Communication);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [privateComment, setPrivateComment] = useState<string>('');
  const [originalPrivateComment, setOriginalPrivateComment] = useState<string>('');
  const [savingComment, setSavingComment] = useState(false);
  const [commentSaved, setCommentSaved] = useState(false);

  const [clientNotes, setClientNotes] = useState<ClientNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [notesError, setNotesError] = useState<string | null>(null);

  const [isDeleteConfirmModalOpen, setIsDeleteConfirmModalOpen] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState<ClientNote | null>(null);

  // State for the communication coming soon banner
  const [showCommunicationComingSoon, setShowCommunicationComingSoon] = useState(false);

  // State for client projects
  const [clientProjects, setClientProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [projectsError, setProjectsError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(true);

  const fetchClientData = async () => {
    if (!id) {
      setError('No client ID provided');
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const { data, error: clientError } = await getClientById(id);
      if (clientError) throw new Error(clientError.message);
      if (!data) throw new Error('Client not found');

      setClient(data);
      setPrivateComment(data.private_comments || '');
      setOriginalPrivateComment(data.private_comments || '');
    } catch (err: any) {
      setError(err.message || 'Failed to load client');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClientData();
  }, [id]);

  const fetchClientProjects = async () => {
    if (!client || !client.id) return;

    setLoadingProjects(true);
    setProjectsError(null);
    setClientProjects([]);

    try {
      const { data: participantEntries, error: participantError } = await supabase
        .from('project_participants')
        .select('project_id')
        .eq('client_id', client.id);

      if (participantError) {
        console.error('Error fetching project participant entries:', participantError);
        throw participantError;
      }

      if (!participantEntries || participantEntries.length === 0) {
        setLoadingProjects(false);
        return;
      }

      const projectIds = participantEntries.map(entry => entry.project_id);

      const { data: projectsData, error: projectsError } = await supabase
        .from('projects')
        .select('*')
        .in('id', projectIds)
        .order('created_at', { ascending: false });

      if (projectsError) {
        console.error('Error fetching projects:', projectsError);
        throw projectsError;
      }

      setClientProjects(projectsData || []);

    } catch (err: any) {
      console.error('Error fetching client projects linked via participants:', err);
      setProjectsError(err.message || 'Failed to load projects.');
    } finally {
      setLoadingProjects(false);
    }
  };

  useEffect(() => {
    if (client && client.id) {
      fetchClientProjects();
    }
  }, [client]);

  const fetchClientNotes = async () => {
    if (!id) return;
    setLoadingNotes(true);
    setNotesError(null);
    try {
      const { data, error: notesApiError } = await supabase
        .from('notes')
        .select('*')
        .eq('notable_id', id)
        .eq('notable_type', 'client')
        .order('created_at', { ascending: false });

      if (notesApiError) {
        throw notesApiError;
      }
      setClientNotes(data || []);
    } catch (err: any) {
      console.error('Error fetching client notes:', err);
      setNotesError(err.message || 'Failed to load notes');
    } finally {
      setLoadingNotes(false);
    }
  };

  useEffect(() => {
    if (activeTab === ClientTab.Notes && id) {
      fetchClientNotes();
    }
  }, [activeTab, id]);

  useEffect(() => {
    const handleNoteUpdateListener = () => {
      if (activeTab === ClientTab.Notes && id) {
        fetchClientNotes();
      }
    };
    window.addEventListener('noteUpdate', handleNoteUpdateListener);
    return () => {
      window.removeEventListener('noteUpdate', handleNoteUpdateListener);
    };
  }, [activeTab, id]);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part.charAt(0))
      .join('')
      .toUpperCase();
  };

  const handleTabChange = (tab: ClientTab) => {
    setActiveTab(tab);
  };

  const handleSendMessageClick = () => {
    setShowCommunicationComingSoon(true);
    setTimeout(() => {
      setShowCommunicationComingSoon(false);
    }, 3000); // Banner will disappear after 3 seconds

    // Add redirection logic from handleCreateStripeInvoice
    let stripeUrl = 'https://dashboard.stripe.com/invoices/create';
    const stripeCustomerId = (client as any)?.stripe_customer_id;

    if (stripeCustomerId) {
      stripeUrl += `?customer=${encodeURIComponent(stripeCustomerId)}`;
    }
    window.open(stripeUrl, '_blank', 'noopener,noreferrer');
  };

  const handleEditClick = () => {
    setIsEditModalOpen(true);
  };

  const handleEditSuccess = (updatedClient: Client) => {
    setClient(updatedClient);
    setIsEditModalOpen(false);
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  const handlePrivateCommentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrivateComment(e.target.value);
    setCommentSaved(false);
  };

  const savePrivateComment = async () => {
    if (!client || !id || privateComment === originalPrivateComment) return;

    try {
      setSavingComment(true);

      const { data, error } = await updateClient(id, {
        private_comments: privateComment
      });

      if (error) {
        throw new Error(error.message);
      }

      if (data) {
        setClient(prev => prev ? { ...prev, private_comments: privateComment } : null);
        setOriginalPrivateComment(privateComment);
        setCommentSaved(true);

        setTimeout(() => {
          setCommentSaved(false);
        }, 3000);
      }
    } catch (err: any) {
      console.error('Failed to save private comment:', err);
    } finally {
      setSavingComment(false);
    }
  };

  const requestDeleteNote = (note: ClientNote) => {
    setNoteToDelete(note);
    setIsDeleteConfirmModalOpen(true);
  };

  const executeDeleteNote = async () => {
    if (!user || !noteToDelete || !client) return;

    try {
      const { error: deleteError } = await supabase
        .from('notes')
        .delete()
        .eq('id', noteToDelete.id)
        .eq('created_by', user.id);

      if (deleteError) {
        throw deleteError;
      }
      fetchClientNotes();
    } catch (err: any) {
      console.error('Failed to delete note:', err);
      setNotesError(err.message || 'Failed to delete note.');
    } finally {
      setIsDeleteConfirmModalOpen(false);
      setNoteToDelete(null);
    }
  };

  const closeDeleteConfirmModal = () => {
    setIsDeleteConfirmModalOpen(false);
    setNoteToDelete(null);
  };

  const handleCreateStripeInvoice = () => {
    let stripeUrl = 'https://dashboard.stripe.com/invoices/create';
    // Assuming client object might have stripe_customer_id if linked to Stripe
    // You might need to adjust the actual field name based on your Client type / data structure
    const stripeCustomerId = (client as any)?.stripe_customer_id;

    if (stripeCustomerId) {
      stripeUrl += `?customer=${encodeURIComponent(stripeCustomerId)}`;
    }
    window.open(stripeUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    navigate('/dashboard'); // Navigate to dashboard on close
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Spinner size="h-12 w-12" />
      </div>
    );
  }

  if (error || !client) {
    return (
      <div className="container mx-auto px-6 py-8">
        <div className="bg-red-50 p-4 rounded-md text-red-700">
          {error || 'Unable to load client information'}
        </div>
        <button
          onClick={() => navigate('/clients')}
          className="mt-4 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
        >
          Back to Clients
        </button>
      </div>
    );
  }

  return (
    <FeatureComingSoonModal
      isOpen={isModalOpen}
      onClose={handleCloseModal}
    />
  );
};

export default ClientDetailView; 
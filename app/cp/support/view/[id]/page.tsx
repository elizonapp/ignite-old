"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Footer from "@/app/components/Footer";
import CPNavbar from "@/app/cp/components/CPNavbar";
import DashboardFormat from "@/app/cp/components/main/DashboardFormat";
import { LoadingState, ErrorState } from "@/app/cp/components/LoadingStates";
import { useApi } from "@/lib/hooks";
import { apiClient, Ticket, User, ApiResponse } from "@/lib/api-client";

interface TicketComment {
  id: string;
  ticketId: string;
  userId: string;
  content: string;
  isAdmin: boolean;
  createdAt: string;
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    role: string;
  };
}

interface TicketWithComments extends Ticket {
  comments: TicketComment[];
}

export default function SupportViewPage() {
  const params = useParams();
  const id = params?.id as string;
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedAssignee, setSelectedAssignee] = useState("");

  // Get current user profile to check permissions
  const { data: profileData } = useApi<{ user: User }>(
    () => apiClient.getProfile()
  );

  const currentUser = profileData?.user;
  const isAdminOrSupport = currentUser?.role === 'ADMIN' || currentUser?.role === 'SUPPORT';

  const { 
    data: ticketData, 
    loading, 
    error, 
    refetch
  } = useApi<{ ticket: TicketWithComments }>(
    () => apiClient.getTicket(id),
    [id]
  );

  // Only fetch support staff if user has admin/support role
  const { data: supportStaffData } = useApi<{ users: User[] }>(
    () => {
      if (isAdminOrSupport) {
        return apiClient.getSupportStaff();
      }
      // Return empty result for non-admin users without making API call
      return Promise.resolve({ 
        data: { users: [] }, 
        status: 200 
      } as ApiResponse<{ users: User[] }>);
    },
    [isAdminOrSupport]
  );

  const ticket = ticketData?.ticket;
  const supportStaff = supportStaffData?.users || [];

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-DE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'OPEN': return 'Offen';
      case 'IN_PROGRESS': return 'In Bearbeitung';
      case 'RESOLVED': return 'Gelöst';
      case 'CLOSED': return 'Geschlossen';
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN': return 'text-red-400';
      case 'IN_PROGRESS': return 'text-yellow-400';
      case 'RESOLVED': return 'text-green-400';
      case 'CLOSED': return 'text-gray-400';
      default: return 'text-gray-400';
    }
  };

  const getPriorityDisplay = (priority: string) => {
    switch (priority) {
      case 'LOW': return 'Niedrig';
      case 'MEDIUM': return 'Mittel';
      case 'HIGH': return 'Hoch';
      case 'URGENT': return 'Dringend';
      default: return priority;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'LOW': return 'text-green-400';
      case 'MEDIUM': return 'text-yellow-400';
      case 'HIGH': return 'text-orange-400';
      case 'URGENT': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !id) return;

    setIsSubmitting(true);
    try {
      await apiClient.addTicketComment(id, newComment);
      setNewComment("");
      refetch();
    } catch (error) {
      console.error('Error adding comment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAssignTicket = async () => {
    if (!selectedAssignee || !id) return;

    try {
      await apiClient.assignTicket(id, selectedAssignee);
      refetch();
    } catch (error) {
      console.error('Error assigning ticket:', error);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!id) return;

    try {
      await apiClient.updateTicket(id, { status: newStatus });
      refetch();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-900 min-h-screen">
        <CPNavbar />
        <div className="pt-32 px-4 lg:px-8 w-full pb-16 min-h-screen">
          <LoadingState message="Ticket-Details werden geladen..." />
        </div>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="bg-gray-900 min-h-screen">
        <CPNavbar />
        <div className="pt-32 px-4 lg:px-8 w-full pb-16 min-h-screen">
          <ErrorState 
            error={error || "Ticket nicht gefunden"} 
            onRetry={refetch}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-900 min-h-screen">
      <CPNavbar />
      <div className="pt-32 px-2 sm:px-4 lg:px-8 w-full pb-16 min-h-screen">
        <div className="flex flex-col lg:flex-row gap-6 mx-auto max-w-7xl w-full">
          {/* Main ticket area */}
          <div className="w-full lg:w-3/4 lg:pr-4">
            <div className="mb-8">
              <h1 className="text-4xl font-bold text-gray-100 mb-4 flex items-center gap-4">
                <span className="inline-block w-2 h-12 bg-gradient-to-b from-indigo-400 to-purple-500 rounded-full"></span>
                Ticket #{id.substring(0, 8)}
              </h1>
              <p className="text-gray-300 text-lg">{ticket.title}</p>
            </div>

            <DashboardFormat>
              {/* Ticket Details */}
              <div className="w-full p-8 bg-gray-800 backdrop-blur-lg rounded-2xl shadow-2xl border border-gray-900/40 mb-6">
                <div className="flex flex-wrap gap-4 mb-6">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400">Status:</span>
                    <span className={`font-semibold ${getStatusColor(ticket.status)}`}>
                      {getStatusDisplay(ticket.status)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400">Priorität:</span>
                    <span className={`font-semibold ${getPriorityColor(ticket.priority)}`}>
                      {getPriorityDisplay(ticket.priority)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400">Erstellt:</span>
                    <span className="text-gray-300">{formatDate(ticket.createdAt)}</span>
                  </div>
                  {ticket.assignee && (
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400">Zugewiesen an:</span>
                      <span className="text-indigo-400">
                        {ticket.assignee.firstName} {ticket.assignee.lastName} ({ticket.assignee.email})
                      </span>
                    </div>
                  )}
                </div>

                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-200 mb-3">Beschreibung</h3>
                  <div className="bg-gray-900 rounded-lg p-4 border border-gray-700">
                    <div className="text-gray-300 whitespace-pre-line">{ticket.description}</div>
                  </div>
                </div>

                {/* Comments */}
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-200 mb-3">Kommentare</h3>
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {ticket.comments?.map((comment) => (
                      <div key={comment.id} className="bg-gray-900 rounded-lg p-4 border border-gray-700">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className={`font-semibold ${comment.isAdmin ? 'text-indigo-400' : 'text-gray-300'}`}>
                              {comment.user.firstName} {comment.user.lastName}
                              {comment.isAdmin && (
                                <span className="ml-1 text-xs bg-indigo-600 px-2 py-1 rounded">Support</span>
                              )}
                            </span>
                          </div>
                          <span className="text-xs text-gray-500">{formatDate(comment.createdAt)}</span>
                        </div>
                        <div className="text-gray-300 whitespace-pre-line">{comment.content}</div>
                      </div>
                    )) || []}
                  </div>
                </div>

                {/* Add Comment */}
                {ticket.status !== 'CLOSED' && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-200 mb-3">Kommentar hinzufügen</h3>
                    <div className="space-y-3">
                      <textarea
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="Ihr Kommentar..."
                        className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 resize-vertical min-h-[100px]"
                      />
                      <button
                        onClick={handleAddComment}
                        disabled={!newComment.trim() || isSubmitting}
                        className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {isSubmitting ? 'Senden...' : 'Kommentar senden'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </DashboardFormat>
          </div>

          {/* Sidebar */}
          <div className="w-full lg:w-1/4">
            <div className="bg-gray-800 rounded-2xl p-6 shadow-2xl border border-gray-900/40">
              <h3 className="text-lg font-semibold text-gray-200 mb-4">Aktionen</h3>

              {/* Status Management */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {isAdminOrSupport ? 'Status ändern' : 'Ticket schließen'}
                </label>
                <div className="space-y-2">
                  {isAdminOrSupport ? (
                    // Admin/Support can change to any status
                    (['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map((status) => (
                      <button
                        key={status}
                        onClick={() => handleStatusChange(status)}
                        disabled={ticket.status === status}
                        className={`w-full px-3 py-2 text-sm rounded-lg transition-colors ${
                          ticket.status === status
                            ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        }`}
                      >
                        {getStatusDisplay(status)}
                      </button>
                    )))
                  ) : (
                    // Regular users can only close tickets
                    (ticket.status !== 'CLOSED' ? (<button
                      onClick={() => handleStatusChange('CLOSED')}
                      className="w-full px-3 py-2 text-sm rounded-lg transition-colors bg-red-600 text-white hover:bg-red-700"
                    >Ticket schließen
                                            </button>) : (<div className="text-sm text-gray-400 p-3 bg-gray-700 rounded-lg">Ticket ist bereits geschlossen
                                            </div>))
                  )}
                </div>
              </div>

              {/* Assignment (Admin/Support only) */}
              {isAdminOrSupport && supportStaff.length > 0 && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-300 mb-2">Zuweisen an</label>
                  <div className="space-y-2">
                    <select
                      value={selectedAssignee}
                      onChange={(e) => setSelectedAssignee(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="">Auswählen...</option>
                      {supportStaff.map((staff) => (
                        <option key={staff.id} value={staff.id}>
                          {staff.firstName} {staff.lastName} ({staff.role})
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={handleAssignTicket}
                      disabled={!selectedAssignee}
                      className="w-full px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
                    >
                      Zuweisen
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Info */}
              <div className="text-sm text-gray-400 space-y-2">
                <div>
                  <span className="font-medium">Kategorie:</span> {ticket.category || 'Allgemein'}
                </div>
                <div>
                  <span className="font-medium">Erstellt von:</span> {ticket.user?.firstName} {ticket.user?.lastName}
                </div>
                {ticket.updatedAt !== ticket.createdAt && (
                  <div>
                    <span className="font-medium">Aktualisiert:</span> {formatDate(ticket.updatedAt)}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
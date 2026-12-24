import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRole } from '../context/RoleContext';
import {
  createSupportTicket,
  deleteSupportTicket,
  fetchSupportTickets,
  respondToSupportTicket,
  updateSupportTicket,
  updateSupportTicketStatus,
} from '../api/SupportApi';

/*
  ============================================================
  HELP & SUPPORT PAGE
  Owner: Dahami Dias (Index: 245022A)
  Purpose: Role-based support ticket CRUD connected to Spring Boot & Neon DB.
  - Non-Admin roles: Submit tickets, view their own tickets, and edit/delete while OPEN.
  - Administrator: View all tickets, reply, and update status (OPEN / IN_PROGRESS / RESOLVED / CLOSED).
  ============================================================
*/

// --- Role & Form Validation Constants ---
const ADMIN_ROLE = 'Administrator';
const MIN_SUBJECT_LENGTH = 5;
const MAX_SUBJECT_LENGTH = 120;
const MIN_DETAILS_LENGTH = 10;
const MAX_DETAILS_LENGTH = 1000;

// --- Dropdown Options ---
const TOPIC_OPTIONS = [
  'General question',
  'Stock request & approval workflow',
  'Inventory & safety stock discrepancy',
  'Demand forecasting & data import',
  'Account & role permissions',
];

const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Low', style: 'bg-slate-100 text-slate-700 border-slate-200' },
  { value: 'MEDIUM', label: 'Medium', style: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'HIGH', label: 'High', style: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'URGENT', label: 'Urgent', style: 'bg-red-50 text-red-700 border-red-200' },
];

const STATUS_OPTIONS = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
const STATUS_FILTER_OPTIONS = ['ALL', ...STATUS_OPTIONS];

// --- Tailwind Badge Styles per Status ---
const STATUS_BADGE_STYLES = {
  OPEN: 'bg-blue-50 text-blue-700 border-blue-200',
  IN_PROGRESS: 'bg-amber-50 text-amber-700 border-amber-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
};

// --- Initial Blank Form State ---
const EMPTY_FORM = {
  topic: TOPIC_OPTIONS[0],
  priority: 'MEDIUM',
  subject: '',
  details: '',
};

// ============================================================
// HELPER FUNCTIONS
// ============================================================

// Returns Tailwind CSS classes for a ticket's priority badge
function getPriorityStyle(priority) {
  const match = PRIORITY_OPTIONS.find((item) => item.value === priority);
  return match ? match.style : PRIORITY_OPTIONS[1].style;
}

// Converts enum strings like "IN_PROGRESS" into "IN PROGRESS" for display
function formatStatusLabel(status) {
  return String(status || 'OPEN').replaceAll('_', ' ');
}

// Client-side validation run before sending Create or Edit requests to the backend
function validateTicketForm(form) {
  const errors = {};
  const trimmedSubject = form.subject.trim();
  const trimmedDetails = form.details.trim();

  if (trimmedSubject.length < MIN_SUBJECT_LENGTH) {
    errors.subject = `Subject must be at least ${MIN_SUBJECT_LENGTH} characters.`;
  } else if (trimmedSubject.length > MAX_SUBJECT_LENGTH) {
    errors.subject = `Subject cannot exceed ${MAX_SUBJECT_LENGTH} characters.`;
  }

  if (trimmedDetails.length < MIN_DETAILS_LENGTH) {
    errors.details = `Please provide at least ${MIN_DETAILS_LENGTH} characters of detail.`;
  } else if (trimmedDetails.length > MAX_DETAILS_LENGTH) {
    errors.details = `Details cannot exceed ${MAX_DETAILS_LENGTH} characters.`;
  }

  return errors;
}

// ============================================================
// REUSABLE TICKET FORM COMPONENT (Used for both Create & Edit)
// ============================================================
function SupportTicketForm({
  formData,
  onChange,
  onSubmit,
  onCancel,
  errors,
  isSubmitting,
  submitLabel,
  idPrefix, // Keeps HTML input IDs unique when both Create & Edit forms exist on screen
}) {
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {/* Topic & Priority Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor={`${idPrefix}-topic`}
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Topic
          </label>
          <select
            id={`${idPrefix}-topic`}
            value={formData.topic}
            onChange={(e) => onChange('topic', e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            {TOPIC_OPTIONS.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-priority`}
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Priority
          </label>
          <select
            id={`${idPrefix}-priority`}
            value={formData.priority}
            onChange={(e) => onChange('priority', e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            {PRIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Subject Input */}
      <div>
        <label
          htmlFor={`${idPrefix}-subject`}
          className="block text-xs font-semibold text-slate-700 mb-1.5"
        >
          Subject
        </label>
        <input
          id={`${idPrefix}-subject`}
          type="text"
          maxLength={MAX_SUBJECT_LENGTH}
          value={formData.subject}
          onChange={(e) => onChange('subject', e.target.value)}
          placeholder="Briefly describe the issue"
          className={`w-full px-3.5 py-2.5 bg-white border rounded-lg text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.subject ? 'border-red-300' : 'border-gray-200'
          }`}
        />
        {errors.subject && (
          <p className="text-[11px] text-red-600 mt-1">{errors.subject}</p>
        )}
      </div>

      {/* Details Textarea & Character Counter */}
      <div>
        <label
          htmlFor={`${idPrefix}-details`}
          className="block text-xs font-semibold text-slate-700 mb-1.5"
        >
          Details
        </label>
        <textarea
          id={`${idPrefix}-details`}
          rows={4}
          maxLength={MAX_DETAILS_LENGTH}
          value={formData.details}
          onChange={(e) => onChange('details', e.target.value)}
          placeholder="What were you trying to do? What happened?"
          className={`w-full px-3.5 py-2.5 bg-white border rounded-lg text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none ${
            errors.details ? 'border-red-300' : 'border-gray-200'
          }`}
        />
        <div className="flex items-center justify-between mt-1">
          {errors.details ? (
            <p className="text-[11px] text-red-600">{errors.details}</p>
          ) : (
            <span />
          )}
          <span className="text-[11px] text-slate-400">
            {formData.details.length}/{MAX_DETAILS_LENGTH}
          </span>
        </div>
      </div>

      {/* Form Action Buttons */}
      <div className="flex items-center justify-end gap-3 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer disabled:opacity-60"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-[#2563eb] hover:bg-blue-700 text-white py-2.5 px-5 rounded-lg text-xs font-semibold transition-colors shadow-sm cursor-pointer disabled:opacity-60"
        >
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}

// ============================================================
// MAIN PAGE COMPONENT
// ============================================================
export default function HelpSupportPage() {
  // Get the current user's role from Keycloak / RoleContext
  const { currentRole } = useRole();
  const isAdmin = currentRole === ADMIN_ROLE;
  const formSectionRef = useRef(null); // Used by the "+ New ticket" button to scroll down

  // --- Ticket List & Page Status State ---
  const [tickets, setTickets] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isLoadingTickets, setIsLoadingTickets] = useState(true);
  const [ticketError, setTicketError] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');

  // --- Create Ticket Form State (non-Admin roles) ---
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- Edit Ticket Modal State (non-Admin roles, OPEN tickets only) ---
  const [editingTicket, setEditingTicket] = useState(null);
  const [editFormData, setEditFormData] = useState(EMPTY_FORM);
  const [editErrors, setEditErrors] = useState({});
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // --- Review & Respond Modal State (Administrator only) ---
  const [reviewingTicket, setReviewingTicket] = useState(null);
  const [adminResponseText, setAdminResponseText] = useState('');
  const [adminNextStatus, setAdminNextStatus] = useState('IN_PROGRESS');
  const [isSavingResponse, setIsSavingResponse] = useState(false);

  // ============================================================
  // DATA FETCHING (GET /api/support-tickets)
  // ============================================================
  const loadTickets = useCallback(async (selectedStatus, role) => {
    setIsLoadingTickets(true);
    setTicketError('');
    try {
      const data = await fetchSupportTickets(selectedStatus, role);
      setTickets(Array.isArray(data) ? data : []);
    } catch (error) {
      setTickets([]);
      setTicketError(error.message || 'Support service is currently unavailable.');
    } finally {
      setIsLoadingTickets(false);
    }
  }, []);

  // Re-fetch tickets whenever the status filter or logged-in role changes
  useEffect(() => {
    if (!currentRole) return;
    loadTickets(statusFilter, currentRole);
  }, [loadTickets, statusFilter, currentRole]);

  // Smoothly scrolls non-Admin users down to the Submit Ticket form
  const handleScrollToForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // ============================================================
  // CREATE TICKET HANDLERS (POST /api/support-tickets)
  // ============================================================
  const handleCreateFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFeedbackMessage('');
    setTicketError('');

    const validationErrors = validateTicketForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createSupportTicket({
        topic: formData.topic,
        priority: formData.priority,
        subject: formData.subject.trim(),
        details: formData.details.trim(),
        createdBy: currentRole,
        createdByRole: currentRole,
      });
      setFormData(EMPTY_FORM);
      setFormErrors({});
      setFeedbackMessage(
        `Ticket ${created.ticketId} submitted to Administrator.`
      );
      await loadTickets(statusFilter, currentRole);
    } catch (error) {
      setTicketError(error.message || 'Could not submit support ticket.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ============================================================
  // EDIT TICKET HANDLERS (PUT /api/support-tickets/{id})
  // ============================================================
  const handleOpenEdit = (ticket) => {
    setEditingTicket(ticket);
    setEditFormData({
      topic: ticket.topic,
      priority: ticket.priority,
      subject: ticket.subject,
      details: ticket.details,
    });
    setEditErrors({});
  };

  const handleEditFieldChange = (field, value) => {
    setEditFormData((prev) => ({ ...prev, [field]: value }));
    if (editErrors[field]) {
      setEditErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingTicket) return;

    const validationErrors = validateTicketForm(editFormData);
    if (Object.keys(validationErrors).length > 0) {
      setEditErrors(validationErrors);
      return;
    }

    setIsSavingEdit(true);
    setTicketError('');
    try {
      await updateSupportTicket(editingTicket.ticketId, {
        topic: editFormData.topic,
        priority: editFormData.priority,
        subject: editFormData.subject.trim(),
        details: editFormData.details.trim(),
      });
      setEditingTicket(null);
      setFeedbackMessage(`Ticket ${editingTicket.ticketId} updated.`);
      await loadTickets(statusFilter, currentRole);
    } catch (error) {
      setTicketError(error.message || 'Could not update ticket.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  // ============================================================
  // ADMIN REVIEW, RESPOND & STATUS HANDLERS
  // ============================================================
  const handleOpenReview = (ticket) => {
    setReviewingTicket(ticket);
    setAdminResponseText(ticket.adminResponse || '');
    setAdminNextStatus(ticket.status || 'IN_PROGRESS');
  };

  // Saves the Administrator's reply text and updated ticket status
  const handleRespondSubmit = async (e) => {
    e.preventDefault();
    if (!reviewingTicket) return;

    setIsSavingResponse(true);
    setTicketError('');
    setFeedbackMessage('');
    try {
      await respondToSupportTicket(reviewingTicket.ticketId, {
        adminResponse: adminResponseText.trim(),
        status: adminNextStatus,
      });
      setFeedbackMessage(
        `Ticket ${reviewingTicket.ticketId} updated to ${formatStatusLabel(adminNextStatus)}.`
      );
      setReviewingTicket(null);
      await loadTickets(statusFilter, currentRole);
    } catch (error) {
      setTicketError(error.message || 'Could not save admin response.');
    } finally {
      setIsSavingResponse(false);
    }
  };

  // Quick Close / Reopen toggle button for Administrator
  const handleStatusChange = async (ticket, nextStatus) => {
    setTicketError('');
    setFeedbackMessage('');
    try {
      await updateSupportTicketStatus(ticket.ticketId, nextStatus);
      setFeedbackMessage(
        `Ticket ${ticket.ticketId} marked as ${formatStatusLabel(nextStatus)}.`
      );
      await loadTickets(statusFilter, currentRole);
    } catch (error) {
      setTicketError(error.message || 'Could not update ticket status.');
    }
  };

  // ============================================================
  // DELETE TICKET HANDLER (DELETE /api/support-tickets/{id})
  // ============================================================
  const handleDeleteTicket = async (ticket) => {
    const confirmed = window.confirm(
      `Delete support ticket ${ticket.ticketId}? This action cannot be undone.`
    );
    if (!confirmed) return;

    setTicketError('');
    setFeedbackMessage('');
    try {
      await deleteSupportTicket(ticket.ticketId);
      setFeedbackMessage(`Ticket ${ticket.ticketId} deleted.`);
      await loadTickets(statusFilter, currentRole);
    } catch (error) {
      setTicketError(error.message || 'Could not delete ticket.');
    }
  };

  // ============================================================
  // PAGE RENDER
  // ============================================================
  return (
    <div className="w-full space-y-6">
      {/* 1. PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0f172a] mt-0.5">
            Help &amp; Support
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isAdmin
              ? 'Review, respond to, and resolve support tickets submitted across IntelliStock.'
              : 'Submit and track your support tickets.'}
          </p>
        </div>

        {/* "+ New ticket" button shown only to non-Admin roles */}
        {!isAdmin && (
          <button
            type="button"
            onClick={handleScrollToForm}
            className="self-start sm:self-auto bg-[#2563eb] hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-semibold transition-colors shadow-sm cursor-pointer"
          >
            + New ticket
          </button>
        )}
      </div>

      {/* 2. SUCCESS FEEDBACK BANNER */}
      {feedbackMessage && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700 flex items-center justify-between"
        >
          <span>{feedbackMessage}</span>
          <button
            type="button"
            onClick={() => setFeedbackMessage('')}
            className="text-emerald-700 hover:underline font-semibold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 3. ERROR ALERT BANNER */}
      {ticketError && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800 flex items-center justify-between"
        >
          <span>{ticketError}</span>
          <button
            type="button"
            onClick={() => loadTickets(statusFilter, currentRole)}
            className="text-amber-900 hover:underline font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4. SUPPORT TICKETS TABLE (With Status Filter Dropdown) */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isAdmin ? 'All support tickets' : 'My support tickets'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isAdmin
                ? 'Manage, respond to, resolve, and close tickets from all user roles'
                : 'Track your submitted requests and view Administrator replies'}
            </p>
          </div>

          {/* Status Filter Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter support tickets by status"
            className="px-3.5 py-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer self-start sm:self-auto"
          >
            {STATUS_FILTER_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option === 'ALL' ? 'All Statuses' : formatStatusLabel(option)}
              </option>
            ))}
          </select>
        </div>

        {/* Table Content: Loading / Empty / Data Rows */}
        <div className="overflow-x-auto">
          {isLoadingTickets ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Loading support tickets...
            </p>
          ) : tickets.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-gray-200 rounded-lg">
              No support tickets found for this filter.
            </p>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-y border-gray-100">
                  <th className="py-3 px-4">Ticket ID</th>
                  <th className="py-3 px-4">Subject</th>
                  {isAdmin && <th className="py-3 px-4">Submitted By</th>}
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-xs divide-y divide-gray-100">
                {tickets.map((ticket) => {
                  const isOpen = ticket.status === 'OPEN';
                  const isClosed = ticket.status === 'CLOSED';
                  return (
                    <tr key={ticket.ticketId} className="hover:bg-slate-50/70">
                      {/* Ticket ID Column */}
                      <td className="py-3.5 px-4 font-semibold text-slate-700 whitespace-nowrap align-top">
                        {ticket.ticketId}
                      </td>

                      {/* Subject, Topic & Admin Reply Column */}
                      <td className="py-3.5 px-4 align-top">
                        <p className="font-semibold text-slate-800">{ticket.subject}</p>
                        <p className="text-[11px] text-slate-400">{ticket.topic}</p>
                        {ticket.adminResponse && (
                          <div className="mt-2 rounded-md border border-blue-100 bg-blue-50/60 px-3 py-2 text-xs text-slate-700">
                            <span className="font-semibold text-blue-700">Admin : </span>
                            {ticket.adminResponse}
                          </div>
                        )}
                      </td>

                      {/* Submitted By Column (Admin view only) */}
                      {isAdmin && (
                        <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap align-top">
                          {ticket.createdByRole}
                        </td>
                      )}

                      {/* Priority Badge Column */}
                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${getPriorityStyle(
                            ticket.priority
                          )}`}
                        >
                          {ticket.priority}
                        </span>
                      </td>

                      {/* Status Badge Column */}
                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                            STATUS_BADGE_STYLES[ticket.status] || STATUS_BADGE_STYLES.OPEN
                          }`}
                        >
                          {formatStatusLabel(ticket.status)}
                        </span>
                      </td>

                      {/* Role-Based Actions Column */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2 align-top">
                        {isAdmin ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenReview(ticket)}
                              className="text-blue-600 hover:underline font-semibold cursor-pointer"
                            >
                              Review / Respond
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(ticket, isClosed ? 'OPEN' : 'CLOSED')
                              }
                              className="text-slate-600 hover:underline font-semibold cursor-pointer"
                            >
                              {isClosed ? 'Reopen' : 'Close'}
                            </button>
                          </>
                        ) : (
                          <>
                            {/* Non-Admins can only Edit/Delete while ticket status is OPEN */}
                            {isOpen && (
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(ticket)}
                                className="text-blue-600 hover:underline font-semibold cursor-pointer"
                              >
                                Edit
                              </button>
                            )}
                            {isOpen && (
                              <button
                                type="button"
                                onClick={() => handleDeleteTicket(ticket)}
                                className="text-red-600 hover:underline font-semibold cursor-pointer"
                              >
                                Delete
                              </button>
                            )}
                            {!isOpen && (
                              <span className="text-[11px] text-slate-400">Locked</span>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 5. CREATE TICKET FORM SECTION (Non-Admin Roles Only) */}
      {!isAdmin && (
        <div
          ref={formSectionRef}
          className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm"
        >
          <h2 className="text-base font-bold text-slate-900">
            Submit a support ticket
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-5">
            All tickets are sent directly to the Administrator for review and resolution
          </p>

          <SupportTicketForm
            formData={formData}
            onChange={handleCreateFieldChange}
            onSubmit={handleCreateSubmit}
            errors={formErrors}
            isSubmitting={isSubmitting}
            submitLabel="Submit ticket"
            idPrefix="create"
          />
        </div>
      )}

      {/* 6. EDIT TICKET MODAL (Non-Admin Roles, OPEN Tickets Only) */}
      {editingTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-ticket-modal-title"
        >
          <div className="bg-white w-full max-w-lg rounded-2xl border border-gray-200 shadow-xl p-6 sm:p-7">
            <h2
              id="edit-ticket-modal-title"
              className="text-lg font-extrabold text-slate-900"
            >
              Edit ticket {editingTicket.ticketId}
            </h2>
            <p className="text-xs text-slate-400 mt-1 mb-5">
              Changes are allowed while the ticket is open.
            </p>

            <SupportTicketForm
              formData={editFormData}
              onChange={handleEditFieldChange}
              onSubmit={handleEditSubmit}
              onCancel={() => setEditingTicket(null)}
              errors={editErrors}
              isSubmitting={isSavingEdit}
              submitLabel="Save changes"
              idPrefix="edit"
            />
          </div>
        </div>
      )}

      {/* 7. ADMIN REVIEW & RESPOND MODAL (Administrator Only) */}
      {reviewingTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-ticket-modal-title"
        >
          <div className="bg-white w-full max-w-lg rounded-2xl border border-gray-200 shadow-xl p-6 sm:p-7">
            <h2
              id="review-ticket-modal-title"
              className="text-lg font-extrabold text-slate-900"
            >
              Review ticket {reviewingTicket.ticketId}
            </h2>
            <p className="text-xs text-slate-400 mt-1 mb-4">
              Submitted by <span className="font-semibold text-slate-600">{reviewingTicket.createdByRole}</span>
            </p>

            {/* Read-only preview of the user's ticket */}
            <div className="mb-4 rounded-lg border border-gray-100 bg-slate-50 p-3.5 text-xs space-y-1">
              <p className="font-bold text-slate-800">{reviewingTicket.subject}</p>
              <p className="text-slate-600 leading-relaxed">{reviewingTicket.details}</p>
            </div>

            {/* Admin status dropdown & reply form */}
            <form onSubmit={handleRespondSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-status"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Status
                </label>
                <select
                  id="admin-status"
                  value={adminNextStatus}
                  onChange={(e) => setAdminNextStatus(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {formatStatusLabel(status)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="admin-response"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Administrator response
                </label>
                <textarea
                  id="admin-response"
                  rows={4}
                  value={adminResponseText}
                  onChange={(e) => setAdminResponseText(e.target.value)}
                  placeholder="Write your response or resolution notes..."
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setReviewingTicket(null)}
                  disabled={isSavingResponse}
                  className="px-4 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingResponse}
                  className="bg-[#2563eb] hover:bg-blue-700 text-white py-2.5 px-5 rounded-lg text-xs font-semibold transition-colors shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {isSavingResponse ? 'Saving...' : 'Save response'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { moderationAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  BLOCKED_USERS_CHANGED_EVENT,
  blockUser,
  isUserBlocked,
  unblockUser,
} from '../utils/moderation';

interface ReportContentButtonProps {
  contentType: 'chat' | 'forum_post' | 'forum_reply' | 'doodle' | 'doodle_comment' | 'profile';
  contentId?: string | number;
  reportedUsername?: string;
  snippet?: string;
  allowBlock?: boolean;
}

export function ReportContentButton({
  contentType,
  contentId,
  reportedUsername,
  snippet,
  allowBlock = true,
}: ReportContentButtonProps) {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('abuse');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [blocked, setBlocked] = useState(() =>
    reportedUsername ? isUserBlocked(reportedUsername) : false
  );

  useEffect(() => {
    if (!reportedUsername) {
      setBlocked(false);
      return;
    }
    const refresh = () => setBlocked(isUserBlocked(reportedUsername));
    refresh();
    window.addEventListener(BLOCKED_USERS_CHANGED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(BLOCKED_USERS_CHANGED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [reportedUsername]);

  if (!isAuthenticated) {
    return null;
  }

  const submit = async () => {
    setSubmitting(true);
    try {
      await moderationAPI.reportContent({
        content_type: contentType,
        content_id: contentId != null ? String(contentId) : '',
        reported_username: reportedUsername || '',
        reason,
        details,
        snippet: snippet || '',
      });
      toast.success('Thanks. Your report has been sent to the moderators.');
      setOpen(false);
      setDetails('');
    } catch (error: unknown) {
      const message =
        typeof error === 'object' && error && 'response' in error
          ? (error as { response?: { data?: { error?: string } } }).response?.data?.error
          : undefined;
      toast.error(message || 'Could not send the report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="report-content-button"
        onClick={() => setOpen(true)}
        style={{
          background: 'transparent',
          border: 'none',
          color: '#94a3b8',
          cursor: 'pointer',
          fontSize: '0.75rem',
          padding: 0,
          marginLeft: 8,
        }}
      >
        Report
      </button>
      {allowBlock && reportedUsername ? (
        <button
          type="button"
          className="block-user-button"
          onClick={() => {
            if (blocked) {
              unblockUser(reportedUsername);
              setBlocked(false);
              toast.success(`${reportedUsername} has been unblocked on this device.`);
            } else {
              blockUser(reportedUsername);
              setBlocked(true);
              toast.success(`${reportedUsername} has been blocked on this device.`);
            }
          }}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#94a3b8',
            cursor: 'pointer',
            fontSize: '0.75rem',
            padding: 0,
            marginLeft: 8,
          }}
        >
          {blocked ? 'Unblock' : 'Block'}
        </button>
      ) : null}
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            zIndex: 4000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            style={{
              background: '#1b1835',
              border: '1px solid #71bbe9',
              borderRadius: 12,
              padding: 20,
              width: 'min(420px, 100%)',
              color: '#e2e8f0',
            }}
          >
            <h3 style={{ marginTop: 0, color: '#facc15' }}>Report content</h3>
            <label htmlFor="report-reason">Reason</label>
            <select
              id="report-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              style={{ display: 'block', width: '100%', margin: '8px 0 12px' }}
            >
              <option value="abuse">Abuse or harassment</option>
              <option value="hate">Hate speech</option>
              <option value="sexual">Sexual content</option>
              <option value="spam">Spam</option>
              <option value="other">Other</option>
            </select>
            <label htmlFor="report-details">Details (optional)</label>
            <textarea
              id="report-details"
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              rows={4}
              style={{ display: 'block', width: '100%', margin: '8px 0 12px' }}
            />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button type="button" onClick={() => void submit()} disabled={submitting}>
                {submitting ? 'Sending…' : 'Submit report'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

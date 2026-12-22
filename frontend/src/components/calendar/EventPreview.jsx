import { useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { toDateKey } from '../../utils/dates';
import InviteModal from './InviteModal';

const CAT_LABELS = {
  arrangement: 'Arrangement',
  reminder: 'Reminder',
  task: 'Task',
};

function formatRange(ev) {
  const start = new Date(ev.start);
  const end = ev.end ? new Date(ev.end) : null;
  const dateOpts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };
  const timeOpts = { hour: '2-digit', minute: '2-digit', hour12: false };

  const startDay = start.toLocaleDateString('en-GB', dateOpts);
  const sameDay = !end || toDateKey(end) === toDateKey(start);

  if (ev.isAllDay) {
    return sameDay
      ? `${startDay} · all day`
      : `${startDay} — ${end.toLocaleDateString('en-GB', dateOpts)} · all day`;
  }

  const startTime = start.toLocaleTimeString('en-GB', timeOpts);
  if (!end) {
    return `${startDay}, ${startTime}`;
  }

  const endTime = end.toLocaleTimeString('en-GB', timeOpts);
  return sameDay
    ? `${startDay}, ${startTime} — ${endTime}`
    : `${startDay}, ${startTime} — ${end.toLocaleDateString('en-GB', dateOpts)}, ${endTime}`;
}

export default function EventPreview({ event, calendar, onClose, onEdit, onChanged, currentUserId }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showInvite, setShowInvite] = useState(false);

  const [showParticipants, setShowParticipants] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);

  const isCalOwner = calendar?.owner === currentUserId || calendar?.role === 'owner';
  const isEventCreator = event.creator === currentUserId || event.creator?._id === currentUserId;
  const canEditEvent = isCalOwner || isEventCreator;

  async function toggleDone() {
    setLoading(true);
    setError('');

    try {
      await axiosClient.patch(`/events/${event._id}`, { isDone: !event.isDone });
      onChanged(); // event reload
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update task');
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this event?')) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      await axiosClient.delete(`/events/${event._id}`);
      onChanged();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete event');
      setLoading(false);
    }
  }

  const loadParticipants = async () => {
    if (participants.length > 0) {
      setShowParticipants(!showParticipants);
      return;
    }
    setLoadingParticipants(true);
    try {
      const res = await axiosClient.get(`/events/${event._id}/participants`);
      setParticipants(res.data || []);
      setShowParticipants(true);
    } catch (err) {
      setError('Failed to load participants');
    } finally {
      setLoadingParticipants(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '460px', borderTop: `6px solid ${event.color || calendar?.color || 'var(--ink)'}` }}
      >
        <div className="modal-header">
          <h3 className={event.isDone ? 'cal-badge-done' : ''}>{event.title}</h3>
          <button type="button" className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        {error && <p className="form-error form-message">! {error}</p>}

        <dl className="profile-list">
          <div className="profile-row">
            <dt>When</dt>
            <dd>{formatRange(event)}</dd>
          </div>
          <div className="profile-row">
            <dt>Category</dt>
            <dd>{CAT_LABELS[event.category]}</dd>
          </div>
          {event.category === 'task' && (
            <div className="profile-row">
              <dt>Status</dt>
              <dd>{event.isDone ? 'done' : 'to do'}</dd>
            </div>
          )}
          <div className="profile-row">
            <dt>Calendar</dt>
            <dd>{calendar?.name || '—'}</dd>
          </div>
          {event.description && (
            <div className="profile-row">
              <dt>Description</dt>
              <dd>{event.description}</dd>
            </div>
          )}
        </dl>

        {event.category === 'arrangement' && (
          <div style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid var(--line)' }}>
            <button 
              type="button" 
              className="btn-secondary" 
              onClick={loadParticipants}
              style={{ width: '100%', marginBottom: '10px' }}
            >
              {loadingParticipants ? 'Loading...' : (showParticipants ? '[ hide participants ]' : '[ show participants ]')}
            </button>

             {showParticipants && (
              <div style={{ backgroundColor: 'rgba(20,20,20,0.03)', padding: '10px', border: '1px solid var(--line)' }}>
                {participants.length === 0 ? (
                  <p className="form-hint">No participants yet.</p>
                ) : (
                  participants.map((p) => {
                    const isCreator = event.creator === p.user?._id || event.creator === p.user?.id;
                    const roleLabel = isCreator ? 'creator' : 'participant';

                    return (
                      <div key={p._id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '5px 0', borderBottom: '1px solid rgba(20,20,20,0.1)' }}>
                        {p.user?.avatarUrl ? (
                          <img src={p.user.avatarUrl} alt="avatar" style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: 'var(--ink)', color: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px' }}>
                            {p.user?.name?.[0]?.toUpperCase() || '?'}
                          </div>
                        )}
                        
                        <span className="plan-name" style={{ margin: 0, fontSize: '13px' }}>
                          {p.user?.name || p.user?.email}
                        </span>

                        <span className="tag" style={{ marginLeft: 'auto', borderColor: 'var(--muted)', color: 'var(--muted)' }}>
                          {roleLabel}
                        </span>

                        <span className="tag" style={{ borderColor: p.status === 'accepted' ? 'var(--success)' : 'var(--muted)', color: p.status === 'accepted' ? 'var(--success)' : 'var(--muted)' }}>
                          {p.status}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        <div className="form-actions" style={{ marginTop: '20px' }}>
          {event.category === 'task' && canEditEvent && (
              <button type="button" className="btn-primary" onClick={toggleDone} disabled={loading}>
                {event.isDone ? 'Mark as not done' : 'Mark as done'}
              </button>
          )}
          
          {event.category === 'arrangement' && canEditEvent && (
            <button 
              type="button" 
              className="btn-secondary" 
              onClick={() => setShowInvite(true)} 
              disabled={loading}
            >
              Invite
            </button>
          )}

          {canEditEvent && (
            <>
              <button type="button" className="btn-secondary" onClick={onEdit} disabled={loading}>
                Edit
              </button>
              <button
                type="button"
                className="btn-secondary btn-danger"
                onClick={handleDelete}
                disabled={loading}
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>
      {showInvite && (
        <InviteModal 
          type="event" 
          targetId={event._id} 
          onClose={() => setShowInvite(false)} 
        />
      )}
    </div>
  );
}
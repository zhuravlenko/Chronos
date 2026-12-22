import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import axiosClient from '../../api/axiosClient';
import { fetchCalendars } from '../../features/calendarSlice';
import InviteModal from './InviteModal';


export default function MembersList({ calendarId, isOwner, canInvite, currentUserId }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showInvite, setShowInvite] = useState(false);

  const fetchMembers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await axiosClient.get(`/calendars/${calendarId}/members`);
      setMembers(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load members');
    } finally {
      setLoading(false);
    }
  }, [calendarId]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  async function handleRemove(memberUserId) {
    const self = memberUserId === currentUserId;
    const text = self ? 'Leave this calendar?' : 'Remove this user from calendar?';
    if (!window.confirm(text)) {
      return;
    }

    try {
      await axiosClient.delete(`/calendars/${calendarId}/members/${memberUserId}`);
      if (self) {
        dispatch(fetchCalendars());
        navigate('/profile');
      } else {
        fetchMembers();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove member');
    }
  }

  return (
    <div className="members-block">
      <h3 className="card-title">Members</h3>
      {error && <p className="form-error">! {error}</p>}

      {loading ? (
        <p className="form-hint">
          Loading
          <span className="cursor" />
        </p>
      ) : (
        members
          .filter((member) => member.user)
          .map((member) => {
            const self = member.user._id === currentUserId;
            const canDel = member.role !== 'owner' && (isOwner || self);

            return (
              <div key={member._id} className="plan-item member-row">
                <div>
                  <p className="plan-name">
                    {self ? (
                      <>{member.user.name || member.user.email} (you)</>
                    ) : (
                      <Link
                        to={`/users/${member.user._id}`}
                        style={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                      >
                        {member.user.name || member.user.email}
                      </Link>
                    )}
                  </p>
                  <p className="plan-time">
                    {member.role}
                    {member.status !== 'accepted' && ` · ${member.status}`}
                  </p>
                </div>

                {canDel && (
                  <button
                    type="button"
                    className="member-remove-btn"
                    onClick={() => handleRemove(member.user._id)}
                  >
                    {self ? 'leave' : 'remove'}
                  </button>
                )}
              </div>
            );
          })
      )}

      {canInvite && (
        <button
          type="button"
          className="btn-secondary members-invite-btn"
          onClick={() => setShowInvite(true)}
        >
          [ + invite ]
        </button>
      )}
      {showInvite && (
        <InviteModal
          type="calendar"
          targetId={calendarId}
          onClose={() => {
            setShowInvite(false);
            fetchMembers();
          }}
        />
      )}
    </div>
  );
}

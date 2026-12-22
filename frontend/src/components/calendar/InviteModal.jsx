import { useState } from 'react';
import axiosClient from '../../api/axiosClient';

export default function InviteModal({ type, targetId, onClose }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('viewer');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const url = type === 'calendar' 
        ? `/calendars/${targetId}/invite` 
        : `/events/${targetId}/invite`;
        
      const payload = type === 'calendar' ? { email, role } : { email };
      
      const res = await axiosClient.post(url, payload);
      setMessage(res.data.message || 'Invitation sent successfully!');
      setEmail('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send invitation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Invite to {type}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        {message ? (
          <div style={{ textAlign: 'center' }}>
            <p className="form-success form-message">{message}</p>
            <button className="btn-primary" onClick={onClose} style={{ marginTop: '16px' }}>
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label>User Email</label>
              <input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required 
                placeholder="user@example.com" 
              />
            </div>
            
            {type === 'calendar' && (
              <div className="form-field">
                <label>Role</label>
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="viewer">Viewer</option>
                  <option value="editor">Editor</option>
                </select>
              </div>
            )}

            {error && <p className="form-error form-message">! {error}</p>}

            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Sending...' : 'Send Invite'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';

export default function InviteRespondPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  const isCalendar = location.pathname.includes('calendar-invite');
  const type = isCalendar ? 'calendar' : 'event';

  const detailsEndpoint = isCalendar ? `/calendars/invites/${token}` : `/events/invites/${token}`;
  const respondEndpoint = isCalendar ? `/calendars/invites/${token}/respond` : `/events/invites/${token}/respond`;

  const [status, setStatus] = useState('loading'); 
  const [message, setMessage] = useState('Verifying invitation...');
  const [inviteDetails, setInviteDetails] = useState(null);
  
  const [userCalendars, setUserCalendars] = useState([]);
  const [selectedCalId, setSelectedCalId] = useState('');
   
  useEffect(() => {
    async function fetchInviteDetails() {
      try {
        const res = await axiosClient.get(detailsEndpoint);
        setInviteDetails(res.data);
        setStatus('pending');
        setMessage('');
        if (!isCalendar) {
          const calRes = await axiosClient.get('/users/me/calendars');
          const writableCalendars = calRes.data.filter(cal => cal.role === 'owner' || cal.role === 'editor');
          setUserCalendars(writableCalendars);
          const mainCal = writableCalendars.find(c => c.isMain);
          if (mainCal) {
            setSelectedCalId(mainCal._id);
          } else if (writableCalendars.length > 0) {
            setSelectedCalId(writableCalendars[0]._id);
          }
        }
      } catch (err) {
        setStatus('error');
        setMessage(err.response?.data?.message || 'Invitation is invalid or has expired.');
      }
    }
    fetchInviteDetails();
  }, [detailsEndpoint, isCalendar]);

  const handleRespond = async (action) => {
    try {
      setStatus('loading');
      setMessage('Sending response...');
      
      const payload = { action };
      if (!isCalendar && action === 'accept') {
          payload.targetCalendarId = selectedCalId;
      }

      const res = await axiosClient.post(respondEndpoint, payload);
      setMessage(res.data.message || `Successfully ${action}ed the invitation.`);
      setStatus('success');
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to process invitation.');
      setStatus('error');
    }
  };

  return (
    <div className="app">
      <Header />
      <main className="home-page">
        <div className="auth-card status-card">
          <h2 className="card-title">Invitation</h2>
          
          {inviteDetails ? (
            <div style={{ textAlign: 'left', marginBottom: '16px' }}>
              <p className="card-text">&gt; to {type} <strong>"{inviteDetails.targetName}"</strong></p>
              <p className="card-text">&gt; from: {inviteDetails.inviterName}</p>
              {!isCalendar && (
                <div>
                    <p className="card-text">&gt; event type: {inviteDetails.targetCategory}</p>
                    <p className="card-text">&gt; start: {new Date(inviteDetails.start).toString()}</p>
                </div>
              )}
              {isCalendar && (<p className="card-text">&gt; role: {inviteDetails.role}</p>)}
            </div>
          ) : (
            <p className="card-text">Loading details<span className="cursor" /></p>
          )}
          
          {message && !inviteDetails && <p className="card-text form-error">{message}</p>}
          {status === 'success' && <p className="card-text form-success">{message}</p>}
          
          {status === 'pending' && inviteDetails && (
            <div className="form-actions" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                {!isCalendar && (
                 <div className="form-field" style={{ textAlign: 'left', marginBottom: '16px' }}>
                   <label>Save to calendar:</label>
                   <select 
                     value={selectedCalId} 
                     onChange={(e) => setSelectedCalId(e.target.value)}
                     required
                   >
                     {userCalendars.map(cal => (
                       <option key={cal._id} value={cal._id}>
                         {cal.name} {cal.isMain ? '(Main)' : ''}
                       </option>
                     ))}
                   </select>
                 </div>
              )}

              <div style={{ display: 'flex', gap: '10px' }}>
                  <button className="btn-primary" onClick={() => handleRespond('accept')}>
                    Accept
                  </button>
                  <button className="btn-primary btn-danger" onClick={() => handleRespond('decline')}>
                    Decline
                  </button>
              </div>
            </div>
          )}

          {(status === 'success' || status === 'error') && (
            <button className="btn-secondary" onClick={() => navigate('/profile')} style={{ marginTop: '20px' }}>
              Go to App
            </button>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import axiosClient from '../api/axiosClient';
import { fetchMe, logoutUser } from '../features/authSlice';
import { fetchCalendars } from '../features/calendarSlice.js';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import Sidebar from '../components/layout/Sidebar.jsx';
import ColorPicker from '../components/calendar/ColorPicker.jsx';
import { formatEventDateTime, toDateKey } from '../utils/dates';
import { DEFAULT_CALENDAR_COLOR, hexToRgba } from '../constants/calendarColors';
import useCurrentTheme from '../hooks/useCurrentTheme.js';
import telegramIcon from '../assets/icons/telegram.png';
import discordIcon from '../assets/icons/discord.png';
import linkedinIcon from '../assets/icons/linkedin.png';

export default function ProfilePage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();


  const { type } = useParams();

  const { user } = useSelector((state) => state.auth);
  //this makes logos change color
  useCurrentTheme();
  
  const [events, setEvents] = useState([]);

  const [regions, setRegions] = useState([]);
  const [holidays, setHolidays] = useState([]);

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', region: '', telegram: '', discord: '', linkedin: ''});
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const [searchParams] = useSearchParams();

  const isEventsView = location.pathname.startsWith('/profile/events');
  const isOverview = !isEventsView;

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newCalName, setNewCalName] = useState('');
  const [newCalDesc, setNewCalDesc] = useState('');
  const [newCalColor, setNewCalColor] = useState('#141414');

  const [eventTimeFilter, setEventTimeFilter] = useState('all');
  const [eventCalFilter, setEventCalFilter] = useState('all');
  const [eventDateFilter, setEventDateFilter] = useState(toDateKey(new Date()));
  const [calSearchInput, setCalSearchInput] = useState('');
  const [calFilterMode, setCalFilterMode] = useState('all');
  
  const [eventTypeFilter, setEventTypeFilter] = useState('all');
  const [eventSearch, setEventSearch] = useState('');

  const calendars = useSelector((state) => state.calendars?.items || []);

  useEffect(() => {
    if (searchParams.get('edit') === 'true') {
      setIsEditing(true);
    }
  }, [searchParams]);

  useEffect(() => {
    setEventTypeFilter(type || 'all');
  }, [type]);

  useEffect(() => {
    axiosClient
      .get('/auth/regions')
      .then((res) => {
        setRegions(res.data.regions || []);
      })
      .catch((err) => {
        console.error('Failed to load regions:', err);
      });
  }, []);

  useEffect(() => {
    axiosClient
      .get('/users/regions')
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setRegions(res.data);
        }
      })
      .catch(() => { });
  }, [dispatch]);

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        region: user.region || '',
        telegram: user.telegram || '',
        discord: user.discord || '',
        linkedin: user.linkedin || '', 
      });

      if (user.region) {
        fetchHolidays(user.region);
      } else {
        setHolidays([]);
      }

      dispatch(fetchCalendars());
      loadEvents();
    }
  }, [dispatch, user]);

  async function loadEvents() {
    try {
      const res = await axiosClient.get('/users/me/events');
      setEvents(res.data);
    } catch (err) {
      console.error('Failed to load events:', err);
    }
  }

  async function fetchHolidays(regionCode) {
    if (!regionCode) {
      setHolidays([]);
      return;
    }
    const year = new Date().getFullYear();

    try {
      const [thisYear, nextYear] = await Promise.all([
        axiosClient.get('/users/me/holidays', { params: { year, region: regionCode } }),
        axiosClient.get('/users/me/holidays', { params: { year: year + 1, region: regionCode } }),
      ]);
      setHolidays([...thisYear.data.holidays, ...nextYear.data.holidays]);
    } catch (err) {
      console.error('Failed to load holidays:', err);
      setHolidays([]);
    }
  }

  async function handleUpdateProfile(e) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg({ type: '', text: '' });

    try {
      await axiosClient.patch('/users/me', formData);
      await dispatch(fetchMe());
      setIsEditing(false);
      setStatusMsg({ type: 'success', text: 'Profile updated' });
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || 'Update failed';
      setStatusMsg({ type: 'error', text: msg });
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);

    try {
      const res = await axiosClient.patch('/users/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await dispatch(fetchMe());
      setStatusMsg({ type: 'success', text: 'Avatar updated!' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: 'Failed to upload avatar' });
    }
  }

  async function handleRemoveAvatar() {
    if (!window.confirm('Are you sure you want to remove your avatar?')) return;

    try {
      await axiosClient.delete('/users/me/avatar');
      await dispatch(fetchMe());
      setStatusMsg({ type: 'success', text: 'Avatar removed' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: 'Failed to remove avatar' });
    }
  }

  async function handleDeleteAccount() {
    const confirmed = window.confirm('Are you sure you want to permanently delete your account?');
    if (!confirmed) return;

    try {
      await axiosClient.delete('/users/me');
      await dispatch(logoutUser());
      navigate('/login');
    } catch (err) {
      const msg =
        err.response?.data?.error || err.response?.data?.message || 'Could not delete account';
      setStatusMsg({ type: 'error', text: msg });
    }
  }

  async function handleCreateCalendar(e) {
    e.preventDefault();
    if (!newCalName.trim()) return;

    try {
      await axiosClient.post('/calendars', {
        name: newCalName.trim(),
        description: newCalDesc.trim(),
        color: newCalColor
      });

      await dispatch(fetchCalendars());

      setNewCalName('');
      setNewCalDesc('');
      setNewCalColor('#141414');
      setShowCreateModal(false);
      setStatusMsg({ type: 'success', text: 'Calendar created!' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.response?.data?.message || 'Failed to create calendar' });
    }
  }

  async function handleLogout() {
    await dispatch(logoutUser());
    navigate('/login');
  }

  const regionName =
    regions.find((r) => r.code === user?.region)?.name || user?.region || 'Not set';

  const today = toDateKey(new Date());
  const upcomingHolidays = holidays.filter((h) => h.date >= today).slice(0, 5);

  const filteredEvents = events
    .filter((ev) => {
      if (eventTypeFilter !== 'all' && ev.category !== eventTypeFilter) return false;

      if (eventTimeFilter === 'date' && toDateKey(new Date(ev.start)) !== eventDateFilter) {
        return false;
      }

      if (eventSearch.trim()) {
        const q = eventSearch.trim().toLowerCase();
        if (!(ev.title || '').toLowerCase().includes(q)) return false;
      }

      if (calSearchInput.trim()) {
        const calId = ev.calendar?._id || ev.calendar;
        const calName = calendars.find((c) => c._id === calId)?.name || '';
        if (!calName.toLowerCase().includes(calSearchInput.trim().toLowerCase())) {
          return false;
        }
      }


      return true;
    })
    .sort((a, b) => {
      const now = new Date();
      const aStart = new Date(a.start);
      const bStart = new Date(b.start);

      const aIsPast = aStart < now;
      const bIsPast = bStart < now;

      if (aIsPast && !bIsPast) return 1;
      if (!aIsPast && bIsPast) return -1;

      return aStart - bStart;
    });

  return (
    <div className="app">
      <Header />
      <main className="auth-page">
        <Sidebar onCreateClick={() => setShowCreateModal(true)} />

        {!user ? (
          <div className="page-loading" style={{ gridColumn: 'span 2', textAlign: 'center', padding: '50px' }}>
            Loading user data<span className="cursor" />
          </div>
        ) : (
          <>
            {/* CENTER COLUMN */}
            <section className="feed-box">

              {/* 1. OVERVIEW */}
              {isOverview && (
                <div className="feed-section">
                  <div className="feed-header-row">
                    <h2 className="card-title">&gt; Hello, {user?.name || 'user'}</h2>
                    <button type="button" className="btn-secondary" onClick={() => {
                      setIsEditing(!isEditing);
                      setStatusMsg({ type: '', text: '' });
                    }}>
                      {isEditing ? '[ cancel ]' : '[ edit ]'}
                    </button>
                  </div>

                  {statusMsg.text && (
                    <p className={`form-message ${statusMsg.type === 'error' ? 'form-error' : 'form-success'}`}>
                      {statusMsg.text}
                    </p>
                  )}

                  {!isEditing ? (
                    <dl className="profile-list" style={{ marginBottom: 0 }}>
                      <div className="profile-row"><dt>Name</dt><dd>{user?.name || '—'}</dd></div>
                      <div className="profile-row"><dt>Email</dt><dd>{user?.email || '—'}</dd></div>
                      <div className="profile-row"><dt>Region</dt><dd>{regionName}</dd></div>
                      <div className="profile-row"><dt>Email confirmed</dt><dd>{user?.email_confirmed ? 'yes' : 'no'}</dd></div>
                      <div className="profile-row">
                        <dt>Member since</dt>
                        <dd>{user?.created_at ? new Date(user.created_at).toLocaleDateString('en-GB') : '—'}</dd>
                      </div>
                      <div className="profile-row" style={{ display: 'block', paddingBottom: '10px' }}>
                        <dt style={{ marginBottom: '10px' }}>Social Links</dt>
                        <dd style={{ display: 'flex', gap: '15px', alignItems: 'center', margin: 0 }}>
                            <a 
                              href={user.telegram || '#'} 
                              target={user.telegram ? "_blank" : "_self"} 
                              rel="noreferrer" 
                              style={{ 
                                opacity: user.telegram ? 1 : 0.3, 
                                cursor: user.telegram ? 'pointer' : 'default',
                                display: 'inline-flex',
                              }}
                              onClick={(e) => !user.telegram && e.preventDefault()}
                            >
                              <img 
                                src={telegramIcon} 
                                alt="Telegram" 
                                style={{ 
                                  width: '24px', 
                                  height: '24px',
                                  filter: document.documentElement.dataset.theme === 'dark' ? 'invert(1)' : 'none' 
                                }} 
                              />
                            </a>
                            
                            <a 
                              href={user.discord || '#'} 
                              target={user.discord ? "_blank" : "_self"} 
                              rel="noreferrer" 
                              style={{ 
                                opacity: user.discord ? 1 : 0.3, 
                                cursor: user.discord ? 'pointer' : 'default',
                                display: 'inline-flex',
                              }}
                              onClick={(e) => !user.discord && e.preventDefault()}
                            >
                              <img 
                                src={discordIcon} 
                                alt="Discord" 
                                style={{ 
                                  width: '24px', 
                                  height: '24px',
                                  filter: document.documentElement.dataset.theme === 'dark' ? 'invert(1)' : 'none' 
                                }} 
                              />
                            </a>
                            
                            <a 
                              href={user.linkedin || '#'} 
                              target={user.linkedin ? "_blank" : "_self"} 
                              rel="noreferrer" 
                              style={{ 
                                opacity: user.linkedin ? 1 : 0.3, 
                                cursor: user.linkedin ? 'pointer' : 'default',
                                display: 'inline-flex',
                              }}
                              onClick={(e) => !user.linkedin && e.preventDefault()}
                            >
                              <img 
                                src={linkedinIcon} 
                                alt="LinkedIn" 
                                style={{ 
                                  width: '24px', 
                                  height: '24px',
                                  filter: document.documentElement.dataset.theme === 'dark' ? 'invert(1)' : 'none' 
                                }} 
                              />
                            </a>
                          </dd>
                      </div>                    
                    </dl>
                  ) : (
                    <form onSubmit={handleUpdateProfile}>
                      <div className="form-field">
                        <label>Profile Picture</label>
                        {user.avatarUrl && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px' }}>
                            <img
                              src={user.avatarUrl}
                              alt="avatar"
                              style={{ width: '80px', height: '80px', objectFit: 'cover', border: '2px solid var(--ink)' }}
                            />
                            <button
                              type="button"
                              className="btn-secondary btn-danger"
                              onClick={handleRemoveAvatar}
                            >
                              [ Remove ]
                            </button>
                          </div>
                        )}
                        <input type="file" accept="image/*" onChange={handleAvatarUpload} style={{ padding: '8px', border: '1px dashed var(--ink)' }} />
                      </div>

                      <div className="form-field">
                        <label htmlFor="name">Name (Login)</label>
                        <input id="name" type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                      </div>
                      <div className="form-field">
                        <label htmlFor="email">Email</label>
                        <input id="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
                        <p className="form-hint">Changing email will reset confirmation status.</p>
                      </div>
                    
                    <div className="form-field">
                        <label htmlFor="region">Region</label>
                        <select id="region" value={formData.region} onChange={(e) => setFormData({ ...formData, region: e.target.value })}>
                          <option value="">-- Select region --</option>
                          {regions.map((r) => <option key={r.code} value={r.code}>{r.name} ({r.code})</option>)}
                        </select>
                    
                      <div className="form-field">
                        <label>Telegram Link</label>
                        <input type="url" placeholder="https://t.me/username" value={formData.telegram} onChange={(e) => setFormData({ ...formData, telegram: e.target.value })} />
                      </div>
                      <div className="form-field">
                        <label>Discord Link</label>
                        <input type="url" placeholder="https://discord.gg/..." value={formData.discord} onChange={(e) => setFormData({ ...formData, discord: e.target.value })} />
                      </div>
                      <div className="form-field">
                        <label>LinkedIn Link</label>
                        <input type="url" placeholder="https://linkedin.com/in/..." value={formData.linkedin} onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })} />
                      </div>      
                   </div>       
                      
                      <div className="form-actions">
                        <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : '> Save changes'}</button>
                        <button type="button" className="btn-secondary btn-danger" onClick={handleDeleteAccount}>Delete account</button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              
            {/* 2. Events */}
            {isEventsView && (
                <div>
                  <div className="feed-section" style={{ borderBottom: '2px solid var(--line)', paddingBottom: '16px' }}>
                    <h2 className="card-title" style={{ border: 'none', padding: 0, marginBottom: '16px' }}>
                      &gt; Events
                    </h2>

                    <div className="form-field" style={{ marginBottom: '16px' }}>
                      <input 
                        type="text" 
                        placeholder="Search by name or description..." 
                        value={eventSearch}
                        onChange={(e) => setEventSearch(e.target.value)}
                        style={{ width: '100%' }}
                      />
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', alignItems: 'flex-start' }}>
                      
                      <div className="form-field" style={{ margin: 0, flex: 1, minWidth: '150px' }}>
                        <label>Event Type</label>
                        <select value={eventTypeFilter} onChange={(e) => setEventTypeFilter(e.target.value)}>
                          <option value="all">All Types</option>
                          <option value="reminder">Reminders</option>
                          <option value="task">Tasks</option>
                          <option value="arrangement">Arrangements</option>
                        </select>
                      </div>

                      <div className="form-field" style={{ margin: 0, flex: 1, minWidth: '150px' }}>
                        <label>Timeframe</label>
                        <select value={eventTimeFilter} onChange={(e) => setEventTimeFilter(e.target.value)}>
                          <option value="none">None (Empty)</option>
                          <option value="all">All time</option>
                          <option value="date">Specific date</option>
                        </select>
                      </div>

                      {eventTimeFilter === 'date' && (
                        <div className="form-field" style={{ margin: 0, flex: 1, minWidth: '150px' }}>
                          <label>Date</label>
                          <input type="date" value={eventDateFilter} onChange={(e) => setEventDateFilter(e.target.value)} />
                        </div>
                      )}

                      <div className="form-field" style={{ margin: 0, flex: 1, minWidth: '200px' }}>
                        <label>Calendar</label>
                        <input
                          type="text"
                          placeholder="All calendars"
                          value={calSearchInput}
                          onChange={(e) => setCalSearchInput(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    {eventTimeFilter === 'none' ? (
                      <div className="feed-item">
                        <p className="plan-time">Select a timeframe to see events.</p>
                      </div>
                    ) : filteredEvents.length === 0 ? (
                      <div className="feed-item">
                        <p className="plan-time">No events found matching criteria.</p>
                      </div>
                    ) : (
                      <div className="event-list">
                        {filteredEvents.map((ev) => {
                          const evDate = new Date(ev.start);
                          const isPast = ev.end ? new Date(ev.end) < new Date() : evDate < new Date();
                          const calId = ev.calendar?._id || ev.calendar;
                          const calObj = calendars.find((c) => c._id === calId);
                          const calName = calObj?.name || 'Unknown';
                          const isOwnCal = Boolean(calObj);
                          const color = ev.color || calObj?.color || DEFAULT_CALENDAR_COLOR;

                          return (
                            <div
                              key={ev._id}
                              className="event-card"
                              style={{
                                backgroundColor: hexToRgba(color, 0.18),
                                borderLeft: `4px solid ${color}`,
                              }}
                            >
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                                  {isOwnCal ? (
                                    <Link to={`/profile/calendar/${calId}`} className="tag" style={{ textDecoration: 'none', cursor: 'pointer' }}>
                                      {calName}
                                    </Link>
                                  ) : (
                                    <span className="tag">invited</span>
                                  )}
                                  <span className="tag" style={{ borderColor: 'var(--muted)', color: 'var(--muted)' }}>{ev.category}</span>
                                  <span className="plan-time" style={{ margin: 0 }}>
                                    {formatEventDateTime(ev.start)}
                                  </span>
                                </div>
                                <p className={`plan-time ${ev.isDone ? 'cal-badge-done' : ''}`}>{ev.title}</p>
                                {ev.description && <p className="plan-name">{ev.description}</p>}
                              </div>
                              
                              <div>
                                {isPast ? (
                                  <span className="tag" style={{ borderColor: 'var(--muted)', color: 'var(--muted)' }}>inactive</span>
                                ) : (
                                  <span className="tag" style={{ borderColor: 'var(--success)', color: 'var(--success)' }}>active</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* RIGHT COLUMN */}
            <aside className="side-panel">
              <h3 className="card-title">Holidays ({user?.region || '—'})</h3>
              {!user?.region ? (
                <p className="form-hint">No holidays loaded. Set your region in profile settings.</p>
              ) : upcomingHolidays.length === 0 ? (
                <p className="form-hint">No upcoming holidays.</p>
              ) : (
                upcomingHolidays.map((h) => (
                  <div key={`${h.date}-${h.localName}`} className="plan-item">
                    <p className="plan-time">{h.date}</p>
                    <p className="plan-name">{h.localName}</p>
                  </div>
                ))
              )}
            </aside>
          </>
        )}
      </main>

      {/* Create Calendar Modal */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Create Calendar</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>

            <form onSubmit={(e) => { handleCreateCalendar(e); setShowCreateModal(false); }}>
              <div className="form-field">
                <label>Name</label>
                <input autoFocus type="text" value={newCalName} onChange={(e) => setNewCalName(e.target.value)} required />
              </div>
              <div className="form-field">
                <label>Description (optional)</label>
                <input type="text" value={newCalDesc} onChange={(e) => setNewCalDesc(e.target.value)} />
              </div>
              <div className="form-field">
                <label>Calendar Color</label>
                <ColorPicker value={newCalColor} onChange={setNewCalColor} />
              </div>
              <div className="form-actions" style={{ marginTop: '20px' }}>
                <button type="submit" className="btn-primary">Create</button>
                <button type="button" className="btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
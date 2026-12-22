import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axiosClient from '../api/axiosClient';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import { formatEventDateTime } from '../utils/dates';
import { DEFAULT_CALENDAR_COLOR, hexToRgba } from '../constants/calendarColors';
import { toDateKey } from '../utils/dates';
import telegramIcon from '../assets/icons/telegram.png';
import discordIcon from '../assets/icons/discord.png';
import linkedinIcon from '../assets/icons/linkedin.png';
import useCurrentTheme from '../hooks/useCurrentTheme.js';


export default function UserProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUser = useSelector((state) => state.auth.user);

  //this makes logos change color
  useCurrentTheme();

  const [profileUser, setProfileUser] = useState(null);
  const [sharedEvents, setSharedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [eventSearch, setEventSearch] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState('all');
  const [eventTimeFilter, setEventTimeFilter] = useState('none'); // 'none' | 'all' | 'date'
  const [eventDateFilter, setEventDateFilter] = useState(toDateKey(new Date()));

  useEffect(() => {
    const myId = currentUser?._id || currentUser?.id;
    if (myId && id === myId) {
      navigate('/profile', { replace: true });
      return;
    }

    async function loadProfile() {
      try {
        setLoading(true);
        setError('');
        const res = await axiosClient.get(`/users/${id}`);
        setProfileUser(res.data.user);
        setSharedEvents(res.data.sharedEvents || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load user profile');
      } finally {
        setLoading(false);
      }
    }

    if (id) loadProfile();
  }, [id, currentUser, navigate]);

  const joinedDate = profileUser?.createdAt || profileUser?.created_at;

  const filteredEvents = sharedEvents
    .filter((ev) => {
      if (eventTypeFilter !== 'all' && ev.category !== eventTypeFilter) {
        return false;
      }

      if (eventSearch.trim()) {
        const q = eventSearch.trim().toLowerCase();
        const title = (ev.title || '').toLowerCase();
        if (!title.includes(q)) return false;
      }

      if (eventTimeFilter === 'none') {
        return false;
      }
      if (eventTimeFilter === 'date') {
        const evDate = toDateKey(new Date(ev.start));
        if (evDate !== eventDateFilter) return false;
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
      <main className="home-page" style={{ display: 'block', padding: '32px 0' }}>
        <div style={{ maxWidth: '820px', margin: '0 auto' }}>
          <div style={{ marginBottom: '20px' }}>
            <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
              &lt; Back
            </button>
          </div>

          {loading ? (
            <p className="form-hint">
              Loading profile<span className="cursor" />
            </p>
          ) : error ? (
            <p className="form-error">! {error}</p>
          ) : (
            <section className="feed-box">
              <div className="feed-section">
                <div className="feed-header-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    {profileUser.avatarUrl ? (
                      <img
                        src={profileUser.avatarUrl}
                        alt={profileUser.name}
                        style={{
                          width: '56px',
                          height: '56px',
                          objectFit: 'cover',
                          border: '2px solid var(--ink)',
                        }}
                      />
                    ) : (
                      <div className="user-avatar" style={{ width: '56px', height: '56px', fontSize: '22px' }}>
                        {(profileUser.name || profileUser.email || '?')[0].toUpperCase()}
                      </div>
                    )}
                    <h2 className="card-title">&gt; {profileUser.name || 'User'}</h2>
                  </div>
                </div>

                <dl className="profile-list" style={{ marginBottom: 0 }}>
                  <div className="profile-row">
                    <dt>Name</dt>
                    <dd>{profileUser.name || '—'}</dd>
                  </div>
                  <div className="profile-row">
                    <dt>Email</dt>
                    <dd>{profileUser.email || '—'}</dd>
                  </div>
                  <div className="profile-row">
                    <dt>Region</dt>
                    <dd>{profileUser.region || 'Not set'}</dd>
                  </div>
                  <div className="profile-row">
                    <dt>Member since</dt>
                    <dd>{joinedDate ? new Date(joinedDate).toLocaleDateString('en-GB') : '—'}</dd>
                  </div>
              <div className="profile-row" style={{ display: 'block', paddingBottom: '10px' }}>
                  <dt style={{ marginBottom: '10px' }}>Social Links</dt>
                  <dd style={{ display: 'flex', gap: '15px', alignItems: 'center', margin: 0 }}>
                    <a
                      href={profileUser.telegram || '#'}
                      target={profileUser.telegram ? "_blank" : "_self"}
                      rel="noreferrer"
                      style={{
                        opacity: profileUser.telegram ? 1 : 0.3,
                        cursor: profileUser.telegram ? 'pointer' : 'default',
                        display: 'inline-flex',
                      }}
                      title={profileUser.telegram ? "Telegram" : "Telegram not set"}
                      onClick={(e) => !profileUser.telegram && e.preventDefault()}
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
                      href={profileUser.discord || '#'}
                      target={profileUser.discord ? "_blank" : "_self"}
                      rel="noreferrer"
                      style={{
                        opacity: profileUser.discord ? 1 : 0.3,
                        cursor: profileUser.discord ? 'pointer' : 'default',
                        display: 'inline-flex',
                      }}
                      title={profileUser.discord ? "Discord" : "Discord not set"}
                      onClick={(e) => !profileUser.discord && e.preventDefault()}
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
                      href={profileUser.linkedin || '#'}
                      target={profileUser.linkedin ? "_blank" : "_self"}
                      rel="noreferrer"
                      style={{
                        opacity: profileUser.linkedin ? 1 : 0.3,
                        cursor: profileUser.linkedin ? 'pointer' : 'default',
                        display: 'inline-flex',
                      }}
                      title={profileUser.linkedin ? "LinkedIn" : "LinkedIn not set"}
                      onClick={(e) => !profileUser.linkedin && e.preventDefault()}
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
              </div>


              <div>
                <div className="feed-section" style={{ borderBottom: '2px solid var(--line)', padding: '16px' }}>
                  <h3 className="card-title" style={{ margin: '0 0 16px', border: 'none', padding: 0 }}>
                    &gt; Shared Events ({filteredEvents.length})
                  </h3>

                 <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-start', padding: '0 16px' }}>
                    <div className="form-field" style={{ margin: 0, flex: 2, minWidth: '200px' }}>
                      <label>Search</label>
                      <input
                        type="text"
                        placeholder="Search by event name..."
                        value={eventSearch}
                        onChange={(e) => setEventSearch(e.target.value)}
                      />
                    </div>

                    <div className="form-field" style={{ margin: 0, flex: 1, minWidth: '140px' }}>
                      <label>Category</label>
                      <select value={eventTypeFilter} onChange={(e) => setEventTypeFilter(e.target.value)}>
                        <option value="all">All Categories</option>
                        <option value="reminder">Reminders</option>
                        <option value="task">Tasks</option>
                        <option value="arrangement">Arrangements</option>
                      </select>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, minWidth: '130px' }}>
                      <div className="form-field" style={{ margin: 0 }}>
                        <label>Timeframe</label>
                        <select value={eventTimeFilter} onChange={(e) => setEventTimeFilter(e.target.value)}>
                          <option value="none">None</option>
                          <option value="all">All time</option>
                          <option value="date">Specific date</option>
                        </select>
                      </div>

                      {eventTimeFilter === 'date' && (
                        <div className="form-field" style={{ margin: 0 }}>
                          <label>Select Date</label>
                          <input
                            type="date"
                            value={eventDateFilter}
                            onChange={(e) => setEventDateFilter(e.target.value)}
                          />
                        </div>
                      )}
                    </div>

                  </div>
                </div>

                {sharedEvents.length === 0 ? (
                  <div className="feed-item">
                    <p className="plan-time">No shared events yet.</p>
                  </div>
                ) : filteredEvents.length === 0 ? (
                  <div className="feed-item">
                    <p className="plan-time">No shared events found matching criteria.</p>
                  </div>
                ) : (
                  <div className="event-list">
                        {filteredEvents.map((ev) => {
                            const isPast = ev.end
                            ? new Date(ev.end) < new Date()
                            : new Date(ev.start) < new Date();
                            const calId = ev.calendar?._id || ev.calendar;
                            const calName = ev.calendar?.name || 'Shared';
                            const color = ev.color || ev.calendar?.color || DEFAULT_CALENDAR_COLOR;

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
                                    {calId ? (
                                    <Link to={`/profile/calendar/${calId}`} className="tag" style={{ textDecoration: 'none' }}>
                                        {calName}
                                    </Link>
                                    ) : (
                                    <span className="tag">{calName}</span>
                                    )}
                                    <span className="tag" style={{ borderColor: 'var(--muted)', color: 'var(--muted)' }}>
                                    {ev.category}
                                    </span>
                                    <span className="plan-time" style={{ margin: 0 }}>
                                    {formatEventDateTime(ev.start)}
                                    </span>
                                </div>
                                <p className={`plan-name ${ev.isDone ? 'cal-badge-done' : ''}`}>{ev.title}</p>
                                {ev.description && <p className="plan-time">{ev.description}</p>}
                                </div>

                                <div>
                                {isPast ? (
                                    <span className="tag" style={{ borderColor: 'var(--muted)', color: 'var(--muted)' }}>
                                    inactive
                                    </span>
                                ) : (
                                    <span className="tag" style={{ borderColor: 'var(--success)', color: 'var(--success)' }}>
                                    active
                                    </span>
                                )}
                                </div>
                            </div>
                            );
                        })}
                    </div>
                )}
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
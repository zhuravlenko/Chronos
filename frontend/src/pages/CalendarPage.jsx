import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import axiosClient from '../api/axiosClient';
import { fetchMe } from '../features/authSlice';
import CalendarGrid from '../components/calendar/Calendar';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import { fetchCalendars } from '../features/calendarSlice';
import ColorPicker from '../components/calendar/ColorPicker';
import { toDateKey } from '../utils/dates';
import EventModal from '../components/calendar/EventModal';
import EventPreview from '../components/calendar/EventPreview';
import MembersList from '../components/calendar/MembersList.jsx';
import useBrowserReminders from '../hooks/useBrowserReminder.js';

export default function CalendarPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const user = useSelector((state) => state.auth.user);
  const calendars = useSelector((state) => state.calendars?.items || []);
  const calStatus = useSelector((state) => state.calendars?.status);
  const currentCalendar = calendars.find((c) => c._id === id);

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editColor, setEditColor] = useState('#141414');

  const [showEventModal, setShowEventModal] = useState(false);

  const [selectedDate, setSelectedDate] = useState(null);
  const [eventToEdit, setEventToEdit] = useState(null);
  const [previewEv, setPreviewEv] = useState(null);

  useEffect(() => {
    if (!user) dispatch(fetchMe());
    if (calendars.length === 0) dispatch(fetchCalendars());
  }, [dispatch, user, calendars.length]);

  useEffect(() => {
    if (!user) dispatch(fetchMe());

    async function loadEvents() {
      try {
        setLoading(true);
        const res = await axiosClient.get(`/calendars/${id}/events`);
        const calEvents = Array.isArray(res.data) ? res.data : res.data?.events || [];
        setEvents(calEvents);
      } catch (err) {
        console.error('Failed to load events', err);
      } finally {
        setLoading(false);
      }
    }
    if (id) loadEvents();

    if (currentCalendar) {
      setEditName(currentCalendar.name || '');
      setEditDesc(currentCalendar.description || '');
      setEditColor(currentCalendar.color || '#141414');
    }
  }, [id, dispatch, user, currentCalendar]);

  const handleUpdateCalendar = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.patch(`/calendars/${id}`, {
        name: editName,
        description: editDesc,
        color: editColor,
      });
      setIsEditing(false);
      dispatch(fetchCalendars());
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update calendar');
    }
  };

  const handleDeleteCalendar = async () => {
    if (!window.confirm('Delete this calendar and all its events?')) return;
    try {
      await axiosClient.delete(`/calendars/${id}`);
      dispatch(fetchCalendars());
      navigate('/profile');
    } catch (err) {
      alert('Failed to delete calendar');
    }
  };

  const reloadEvents = async () => {
    try {
      const res = await axiosClient.get(`/calendars/${id}/events`);
      const calEvents = Array.isArray(res.data) ? res.data : res.data?.events || [];
      setEvents(calEvents);
    } catch (err) {
      console.error(err);
    }
  };

  const gridEvents = events.flatMap((ev) => {
    const startDate = ev.start ? new Date(ev.start) : null;
    const endDate = ev.end ? new Date(ev.end) : null;
    
    if (!startDate) return [];

    const startHours = startDate.getHours();
    const startMinutes = startDate.getMinutes();
    const startTimeStr = `${String(startHours).padStart(2, '0')}:${String(startMinutes).padStart(2, '0')}`;

    if (!endDate || toDateKey(startDate) === toDateKey(endDate)) {
      return [{
        id: ev._id,
        date: toDateKey(startDate),
        time: startTimeStr,
        title: ev.title,
        subtitle: ev.category,
        tag: ev.category,
        color: ev.color || currentCalendar?.color,
        done: ev.category === 'task' && ev.isDone,
        allDay: Boolean(ev.isAllDay),
        raw: ev,
      }];
    }

    const days = [];
    let current = new Date(startDate);
    let limit = 0;
    
    while (current <= endDate && limit < 30) {
      const currentDateKey = toDateKey(current);
      
      days.push({
        id: `${ev._id}-${currentDateKey}`,
        date: currentDateKey,
        time: startTimeStr,
        title: ev.title,
        subtitle: ev.category,
        tag: ev.category,
        color: ev.color || currentCalendar?.color,
        done: ev.category === 'task' && ev.isDone,
        allDay: Boolean(ev.isAllDay),
        raw: {
          ...ev,
          start: new Date(`${currentDateKey}T${startTimeStr}:00`).toISOString(),
          end: ev.end ? new Date(`${currentDateKey}T${endDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}:00`).toISOString() : new Date(`${currentDateKey}T${startTimeStr}:00`).toISOString(),
        },
      });
      
      current.setDate(current.getDate() + 1);
      limit++;
    }
    
    return days;
  });

  useBrowserReminders(gridEvents);
  if (!user) return null;

  if (!currentCalendar) {
    const notFound = calStatus === 'succeeded' || calStatus === 'failed';
    return (
      <div className="app">
        <Header />
        <main
          className="calendar-page"
          style={{ display: 'flex', justifyContent: 'center', paddingTop: '100px' }}
        >
          {notFound ? (
            <div style={{ textAlign: 'center' }}>
              <p className="form-error">! Calendar not found or you have no access to it</p>
              <Link
                to="/profile"
                className="btn-secondary"
                style={{ textDecoration: 'none', display: 'inline-block', marginTop: '16px' }}
              >
                &lt; Back to Overview
              </Link>
            </div>
          ) : (
            <p className="form-hint">Loading calendar data<span className="cursor" /></p>
          )}
        </main>
        <Footer />
      </div>
    );
  }

  const currentUserId = user._id || user.id;
  const isOwner = currentCalendar.owner === currentUserId || currentCalendar.role === 'owner';
  const canManageCal = isOwner || currentCalendar.role === 'editor';

  return (
    <div className="app">
      <Header />
      <main className="calendar-page">
        <section style={{ minWidth: 0 }}>
          <div className="cal-filter-bar cal-header-bar">
            <div className="cal-header-left">
              <Link
                to="/profile"
                className="btn-secondary"
                style={{ textDecoration: 'none', flexShrink: 0, whiteSpace: 'nowrap' }}
              >
                &lt; Back to Overview
              </Link>
            </div>
            <div className="cal-header-actions">
              {!currentCalendar.isMain && isOwner && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsEditing(!isEditing)}
                  style={{ whiteSpace: 'nowrap', padding: '8px 12px', fontSize: '14px' }}
                >
                  {isEditing ? '[ cancel ]' : '[ edit ]'}
                </button>
              )}
              {canManageCal && (
                <button
                className="btn-primary"
                style={{ whiteSpace: 'nowrap', padding: '8px 16px', fontSize: '14px' }}
                onClick={() => navigate(`/profile/calendar/${id}/create-event`)}
              >
                [ + Add Event ]
              </button>
              )}
            </div>
          </div>

          {isEditing && !currentCalendar.isMain && (
            <div className="feed-section" style={{ background: 'rgba(var(--ink-rgb), 0.03)', marginBottom: '20px' }}>
              <form onSubmit={handleUpdateCalendar}>
                <div className="form-field">
                  <label>Calendar Name</label>
                  <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} required />
                </div>
                <div className="form-field">
                  <label>Description</label>
                  <input type="text" value={editDesc} onChange={(e) => setEditDesc(e.target.value)} />
                </div>
                <div className="form-field">
                  <label>Calendar Color</label>
                  <ColorPicker value={editColor} onChange={setEditColor} />
                </div>
               <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                  <button type="submit" className="btn-primary">Save</button>
                  {!currentCalendar.isMain && isOwner && (
                    <button type="button" className="btn-secondary btn-danger" onClick={handleDeleteCalendar}>
                      Delete Calendar
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          <div style={{ marginTop: '20px' }}>
            {loading ? (
              <p className="form-hint">Loading events<span className="cursor" /></p>
            ) : (
              <CalendarGrid
                events={gridEvents}
                initialScale="month"
                onDayClick={(dateStr) => {
                  if (!canManageCal) return;
                  setSelectedDate(dateStr);
                  setEventToEdit(null);
                  setShowEventModal(true);
                }}
                onEventClick={(rawEvent) => {
                  setPreviewEv(rawEvent);
                }}
              />
            )}
          </div>
        </section>
        <div className="side-col">
          <aside className="side-panel">
            <h3 className="card-title">About Calendar</h3>
            <div className="plan-item">
              <p className="plan-time">Name</p>
              <p className="plan-name">{currentCalendar.name}</p>
            </div>
            <div className="plan-item">
              <p className="plan-time">Role</p>
              <p className="plan-name" style={{ textTransform: 'capitalize' }}>
                {currentCalendar.role || (currentCalendar.owner === currentUserId ? 'owner' : 'viewer')}
              </p>
            </div>
            <div className="plan-item">
              <p className="plan-time">Description</p>
              <p className="plan-name">
                {currentCalendar.isMain ? 'Your automatic main calendar' : currentCalendar.description || '—'}
              </p>
            </div>
            <div className="plan-item">
              <p className="plan-time">Color</p>
              <div style={{ width: '20px', height: '20px', backgroundColor: currentCalendar.color, border: '1px solid var(--ink)' }} />
            </div>
            <div className="plan-item">
              <p className="plan-time">Total Events</p>
              <p className="plan-name">{events.length}</p>
            </div>
          </aside>
          {!currentCalendar.isMain && ( //member block
            <aside className="side-panel">
              <MembersList
                calendarId={id}
                isOwner={isOwner}
                canInvite={canManageCal}
                currentUserId={currentUserId}
              />
            </aside>
          )}
        </div>
        
      </main>
      <Footer />
      {showEventModal && canManageCal && (
        <EventModal
          calendarId={id}
          initialDate={selectedDate}
          eventToEdit={eventToEdit}
          onClose={() => setShowEventModal(false)}
          onSuccess={reloadEvents}
        />
      )}
      {previewEv && (
        <EventPreview
          event={previewEv}
          calendar={currentCalendar}
          currentUserId={currentUserId}
          canManageCal={canManageCal}
          onClose={() => setPreviewEv(null)}
          onChanged={reloadEvents}
          onEdit={() => {
            setEventToEdit(previewEv);
            setPreviewEv(null);
            setShowEventModal(true);
          }}
        />
      )}
    </div>
  );
}
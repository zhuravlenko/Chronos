import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logoutUser } from '../../features/authSlice';
import { fetchCalendars } from '../../features/calendarSlice';
import axiosClient from '../../api/axiosClient';
import { DEFAULT_CALENDAR_COLOR, hexToRgba, colorTheme } from '../../constants/calendarColors';

function Sidebar({ onCreateClick }) {
  const { user } = useSelector((state) => state.auth);
  const calendars = useSelector((state) => state.calendars?.items || []);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [isCalendarsOpen, setIsCalendarsOpen] = useState(true);
  const [isYourCalendarsOpen, setIsYourCalendarsOpen] = useState(true);
  const [isHiddenCalendarsOpen, setIsHiddenCalendarsOpen] = useState(false); 

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate('/login');
  };

  const handleDeleteCalendar = async (e, id) => {
    e.preventDefault();
    if (!window.confirm('Delete this calendar?')) return;

    try {
      await axiosClient.delete(`/calendars/${id}`);
      dispatch(fetchCalendars());
      if (window.location.pathname.includes(id)) navigate('/profile');
    } catch (err) {
      alert('Failed to delete calendar');
    }
  };

  const handleLeaveCalendar = async (e, id) => {
    e.preventDefault();
    if (!window.confirm('Leave this calendar?')) return;

    try {
      const currentUserId = user._id || user.id;
      await axiosClient.delete(`/calendars/${id}/members/${currentUserId}`);
      dispatch(fetchCalendars());
      if (window.location.pathname.includes(id)) navigate('/profile');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to leave calendar');
    }
  };

  const toggleHideCalendar = async (e, id, currentIsHidden) => {
    e.preventDefault();
    try {
      await axiosClient.patch(`/calendars/${id}`, { isHidden: !currentIsHidden });
      dispatch(fetchCalendars());
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to toggle calendar visibility');
    }
  };

  if (!user) {
    return (
      <nav className="side-menu">
        <NavLink to="/home" className={({ isActive }) => (isActive ? 'side-link side-link-active' : 'side-link')} end>Home</NavLink>
        <NavLink to="/login" className={({ isActive }) => (isActive ? 'side-link side-link-active' : 'side-link')}>Log in</NavLink>
        <NavLink to="/register" className={({ isActive }) => (isActive ? 'side-link side-link-active' : 'side-link')}>Register</NavLink>
        <NavLink to="/forgot-password" className={({ isActive }) => (isActive ? 'side-link side-link-active' : 'side-link')}>Forgot password</NavLink>
      </nav>
    );
  }

  const mainCalendar = calendars.find((c) => c.isMain);
  const currentUserId = user._id || user.id;

  const visibleCalendars = calendars.filter((c) => !c.isMain && !c.isHidden);
  const hiddenCalendars = calendars.filter((c) => !c.isMain && c.isHidden);

  const getCalendarBadgeStyle = (color, isActive) => {
    const baseColor = color || DEFAULT_CALENDAR_COLOR;
    return {
      backgroundColor: hexToRgba(baseColor, isActive ? 0.28 : 0.16),
      borderLeft: `4px solid ${colorTheme(baseColor)}`,
      color: 'var(--ink)',
    };
  };

  return (
    <nav className="side-menu">
      {/* 1. OVERVIEW */}
      <NavLink
        to="/profile"
        end
        className={({ isActive }) => (isActive ? 'side-link side-link-active' : 'side-link')}
      >
        Overview
      </NavLink>

      {/* 2. MY CALENDARS */}
      <button
        type="button"
        className="side-link side-link-flex"
        onClick={() => setIsCalendarsOpen(!isCalendarsOpen)}
      >
        <span className="truncate-text">My Calendars</span>
        <span>{isCalendarsOpen ? '[-]' : '[+]'}</span>
      </button>

      {isCalendarsOpen && (
        <div className="sub-menu">
          {mainCalendar && (
            <NavLink
              to={`/profile/calendar/${mainCalendar._id}`}
              className={({ isActive }) =>
                `sub-link cal-sidebar-pill ${isActive ? 'cal-sidebar-pill-active' : ''}`
              }
              style={({ isActive }) => getCalendarBadgeStyle(mainCalendar.color, isActive)}
              title="Main Calendar"
            >
              <span className="truncate-text">Main Calendar</span>
            </NavLink>
          )}

          <div className="sub-link-group">
            <button
              type="button"
              className="sub-link sub-link-toggle"
              onClick={() => setIsYourCalendarsOpen(!isYourCalendarsOpen)}
            >
              <span className="truncate-text">Your Calendars</span>
              <span>{isYourCalendarsOpen ? '[-]' : '[+]'}</span>
            </button>

            {isYourCalendarsOpen && (
              <div className="sub-sub-menu">
                <button
                  type="button"
                  className="sub-link sub-create-btn"
                  onClick={onCreateClick}
                >
                  + New calendar
                </button>
                
                {visibleCalendars.map((cal) => {
                  const isOwner = cal.owner === currentUserId || cal.role === 'owner';
                  
                  return (
                    <div key={cal._id} className="sub-link-row" style={{ marginBottom: '4px' }}>
                      <NavLink
                        to={`/profile/calendar/${cal._id}`}
                        className={({ isActive }) =>
                          `sub-link cal-sidebar-pill ${isActive ? 'cal-sidebar-pill-active' : ''}`
                        }
                        style={({ isActive }) => getCalendarBadgeStyle(cal.color, isActive)}
                        title={cal.name}
                      >
                        <span className="truncate-text">{cal.name}</span>
                      </NavLink>

                      <button
                        type="button"
                        className="sidebar-action-btn"
                        onClick={(e) => toggleHideCalendar(e, cal._id, false)}
                        title="Hide Calendar"
                        //🔒
                      >
                        🔒︎
                      </button>

                        <button
                        type="button"
                        className="sidebar-action-btn sidebar-delete-btn"
                        onClick={(e) => isOwner ? handleDeleteCalendar(e, cal._id) : handleLeaveCalendar(e, cal._id)}
                        title={isOwner ? "Delete Calendar" : "Leave Calendar"}
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Holiday Calendar */}
          <NavLink
            to="/holiday-calendar"
            className={({ isActive }) => (isActive ? 'sub-link sub-link-active' : 'sub-link')}
            title="Holiday Calendar"
          >
            <span className="truncate-text">Holiday Calendar</span>
          </NavLink>

          {/* HIDDEN CALENDARS */}
          <div className="sub-link-group" style={{ marginTop: '4px' }}>
            <button
              type="button"
              className="sub-link sub-link-toggle"
              onClick={() => setIsHiddenCalendarsOpen(!isHiddenCalendarsOpen)}
            >
              <span className="truncate-text">Hidden Calendars</span>
              <span>{isHiddenCalendarsOpen ? '[-]' : '[+]'}</span>
            </button>

            {isHiddenCalendarsOpen && (
              <div className="sub-sub-menu">
                {hiddenCalendars.length === 0 && (
                  <span className="form-hint" style={{ fontSize: '12px', paddingLeft: '8px' }}>
                    No hidden calendars
                  </span>
                )}
                {hiddenCalendars.map((cal) => (
                  <div key={cal._id} className="sub-link-row" style={{ marginBottom: '4px' }}>
                    <NavLink
                      to={`/profile/calendar/${cal._id}`}
                      className={({ isActive }) =>
                        `sub-link cal-sidebar-pill ${isActive ? 'cal-sidebar-pill-active' : ''}`
                      }
                      style={({ isActive }) => ({ ...getCalendarBadgeStyle(cal.color, isActive), opacity: 0.6 })}
                      title={cal.name}
                    >
                      <span className="truncate-text">{cal.name}</span>
                    </NavLink>

                    <button
                      type="button"
                      className="sidebar-action-btn"
                      onClick={(e) => toggleHideCalendar(e, cal._id, true)}
                      title="Unhide Calendar"
                      //👁️
                    >
                      👁
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. EVENTS */}
         <NavLink
        to="/profile/events"
        className={({ isActive }) => (isActive ? 'side-link side-link-active' : 'side-link')}
        style={{ marginTop: '10px' }}
      >
        <span className="truncate-text">Events</span>
      </NavLink>

      {/* 4. LOG OUT */}
      <button type="button" className="side-link" onClick={handleLogout} style={{ marginTop: 'auto' }}>
        Log out
      </button>
    </nav>
  );
}

export default Sidebar;
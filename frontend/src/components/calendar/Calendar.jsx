import { useMemo, useState } from 'react';
import { toDateKey, getWeekNum } from '../../utils/dates';
import { hexToRgba, colorTheme } from '../../constants/calendarColors';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 40; 

function evStyle(ev) {
  if (!ev.color) {
    return {};
  }
  return {
    backgroundColor: hexToRgba(ev.color, 0.18),
    borderLeft: `3px solid ${colorTheme(ev.color)}`,
    color: 'var(--ink)',
  };
}

function evClassAdd(ev) {
  return ev.done ? 'cal-badge cal-badge-done' : 'cal-badge';
}

function getStartOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getEventPosition(evStart, evEnd) {
  const start = new Date(evStart);
  const end = evEnd ? new Date(evEnd) : new Date(start.getTime() + 60 * 60 * 1000);
  
  const startHour = start.getHours() + start.getMinutes() / 60;
  let endHour = end.getHours() + end.getMinutes() / 60;
  
  if (endHour < startHour) endHour = 24; 
  
  const top = startHour * HOUR_HEIGHT;
  let height = (endHour - startHour) * HOUR_HEIGHT;
  
  if (height < 20) height = 20; 
  
  return { top, height };
}

function layoutEvents(events) {
  const sorted = [...events].sort((a, b) => new Date(a.raw.start) - new Date(b.raw.start));
  const layouts = [];
  
  for (let i = 0; i < sorted.length; i++) {
    const ev = sorted[i];
    const evStart = new Date(ev.raw.start).getTime();
    const evEnd = ev.raw.end ? new Date(ev.raw.end).getTime() : evStart + 60 * 60 * 1000;
    
    const overlaps = layouts.filter(l => {
       const lStart = new Date(l.ev.raw.start).getTime();
       const lEnd = l.ev.raw.end ? new Date(l.ev.raw.end).getTime() : lStart + 60 * 60 * 1000;
       return (evStart < lEnd && evEnd > lStart);
    });
    
    let col = 0;
    if (overlaps.length > 0) {
      const usedCols = overlaps.map(o => o.col);
      while (usedCols.includes(col)) col++;
    }
    
    const totalCols = Math.max(1, ...overlaps.map(o => o.totalCols || 1), col + 1);
    overlaps.forEach(o => { o.totalCols = totalCols; });
    
    layouts.push({ ev, col, totalCols });
  }
  
  return layouts;
}

export default function CalendarGrid({
  events = [],
  initialScale = 'month',
  loading = false,
  onYearChange,
  onDayClick,
  onEventClick,
  isHoliday = false,
}) {
  const [scale, setScale] = useState(initialScale);
  const [cursorDate, setCursorDate] = useState(() => new Date());

  const todayKey = useMemo(() => toDateKey(new Date()), []);

  const eventsByDate = useMemo(() => {
    const map = {};
    for (const ev of events) {
      if (!ev.date) continue;
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    return map;
  }, [events]);

  function updateCursor(newDate) {
    const prevYear = cursorDate.getFullYear();
    const nextYear = newDate.getFullYear();
    setCursorDate(newDate);
    if (nextYear !== prevYear && onYearChange) {
      onYearChange(nextYear);
    }
  }

  function handleNavigate(direction) {
    const next = new Date(cursorDate);
    if (scale === 'month') {
      next.setDate(1);
      next.setMonth(next.getMonth() + direction);
    } else if (scale === 'week') {
      next.setDate(next.getDate() + direction * 7);
    } else if (scale === 'day') {
      next.setDate(next.getDate() + direction);
    } else if (scale === 'year') {
      next.setFullYear(next.getFullYear() + direction);
    }
    updateCursor(next);
  }

  function handleToday() {
    updateCursor(new Date());
  }

  const gridDays = useMemo(() => {
    if (scale === 'week') {
      const start = getStartOfWeek(cursorDate);
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return d;
      });
    }
    if (scale === 'month') {
      const firstOfMonth = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), 1);
      const startGrid = getStartOfWeek(firstOfMonth);
      return Array.from({ length: 42 }, (_, i) => {
        const d = new Date(startGrid);
        d.setDate(startGrid.getDate() + i);
        return d;
      });
    }
    return [];
  }, [cursorDate, scale]);

  const periodTitle = useMemo(() => {
    if (scale === 'month') {
      return cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    if (scale === 'week') {
      const start = gridDays[0];
      const end = gridDays[6];
      const startStr = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const endStr = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      return `Week ${getWeekNum(start)} · ${startStr} — ${endStr}`;
    }
    if (scale === 'year') {
      return cursorDate.getFullYear().toString();
    }
    return cursorDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }, [cursorDate, scale, gridDays]);

  const handleEventClick = (e, ev) => {
    e.stopPropagation();
    if (onEventClick && ev.raw) {
      onEventClick(ev.raw);
    }
  };

  const renderMonth = () => (
    <div className="cal-grid">
      {WEEKDAYS.map((dayName) => (
        <div key={dayName} className="cal-weekday">{dayName}</div>
      ))}
      {gridDays.map((dayDate) => {
        const key = toDateKey(dayDate);
        const dayEvents = eventsByDate[key] || [];
        const isCurrentMonth = dayDate.getMonth() === cursorDate.getMonth();
        const isToday = key === todayKey;

        return (
          <div
            key={key}
            className={['cal-cell', !isCurrentMonth ? 'cal-cell-muted' : '', isToday ? 'cal-cell-today' : ''].join(' ')}
            onClick={() => {
              if (onDayClick) onDayClick(key);
              else { updateCursor(dayDate); setScale('day'); }
            }}
          >
            <div className="cal-cell-head">
              <button
                type="button"
                className="cal-day-num cal-day-link"
                onClick={(e) => { e.stopPropagation(); updateCursor(dayDate); setScale('day'); }}
              >
                {dayDate.getDate()}
              </button>
              {isToday && <span className="tag cal-today-tag">today</span>}
            </div>
            <div className="cal-cell-events">
              {dayEvents.slice(0, 2).map((ev) => {
                let timeDisplay = '';
                if (ev.raw?.start && !ev.allDay) {
                  const start = new Date(ev.raw.start);
                  timeDisplay = start.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
                  if (ev.raw.end) {
                    const end = new Date(ev.raw.end);
                    timeDisplay += ` - ${end.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
                  }
                }

                return (
                  <div
                    key={ev.id}
                    className={evClassAdd(ev)}
                    title={ev.subtitle || ev.title}
                    onClick={(e) => handleEventClick(e, ev)}
                    style={{ ...evStyle(ev), cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '2px', padding: '4px' }}
                  >
                    <span style={{ fontSize: '9px', textTransform: 'uppercase', opacity: 0.7 }}>{ev.tag}</span>
                    <span style={{ fontWeight: 'bold', lineHeight: '1.1' }}>{ev.title}</span>
                    {!ev.allDay && timeDisplay && (
                      <span style={{ fontSize: '10px', opacity: 0.8 }}>{timeDisplay}</span>
                    )}
                  </div>
                );
              })}

              {dayEvents.length > 2 && (
                <button
                  type="button"
                  className="cal-day-link"
                  style={{ width: '100%', textAlign: 'center', fontWeight: 'bold', padding: '2px 4px' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    updateCursor(dayDate);
                    setScale('day');
                  }}
                >
                  +{dayEvents.length-2}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderWeek = () => {
    if (isHoliday) {
      return (
        <div className="cal-grid">
          {WEEKDAYS.map((dayName) => (
            <div key={dayName} className="cal-weekday">{dayName}</div>
          ))}
          {gridDays.map((dayDate) => {
            const key = toDateKey(dayDate);
            const dayEvents = eventsByDate[key] || [];
            return (
              <div key={key} className="cal-cell" style={{ minHeight: '120px' }}>
                <div className="cal-cell-head">
                  <span className="cal-day-num">{dayDate.getDate()}</span>
                </div>
                <div className="cal-cell-events">
                  {dayEvents.map((ev) => (
                    <div key={ev.id} className="cal-badge" style={{ fontSize: '11px' }}>
                      {ev.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    return (
      <div className="week-view-container" style={{ display: 'flex', flexDirection: 'column', height: '600px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '50px repeat(7, 1fr)', borderBottom: '2px solid var(--line)' }}>
          <div style={{ borderRight: '1px solid var(--line)' }}></div>
          {gridDays.map((day) => (
            <div key={toDateKey(day)} style={{ padding: '8px', textAlign: 'center', fontWeight: 'bold', fontSize: '12px', borderRight: '1px solid var(--line)' }}>
              {day.toLocaleDateString('en-US', { weekday: 'short' })} {day.getDate()}
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '50px repeat(7, 1fr)', borderBottom: '2px solid var(--line)' }}>
          <div style={{ borderRight: '1px solid var(--line)', padding: '4px', fontSize: '10px', color: 'var(--muted)', textAlign: 'right' }}>
            all day
          </div>
          {gridDays.map((day) => {
            const key = toDateKey(day);
            const allDayEvents = (eventsByDate[key] || []).filter((ev) => ev.allDay);
            return (
              <div key={key} style={{ borderRight: '1px solid var(--line)', padding: '2px', minHeight: '24px' }}>
                {allDayEvents.map((ev) => (
                  <div key={ev.id} className={evClassAdd(ev)} style={{ ...evStyle(ev), marginBottom: '2px', fontSize: '10px', cursor: 'pointer' }} onClick={(e) => handleEventClick(e, ev)}>
                    {ev.title}
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        <div className="hide-scrollbar" style={{ flex: 1, overflowY: 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '50px repeat(7, 1fr)' }}>
            {HOURS.map((hour) => (
              <div key={hour} style={{ display: 'contents' }}>
                <div style={{ borderRight: '1px solid var(--line)', borderBottom: '1px solid var(--line)', padding: '4px', fontSize: '11px', textAlign: 'right', color: 'var(--muted)', height: `${HOUR_HEIGHT}px` }}>
                  {String(hour).padStart(2, '0')}:00
                </div>
                {gridDays.map((day) => {
                  const key = toDateKey(day);
                  const dayEvents = (eventsByDate[key] || []).filter(ev => ev.time && !ev.allDay);
                  const layout = layoutEvents(dayEvents);

                  return (
                    <div
                      key={`${key}-${hour}`}
                      style={{
                        borderRight: '1px solid var(--line)',
                        borderBottom: '1px solid var(--line)',
                        position: 'relative',
                        height: `${HOUR_HEIGHT}px`,
                        cursor: 'pointer',
                      }}
                      onClick={() => { if (onDayClick) onDayClick(`${key}T${String(hour).padStart(2, '0')}:00`); }}
                    >
                      {hour === 0 && layout.map(({ ev, col, totalCols }) => {
                        const isOverflow = totalCols > 2;
                        if (isOverflow && col > 1) return null;

                        const { top, height } = getEventPosition(ev.raw.start, ev.raw.end);

                        if (isOverflow && col === 1) {
                          return (
                            <button
                              key={`more-${ev.id}`}
                              type="button"
                              className="cal-week-more"
                              title={`+${totalCols - 1} more events`}
                              style={{ top: `${top}px`, height: `${height}px` }}
                              onClick={(e) => {
                                e.stopPropagation();
                                updateCursor(day);
                                setScale('day');
                              }}
                            >
                              ...
                            </button>
                          );
                        }

                        const widthPercent = isOverflow ? 68 : 100 / totalCols;
                        const leftPercent = isOverflow ? 0 : col * widthPercent;

                        return (
                          <div
                            key={ev.id}
                            className={evClassAdd(ev)}
                            style={{
                              ...evStyle(ev),
                              position: 'absolute',
                              top: `${top}px`,
                              height: `${height}px`,
                              left: `${leftPercent}%`,
                              width: `${widthPercent}%`,
                              zIndex: 10,
                              overflow: 'hidden',
                              borderRadius: '2px',
                              padding: '2px 4px',
                              fontSize: '10px',
                              display: 'flex',
                              flexDirection: 'column',
                              cursor: 'pointer',
                              borderRight: totalCols > 1 ? '2px solid white' : 'none',
                            }}
                            onClick={(e) => handleEventClick(e, ev)}
                          >
                            <span style={{ fontWeight: 'bold' }}>{ev.title}</span>
                            <span style={{ opacity: 0.8 }}>{ev.tag}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderDay = () => {
    const dayEvents = eventsByDate[toDateKey(cursorDate)] || [];
    const layout = layoutEvents(dayEvents.filter(ev => ev.time && !ev.allDay));

    if (isHoliday) {
      return (
        <div style={{ padding: '40px 20px', textAlign: 'center' }}>
          {dayEvents.length === 0 ? (
            <p className="form-hint" style={{ fontSize: '16px' }}>No holidays on this day.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', alignItems: 'center' }}>
              {dayEvents.map((ev) => (
                <div key={ev.id} style={{ fontSize: '24px', fontWeight: 'bold' }}>{ev.title}</div>
              ))}
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="day-view-container" style={{ padding: '10px' }}>
        {dayEvents.filter((ev) => ev.allDay).map((ev) => (
          <div key={ev.id} className={evClassAdd(ev)} style={{ ...evStyle(ev), marginBottom: '6px', padding: '6px 8px', fontSize: '13px', cursor: 'pointer' }} onClick={(e) => handleEventClick(e, ev)}>
            all day · {ev.title}
          </div>
        ))}
        
        <div className="hide-scrollbar" style={{ maxHeight: '600px', overflowY: 'auto' }}>
          {HOURS.map((hour) => {
            return (
              <div
                key={hour}
                style={{
                  display: 'flex',
                  borderBottom: '1px solid var(--line)',
                  minHeight: `${HOUR_HEIGHT}px`,
                  position: 'relative',
                  cursor: 'pointer',
                }}
                onClick={() => { if (onDayClick) onDayClick(`${toDateKey(cursorDate)}T${String(hour).padStart(2, '0')}:00`); }}
              >
                <div style={{ width: '60px', flexShrink: 0, padding: '8px', textAlign: 'right', fontSize: '12px', color: 'var(--muted)', borderRight: '1px solid var(--line)' }}>
                  {String(hour).padStart(2, '0')}:00
                </div>
                <div style={{ flex: 1, position: 'relative' }}>
                  {hour === 0 && layout.map(({ ev, col, totalCols }) => {
                    const { top, height } = getEventPosition(ev.raw.start, ev.raw.end);
                    const widthPercent = 100 / totalCols;
                    const leftPercent = col * widthPercent;

                    return (
                      <div
                        key={ev.id}
                        className={`plan-item ${ev.done ? 'cal-badge-done' : ''}`}
                        style={{
                          ...evStyle(ev),
                          position: 'absolute',
                          top: `${top}px`,
                          height: `${height}px`,
                          left: `${leftPercent}%`,
                          width: `${widthPercent}%`,
                          zIndex: 10,
                          overflow: 'hidden',
                          borderRadius: '2px',
                          padding: '4px 8px',
                          cursor: 'pointer',
                        }}
                        onClick={(e) => handleEventClick(e, ev)}
                      >
                        <p className="plan-name" style={{ margin: 0, fontWeight: 'bold' }}>{ev.title}</p>
                        {ev.subtitle && <p className="plan-time" style={{ margin: 0, fontSize: '12px' }}>{ev.subtitle}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderYear = () => {
    const year = cursorDate.getFullYear();
    const months = Array.from({ length: 12 }, (_, i) => i);

    return (
      <div className="year-grid">
        {months.map((month) => {
          const monthName = new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long' });
          const daysInMonth = new Date(year, month + 1, 0).getDate();
          const startDay = new Date(year, month, 1).getDay();
          const emptyDays = startDay === 0 ? 6 : startDay - 1;

          return (
            <div key={month} className="year-month">
              <button type="button" className="year-month-title" onClick={() => { setCursorDate(new Date(year, month, 1)); setScale('month'); }}>
                {monthName}
              </button>
              <div className="year-month-days">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                  <span key={i} className="year-weekday">{d}</span>
                ))}
                {Array.from({ length: emptyDays }).map((_, i) => <span key={`empty-${i}`} />)}

                {Array.from({ length: daysInMonth }, (_, i) => {
                  const day = i + 1;
                  const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const dayEvents = eventsByDate[dateKey] || [];
                  const hasEvents = dayEvents.length > 0;
                  const isToday = dateKey === todayKey;

                  return (
                    <button
                      key={day}
                      type="button"
                      className={`year-day ${hasEvents ? 'year-day-has-events' : ''} ${isToday ? 'year-day-today' : ''}`}
                      onClick={() => { setCursorDate(new Date(year, month, day)); setScale('day'); }}
                      title={hasEvents ? dayEvents.map((ev) => `${ev.time || ''} ${ev.title} (${ev.subtitle || ''})`).join('\n') : ''}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="cal-box">
      <div className="cal-toolbar">
        <div className="cal-nav">
          <button type="button" className="btn-secondary cal-btn" onClick={() => handleNavigate(-1)}>&lt;</button>
          <button type="button" className="btn-secondary cal-btn" onClick={handleToday}>Today</button>
          <button type="button" className="btn-secondary cal-btn" onClick={() => handleNavigate(1)}>&gt;</button>
          <h3 className="cal-period-title">
            {periodTitle} {loading && <span className="form-hint">(syncing...)</span>}
          </h3>
        </div>

        <div className="cal-scales">
          {['day', 'week', 'month', 'year'].map((mode) => (
            <button
              key={mode}
              type="button"
              className={`cal-scale-btn ${scale === mode ? 'cal-scale-active' : ''}`}
              onClick={() => setScale(mode)}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {scale === 'month' && renderMonth()}
      {scale === 'week' && renderWeek()}
      {scale === 'day' && renderDay()}
      {scale === 'year' && renderYear()}
    </div>
  );
}
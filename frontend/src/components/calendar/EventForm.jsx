import { useState, useEffect } from 'react';
import axiosClient from '../../api/axiosClient';
import { toDateKey } from '../../utils/dates';
import ColorPicker from './ColorPicker';

function addDuration(dateStr, timeStr, durationMinutes) {
  const d = new Date(`${dateStr}T${timeStr}:00`);
  d.setMinutes(d.getMinutes() + durationMinutes);
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return { date: toDateKey(d), time: `${h}:${m}` };
}

export default function EventForm({ calendarId, initialDate, eventToEdit, onSuccess, onCancel }) {
  const isEditing = Boolean(eventToEdit);

  const getDefaultTime = (dateObj = new Date()) => {
    const h = String(dateObj.getHours()).padStart(2, '0');
    return `${h}:00`;
  };

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'arrangement',
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    isAllDay: false,
    isDone: false,
    color: '#141414',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isEditing && eventToEdit) {
      const startD = new Date(eventToEdit.start);
      const endD = eventToEdit.end ? new Date(eventToEdit.end) : null;

      setFormData({
        title: eventToEdit.title || '',
        description: eventToEdit.description || '',
        category: eventToEdit.category || 'arrangement',
        startDate: toDateKey(startD),
        startTime: startD.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        endDate: endD ? toDateKey(endD) : toDateKey(startD),
        endTime: endD ? endD.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '',
        isAllDay: Boolean(eventToEdit.isAllDay),
        isDone: Boolean(eventToEdit.isDone),
        color: eventToEdit.color || '#141414',
      });
    } else {
      let dateStr = toDateKey(new Date());
      let timeStr = getDefaultTime();

      if (initialDate) {
        if (initialDate.includes('T')) {
          const parts = initialDate.split('T');
          dateStr = parts[0];
          timeStr = parts[1];
        } else {
          dateStr = initialDate;
        }
      }

      const end = addDuration(dateStr, timeStr, 60);

      setFormData({
        title: '',
        description: '',
        category: 'arrangement',
        startDate: dateStr,
        startTime: timeStr,
        endDate: end.date,
        endTime: end.time,
        isAllDay: false,
        isDone: false,
        color: '#141414',
      });
    }
  }, [isEditing, eventToEdit, initialDate]);

  const handleChange = (e) => {
    const { name, type, value, checked } = e.target;
    const val = type === 'checkbox' ? checked : value;
    setFormData((prev) => {
      const next = { ...prev, [name]: val };

      if (name === 'startDate' && prev.startDate === prev.endDate) {
        next.endDate = val;
      }

      //for arrangement +1 hour stock
      const startChanged = name === 'startTime' || name === 'startDate';
      const beArrangement = name === 'category' && val === 'arrangement' && !prev.endTime;
      
      if (next.category === 'arrangement' && (startChanged || beArrangement) && next.startTime) {
        if (next.startDate === next.endDate || !next.endDate) {
          const end = addDuration(next.startDate, next.startTime, 60);
          next.endDate = end.date;
          next.endTime = end.time;
        }
      }

      return next;
    });
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const reminder = formData.category === 'reminder';

      let startDateTime;
      let endDateTime = null;

      if (formData.isAllDay) {
        startDateTime = new Date(`${formData.startDate}T00:00:00`).toISOString();
        if (!reminder) {
          endDateTime = new Date(`${formData.endDate}T23:59:59`).toISOString();
        }
      } else {
        startDateTime = new Date(`${formData.startDate}T${formData.startTime}:00`).toISOString();
        if (!reminder && formData.endTime) {
          endDateTime = new Date(`${formData.endDate}T${formData.endTime}:00`).toISOString();
        }
      }

      const payload = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        start: startDateTime,
        end: endDateTime, //null when reminder
        isAllDay: formData.isAllDay,
        isDone: formData.category === 'task' ? formData.isDone : false,
        color: formData.color,
      };

      if (isEditing) {
        await axiosClient.patch(`/events/${eventToEdit._id}`, payload);
      } else {
        await axiosClient.post(`/calendars/${calendarId}/events`, payload);
      }

      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save event');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this event?')) return;
    setLoading(true);
    try {
      await axiosClient.delete(`/events/${eventToEdit._id}`);
      onSuccess();
    } catch (err) {
      setError('Failed to delete event');
      setLoading(false);
    }
  };

  return (
    <>
      {error && <p className="form-error form-message">! {error}</p>}

      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label>Event Title</label>
          <input
            autoFocus
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-field">
          <label>Description</label>
          <input
            type="text"
            name="description"
            value={formData.description}
            onChange={handleChange}
          />
        </div>

        <div className="form-field">
          <label>Category</label>
          <select name="category" value={formData.category} onChange={handleChange}>
            <option value="arrangement">Arrangement</option>
            <option value="task">Task</option>
            <option value="reminder">Reminder</option>
          </select>
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            name="isAllDay"
            checked={formData.isAllDay}
            onChange={handleChange}
          />
          All Day
        </label>

        {formData.category === 'task' && (
          <label className="checkbox-row">
            <input
              type="checkbox"
              name="isDone"
              checked={formData.isDone}
              onChange={handleChange}
            />
            Done
          </label>
        )}

        <div style={{ display: 'flex', gap: '10px' }}>
          <div className="form-field" style={{ flex: 1 }}>
            <label>Start Date</label>
            <input
              type="date"
              name="startDate"
              value={formData.startDate}
              onChange={handleChange}
              required
            />
          </div>
          {!formData.isAllDay && (
            <div className="form-field" style={{ flex: 1 }}>
              <label>Start Time</label>
              <input
                type="time"
                name="startTime"
                value={formData.startTime}
                onChange={handleChange}
                required
              />
            </div>
          )}
        </div>
         {formData.category !== 'reminder' && (
          <div style={{ display: 'flex', gap: '10px' }}>
            <div className="form-field" style={{ flex: 1 }}>
              <label>End Date</label>
              <input
                type="date"
                name="endDate"
                value={formData.endDate}
                min={formData.startDate}
                onChange={handleChange}
              />
            </div>
            {!formData.isAllDay && (
              <div className="form-field" style={{ flex: 1 }}>
                <label>End Time</label>
                <input
                  type="time"
                  name="endTime"
                  value={formData.endTime}
                  onChange={handleChange}
                />
              </div>
            )}
          </div>
        )}

        <div className="form-field" style={{ marginTop: '10px' }}>
          <label>Event Color</label>
          <ColorPicker 
            value={formData.color} 
            onChange={(newColor) => setFormData(prev => ({ ...prev, color: newColor }))} 
          />
        </div>

        <div className="form-actions" style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Saving...' : isEditing ? '> Save Changes' : '> Create Event'}
          </button>

          {isEditing && (
            <button
              type="button"
              className="btn-secondary btn-danger"
              onClick={handleDelete}
              disabled={loading}
            >
              Delete
            </button>
          )}

          <button type="button" className="btn-secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
        </div>
      </form>
    </>
  );
}

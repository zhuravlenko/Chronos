import EventForm from './EventForm';

export default function EventModal({
  calendarId, initialDate, eventToEdit, onClose, onSuccess,
}) {
  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '950px' }}>
        <div className="modal-header">
          <h3>{eventToEdit ? 'Edit Event' : 'Create Event'}</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <EventForm
          calendarId={calendarId}
          initialDate={initialDate}
          eventToEdit={eventToEdit}
          onSuccess={() => {
            onSuccess();
            onClose();
          }}
          onCancel={onClose}
        />
      </div>
    </div>
  );
}

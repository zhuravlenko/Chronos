import { Link, useParams, useNavigate } from 'react-router-dom';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import EventForm from '../components/calendar/EventForm.jsx';

export default function CreateEventPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const backToCalendar = () => {
    navigate(`/profile/calendar/${id}`);
  };

  return (
    <div className="app">
      <Header />
      <main
        className="calendar-page"
        style={{ display: 'flex', justifyContent: 'center', paddingTop: '40px' }}
      >
        <section className="auth-card" style={{ maxWidth: '950px', width: '100%' }}>
          <div
            className="feed-header-row"
            style={{
              marginBottom: '20px',
              borderBottom: '2px solid var(--line)',
              paddingBottom: '10px',
            }}
          >
            <Link
              to={`/profile/calendar/${id}`}
              className="btn-secondary"
              style={{ textDecoration: 'none' }}
            >
              &lt; Back to Calendar
            </Link>
            <h2 className="card-title" style={{ margin: 0, border: 'none', padding: 0 }}>
              Create Event
            </h2>
          </div>

          <EventForm calendarId={id} onSuccess={backToCalendar} onCancel={backToCalendar} />
        </section>
      </main>
      <Footer />
    </div>
  );
}

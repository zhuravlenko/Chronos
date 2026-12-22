import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import axiosClient from '../api/axiosClient';
import { fetchMe } from '../features/authSlice';
import CalendarGrid from '../components/calendar/Calendar';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';


export default function HolidayCalendarPage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const [regions, setRegions] = useState([]);
  const [selectedRegion, setSelectedRegion] = useState(() => user?.region || 'UA');
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
    if (!user) {
      dispatch(fetchMe());
    }
    axiosClient
      .get('/users/regions')
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setRegions(res.data);
        }
      })
      .catch(() => {});
  }, [dispatch, user]);

  useEffect(() => {
    if (user?.region) {
      setSelectedRegion(user.region);
    }
  }, [user?.region]);

  useEffect(() => {
    if (!selectedRegion) return;

    let active = true;
    setLoading(true);
    setError(null);

    async function loadHolidays() {
      try {
        const res = await axiosClient.get('/users/me/holidays', {
          params: { year: selectedYear, region: selectedRegion },
        });
        if (active) {
          setHolidays(res.data?.holidays || []);
        }
      } catch (backendErr) {
        try {
          const directRes = await fetch(
            `https://date.nager.at/api/v3/PublicHolidays/${selectedYear}/${selectedRegion}`
          );
          if (!directRes.ok) {
            throw new Error(`Status ${directRes.status}`);
          }
          const directData = await directRes.json();
          if (active) {
            setHolidays(directData || []);
          }
        } catch (fallbackErr) {
          if (active) {
            setError(
              backendErr.response?.data?.error ||
                backendErr.response?.data?.message ||
                'Could not load holidays'
            );
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadHolidays();

    return () => {
      active = false;
    };
  }, [selectedYear, selectedRegion]);

  const calendarEvents = useMemo(() => {
    return holidays.map((h) => ({
      id: `${h.date}-${h.name}`,
      date: h.date,
      title: h.localName,
      subtitle: `${h.name} (${h.date})`,
      tag: h.global ? 'National' : 'Regional',
      allDay: true,
    }));
  }, [holidays]);

  return (
    <div className="app">
      <Header />
      <main className="calendar-page">
        <section>
           <div style={{ marginBottom: '16px' }}>
            <Link to="/profile" className="btn-secondary" style={{ textDecoration: 'none' }}>
              &lt; Back to Overview
            </Link>
          </div>
          
          <div className="cal-filter-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div>
                <h2 className="card-title" style={{ margin: 0, border: 'none', padding: 0 }}>
                  &gt; National Holidays ({selectedYear})
                </h2>
                <p className="form-hint">Click any cell to inspect day details</p>
              </div>
            </div>

            <div className="form-field" style={{ margin: 0, minWidth: '210px' }}>
              <select
                aria-label="Select region"
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
              >
                {regions.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.name} ({r.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && <p className="form-error form-message">{error}</p>}
          <CalendarGrid
            events={calendarEvents}
            initialScale="month"
            loading={loading}
            onYearChange={(newYear) => setSelectedYear(newYear)}
            isHoliday={true}
          />
        </section>
        <aside className="side-panel">
          <h3 className="card-title">Year List ({holidays.length})</h3>
          {holidays.length === 0 ? (
            <p className="form-hint">
              {loading ? 'Loading...' : 'No holidays found for this region.'}
            </p>
          ) : (
            <div className="cal-year-list">
              {holidays.map((h) => (
                <div key={`${h.date}-${h.name}`} className="plan-item">
                  <p className="plan-time">{h.date}</p>
                  <p className="plan-name">{h.localName}</p>
                </div>
              ))}
            </div>
          )}
        </aside>
      </main>

      <Footer />
    </div>
  );
}
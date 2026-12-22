import { useState, useEffect } from 'react';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import SplashScreen from '../components/layout/SplashScreen.jsx';

export default function HomePage() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 4000);

    return () => clearTimeout(timer);
  }, []);

  if (isLoading) {
    return <SplashScreen />;
  }

  return (
    <div className="app">
      <Header />

      <main className="home-page" style={{ display: 'block', padding: '40px 0' }}>
        <section className="auth-card" style={{ maxWidth: '1000px', margin: '0 auto' }}>

          <div style={{ marginBottom: '40px', textAlign: 'center' }}>
            <h2 className="card-title" style={{ border: 'none', fontSize: '28px', marginBottom: '10px' }}>
              &gt; Welcome to Chronos
            </h2>
            <p className="card-text" style={{ maxWidth: '700px', margin: '0 auto' }}>
              Chronos is a simple and powerful time planner designed to help you stay organized.
              Manage your meetings, tasks, and events in one place without the clutter.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>

            <div className="accordion-section" style={{ border: '2px solid var(--line)', padding: '15px' }}>
              <div
                className="accordion-header"
                style={{
                  display: 'flex', alignItems: 'center', paddingBottom: '10px', borderBottom: '2px solid var(--line)',
                }}
              >
                <h3
                  className="card-title"
                  style={{
                    margin: 0, border: 'none', padding: 0, fontSize: '16px',
                  }}
                >
                  &gt; What you can do
                </h3>
              </div>

              <div style={{ paddingTop: '15px', fontSize: '14px' }}>
                <ul style={{
                  listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px',
                }}
                >
                  <li><strong>Calendars:</strong> Create custom calendars and organize your life.</li>
                  <li><strong>Events:</strong> Plan meetings, set deadlines, and never miss a thing.</li>
                  <li><strong>Holidays:</strong> See public holidays for your region automatically.</li>
                  <li><strong>Collaborate:</strong> Invite friends to your events.</li>
                </ul>
              </div>
            </div>

            <div className="accordion-section" style={{ border: '2px solid var(--line)', padding: '15px' }}>
              <div
                className="accordion-header"
                style={{
                  display: 'flex', alignItems: 'center', paddingBottom: '10px', borderBottom: '2px solid var(--line)',
                }}
              >
                <h3
                  className="card-title"
                  style={{
                    margin: 0, border: 'none', padding: 0, fontSize: '16px',
                  }}
                >
                  &gt; Tech Stack
                </h3>
              </div>

              <div style={{ paddingTop: '15px', fontSize: '14px' }}>
                <ul style={{
                  listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px',
                }}
                >
                  <li><strong>Frontend:</strong> React, Redux, Vite</li>
                  <li><strong>Backend:</strong> Node.js, Express</li>
                  <li><strong>Database:</strong> MongoDB, Mongoose</li>
                  <li><strong>Infrastructure:</strong> Docker</li>
                </ul>
              </div>
            </div>

            <div className="accordion-section" style={{ border: '2px solid var(--line)', padding: '15px' }}>
              <div
                className="accordion-header"
                style={{
                  display: 'flex', alignItems: 'center', paddingBottom: '10px', borderBottom: '2px solid var(--line)',
                }}
              >
                <h3
                  className="card-title"
                  style={{
                    margin: 0, border: 'none', padding: 0, fontSize: '16px',
                  }}
                >
                  &gt; Development Team
                </h3>
              </div>

              <div style={{ paddingTop: '15px', fontSize: '14px' }}>
                <ul style={{
                  listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px',
                }}
                >
                  <li><strong>Oleksii Orlov</strong><br/>Full Stack</li>
                  <li><strong>Yehor Kharchenko</strong><br/>Full Stack</li>
                  <li><strong>Daniil Zhuravlenko</strong><br/>Full Stack</li>
                </ul>
              </div>
            </div>

          </div>

          <div
            className="form-actions"
            style={{
              marginTop: '50px', display: 'flex', justifyContent: 'center', gap: '20px',
            }}
          >
            <a href="/register" className="btn-primary" style={{ textDecoration: 'none', width: 'auto', minWidth: '200px' }}>
              &gt; Get Started
            </a>
            <a
              href="/login"
              className="btn-secondary"
              style={{
                textDecoration: 'none', width: 'auto', minWidth: '120px', textAlign: 'center',
              }}
            >
              Log In
            </a>
          </div>

        </section>
      </main>

      <Footer />
    </div>
  );
}

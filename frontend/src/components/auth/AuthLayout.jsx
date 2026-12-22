import Sidebar from '../layout/Sidebar.jsx';
import Header from '../layout/Header.jsx';
import Footer from '../layout/Footer.jsx';

function AuthLayout({ title, children }) {
  return (
    <div className="app">
      <Header />

      <main className="auth-page">
        <Sidebar />

        <section className="auth-card">
          <h2 className="card-title">{title}</h2>
          {children}
        </section>

        <aside className="side-panel">
          <h3 className="card-title">Use instruction</h3>
          <div className="plan-item">
            <p className="plan-time">I Stage</p>
            <p className="plan-name">Create account</p>
          </div>
          <div className="plan-item">
            <p className="plan-time">II Stage</p>
            <p className="plan-name">Confirm email</p>
          </div>
          <div className="plan-item">
            <p className="plan-time">III Stage</p>
            <p className="plan-name">Plan your life</p>
          </div>
        </aside>
      </main>

      <Footer />
    </div>
  );
}

export default AuthLayout;

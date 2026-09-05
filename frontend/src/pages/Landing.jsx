import { Link } from "react-router-dom";

function Landing() {
  return (
    <div className="landing-page">

      {/* Navbar */}
      <nav className="navbar">
        <h2 className="logo">LifeOS AI</h2>

        <div className="nav-actions">
          <Link to="/login">
            <button>Login</button>
          </Link>

          <Link to="/register">
            <button>Get Started</button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="hero-section">
        <div className="hero-content">

          <p className="hero-badge">
            AI-Powered Intelligent Workspace
          </p>

          <h1>
            Connect.
            <br />
            Understand.
            <br />
            Get Things Done.
          </h1>

          <p className="hero-description">
            LifeOS AI brings communication, tasks, goals,
            files, calendar and intelligent AI assistance
            into one powerful workspace.
          </p>

          <div className="hero-buttons">

            <Link to="/register">
              <button>Get Started</button>
            </Link>

            <Link to="/login">
              <button>Login to LifeOS AI</button>
            </Link>

          </div>

        </div>
      </main>

    </div>
  );
}

export default Landing;
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Dashboard.css";

const API_URL = "https://rcp-ai.onrender.com";

const readJSON = (key, fallback = []) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const getUser = () => ({
  id: localStorage.getItem("lifeos_user_id") || "",
  name: localStorage.getItem("lifeos_user_name") || "User",
  email: localStorage.getItem("lifeos_user_email") || "",
  avatar: localStorage.getItem("lifeos_user_avatar") || "",
});

const modules = [
  { icon: "💬", title: "Communication", text: "Realtime chats, calls, files and AI", to: "/communication", accent: "green" },
  { icon: "✓", title: "Tasks", text: "Turn conversations into trackable work", to: "/tasks", accent: "blue" },
  { icon: "🎯", title: "Goals", text: "Track progress and long-term objectives", to: "/goals", accent: "green" },
  { icon: "◷", title: "Calendar", text: "Events, meetings and AI-created schedules", to: "/calendar", accent: "orange" },
  { icon: "📁", title: "Files", text: "Keep shared documents and media together", to: "/files", accent: "cyan" },
  { icon: "📝", title: "Notes", text: "Capture ideas, plans and important context", to: "/notes", accent: "pink" },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getUser());
  const [onlineCount, setOnlineCount] = useState(0);
  const [contactCount, setContactCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  const tasks = readJSON("lifeos_tasks", []);
  const goals = readJSON("lifeos_goals", []);
  const events = readJSON("lifeos_events", []);
  const notifications = readJSON("lifeos_notifications", []);

  const taskStats = useMemo(() => {
    const total = Array.isArray(tasks) ? tasks.length : 0;
    const completed = Array.isArray(tasks) ? tasks.filter((t) => t.completed || t.status === "completed").length : 0;
    return { total, completed, pending: Math.max(total - completed, 0) };
  }, [tasks]);

  const goalStats = useMemo(() => {
    const total = Array.isArray(goals) ? goals.length : 0;
    const completed = Array.isArray(goals) ? goals.filter((g) => g.completed || g.status === "completed" || Number(g.progress) >= 100).length : 0;
    return { total, completed, active: Math.max(total - completed, 0) };
  }, [goals]);

  useEffect(() => {
    setUser(getUser());

    const loadPresence = async () => {
      try {
        const response = await fetch(`${API_URL}/api/users`);
        if (!response.ok) return;
        const data = await response.json();
        const users = Array.isArray(data) ? data : Array.isArray(data.users) ? data.users : [];
        const contacts = users.filter((u) => String(u.id) !== String(user.id));
        setContactCount(contacts.length);
        setOnlineCount(contacts.filter((u) => Boolean(u.online)).length);
      } catch {
        setContactCount(0);
        setOnlineCount(0);
      } finally {
        setLoading(false);
      }
    };

    loadPresence();
    const timer = window.setInterval(loadPresence, 15000);
    return () => window.clearInterval(timer);
  }, [user.id]);

  const firstName = user.name.split(" ")[0] || "there";
  const avatarLetter = user.name.charAt(0).toUpperCase() || "U";

  const logout = () => {
    localStorage.removeItem("lifeos_user");
    localStorage.removeItem("lifeos_user_id");
    localStorage.removeItem("lifeos_user_name");
    localStorage.removeItem("lifeos_user_email");
    localStorage.removeItem("lifeos_user_avatar");
    navigate("/login");
  };

  const showNotice = (text) => {
    setNotice(text);
    window.setTimeout(() => setNotice(""), 2600);
  };

  return (
    <div className="lifeos-dashboard">
      <div className="dashboard-orb orb-one" />
      <div className="dashboard-orb orb-two" />
      <div className="dashboard-grid" />

      <aside className="dashboard-sidebar">
        <div className="brand-block">
          <div className="brand-mark">L</div>
          <div>
            <div className="brand-name">LifeOS <span>AI</span></div>
            <div className="brand-sub">Intelligent workspace</div>
          </div>
        </div>

        <div className="workspace-chip">
          <div className="workspace-icon">✦</div>
          <div className="workspace-copy">
            <span>Current workspace</span>
            <strong>My Workspace</strong>
          </div>
          <span className="chevron">⌄</span>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-label">Workspace</div>
          <Link className="side-link active" to="/dashboard"><span>⌂</span> Dashboard</Link>
          <Link className="side-link" to="/communication"><span>◌</span> Communication <b className="nav-badge">{onlineCount || ""}</b></Link>
          <Link className="side-link" to="/tasks"><span>✓</span> Tasks <b>{taskStats.pending || ""}</b></Link>
          <Link className="side-link" to="/goals"><span>◎</span> Goals</Link>
          <Link className="side-link" to="/calendar"><span>◷</span> Calendar</Link>
          <Link className="side-link" to="/files"><span>▣</span> Files</Link>
          <Link className="side-link" to="/notes"><span>▤</span> Notes</Link>
        </nav>

        <div className="sidebar-bottom">
          <button className="side-link side-button" onClick={() => showNotice("AI Assistant is ready inside Communication")}> <span>✦</span> AI Assistant</button>
          <button className="side-link side-button" onClick={() => showNotice("Settings panel coming next")}> <span>⚙</span> Settings</button>
          <button className="side-link side-button logout" onClick={logout}> <span>↪</span> Logout</button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div className="header-copy">
            <div className="eyebrow">Welcome back, {firstName} <span>✦</span></div>
            <h1>Good to see you.</h1>
            <p>Realtime communication, AI and your essential tools — in one place.</p>
          </div>

          <div className="header-actions">
            <button className="icon-btn" onClick={() => showNotice("No new notifications")}>⌁<i>{notifications.length > 0 ? notifications.length : ""}</i></button>
            <Link className="profile-mini" to="/communication">
              {user.avatar ? <img src={user.avatar} alt="Profile" /> : <span>{avatarLetter}</span>}
              <div>
                <strong>{user.name}</strong>
                <small><em /> Online workspace</small>
              </div>
            </Link>
          </div>
        </header>

        <section className="hero-panel">
          <div className="hero-content">
            <div className="hero-kicker"><span className="pulse-dot" /> LIFEOS INTELLIGENCE</div>
            <h2>From <span>conversation</span> to action.</h2>
            <p>Chat with people, let AI understand the context, and turn important messages into tasks, events, goals and decisions.</p>
            <div className="hero-actions">
              <Link className="primary-btn" to="/communication"><span>💬</span> Open Communication</Link>
              <button className="ghost-btn" onClick={() => navigate("/communication?ai=1")}>✦ Ask AI</button>
            </div>
          </div>
          <div className="hero-visual">
            <div className="visual-glow" />
            <div className="chat-preview">
              <div className="preview-top"><span><i /> AI Conversation</span><b>•••</b></div>
              <div className="preview-message incoming">Today we should finish the project documentation.</div>
              <div className="preview-message outgoing">I’ll handle the API section.</div>
              <div className="ai-action"><span>✦</span><div><strong>AI Action detected</strong><small>Task created from conversation</small></div><b>✓</b></div>
            </div>
          </div>
        </section>

        <section className="stats-grid">
          <StatCard icon="💬" label="People online" value={loading ? "—" : onlineCount} note={`${contactCount} contacts`} accent="violet" />
          <StatCard icon="✓" label="Pending tasks" value={taskStats.pending} note={`${taskStats.completed} completed`} accent="blue" />
          <StatCard icon="🎯" label="Active goals" value={goalStats.active} note={`${goalStats.completed} completed`} accent="green" />
          <StatCard icon="◷" label="Upcoming events" value={events.length} note="In your calendar" accent="orange" />
        </section>

        <section className="content-grid">
          <div className="section-card modules-card">
            <div className="section-heading">
              <div><span className="section-kicker">YOUR SPACE</span><h3>Workspace modules</h3></div>
              <span className="section-count">{modules.length} modules</span>
            </div>
            <div className="module-grid">
              {modules.map((item) => (
                <Link to={item.to} className={`module-card ${item.accent}`} key={item.title}>
                  <div className="module-icon">{item.icon}</div>
                  <div className="module-text"><strong>{item.title}</strong><span>{item.text}</span></div>
                  <span className="module-arrow">↗</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="right-stack">
            <div className="section-card ai-card">
              <div className="ai-card-top"><div className="ai-icon">✦</div><div><span className="section-kicker">AI COMMAND CENTER</span><h3>Make LifeOS work for you</h3></div></div>
              <p>Analyze a conversation, create a task, schedule an event or summarize important information.</p>
              <Link className="ai-command" to="/communication"><span>Try: “What should I do next?”</span><b>→</b></Link>
            </div>

            <div className="section-card activity-card">
              <div className="section-heading"><div><span className="section-kicker">LIVE</span><h3>Workspace pulse</h3></div><span className="live-pill"><i /> Live</span></div>
              <ActivityRow icon="●" title={`${onlineCount} people online`} text="Real-time presence" />
              <ActivityRow icon="✓" title={`${taskStats.pending} tasks pending`} text="Keep your priorities moving" />
              <ActivityRow icon="✦" title="AI ready" text="Conversation intelligence enabled" />
            </div>
          </div>
        </section>

        <section className="bottom-strip">
          <div className="quick-action"><span>＋</span><div><strong>Start a conversation</strong><small>Message a contact or create a group</small></div><Link to="/communication">Open →</Link></div>
          <div className="quick-action"><span>✦</span><div><strong>Turn chat into work</strong><small>AI can create tasks and events from messages</small></div><Link to="/communication">Use AI →</Link></div>
          <div className="quick-action"><span>⚡</span><div><strong>Stay in sync</strong><small>Calls, presence, notifications and activity</small></div><Link to="/communication">Explore →</Link></div>
        </section>
      </main>

      {notice && <div className="dashboard-toast">✦ {notice}</div>}
    </div>
  );
}

function StatCard({ icon, label, value, note, accent }) {
  return (
    <div className={`stat-card ${accent}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-copy"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>
      <div className="stat-shine" />
    </div>
  );
}

function ActivityRow({ icon, title, text }) {
  return <div className="activity-row"><div className="activity-icon">{icon}</div><div><strong>{title}</strong><span>{text}</span></div><b>›</b></div>;
}

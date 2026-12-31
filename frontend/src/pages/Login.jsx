import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL = "https://rcp-ai.onrender.com";

export default function Login() {
  const navigate = useNavigate();
  const [loginValue, setLoginValue] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    if (!loginValue.trim() || !password) return setError("Enter your Gmail/email or mobile number and password.");
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email_or_phone: loginValue.trim(), password }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.detail || "Login failed");
      const user = data.user;
      localStorage.setItem("lifeos_user", JSON.stringify(user));
      localStorage.setItem("lifeos_user_id", String(user.id));
      localStorage.setItem("lifeos_user_name", user.name || "User");
      localStorage.setItem("lifeos_user_email", user.email || "");
      localStorage.setItem("lifeos_user_phone", user.phone || "");
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Unable to login");
    } finally { setLoading(false); }
  };

  return <div className="auth-page"><div className="auth-glow glow-one"/><div className="auth-glow glow-two"/>
    <div className="auth-shell">
      <div className="auth-brand"><div className="brand-mark">L</div><div><strong>LifeOS <span>AI</span></strong><small>Communication · Intelligence · Action</small></div></div>
      <div className="auth-card">
        <div className="auth-heading"><span>WELCOME BACK</span><h1>Sign in to LifeOS</h1><p>Continue to your intelligent workspace.</p></div>
        {error && <div className="auth-error">⚠ {error}</div>}
        <form onSubmit={handleLogin}>
          <label>Email / Gmail or Mobile Number<input value={loginValue} onChange={e=>setLoginValue(e.target.value)} placeholder="you@gmail.com or +91 98765 43210" autoComplete="username"/></label>
          <label>Password<div className="password-wrap"><input type={showPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" autoComplete="current-password"/><button type="button" onClick={()=>setShowPassword(v=>!v)}>{showPassword?"Hide":"Show"}</button></div></label>
          <button className="auth-primary" disabled={loading}>{loading?"Signing in...":"Sign in →"}</button>
        </form>
        <div className="auth-divider"><span>or</span></div>
        <p className="auth-footer">New to LifeOS? <Link to="/register">Create an account</Link></p>
      </div>
    </div>
    <style>{css}</style>
  </div>;
}

const css = `
*{box-sizing:border-box}.auth-page{min-height:100vh;background:#070b14;color:#f8fafc;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}.auth-glow{position:absolute;border-radius:50%;filter:blur(90px);opacity:.28}.glow-one{width:420px;height:420px;background:#4f46e5;top:-160px;right:-100px}.glow-two{width:360px;height:360px;background:#0891b2;bottom:-180px;left:-120px}.auth-shell{width:min(470px,92vw);position:relative;z-index:2}.auth-brand{display:flex;align-items:center;gap:12px;justify-content:center;margin-bottom:24px}.brand-mark{width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,#6366f1,#06b6d4);display:grid;place-items:center;font-size:22px;font-weight:900;box-shadow:0 12px 35px rgba(79,70,229,.35)}.auth-brand strong{display:block;font-size:21px}.auth-brand strong span{color:#818cf8}.auth-brand small{display:block;color:#64748b;font-size:10px;margin-top:2px}.auth-card{background:rgba(15,23,42,.88);border:1px solid rgba(148,163,184,.17);border-radius:26px;padding:30px;box-shadow:0 35px 90px rgba(0,0,0,.45);backdrop-filter:blur(20px)}.auth-heading span{font-size:10px;letter-spacing:.18em;color:#818cf8;font-weight:800}.auth-heading h1{margin:7px 0 6px;font-size:30px}.auth-heading p{margin:0 0 22px;color:#94a3b8;font-size:13px}.auth-card label{display:block;color:#cbd5e1;font-size:12px;font-weight:700;margin:15px 0}.auth-card input{width:100%;margin-top:7px;padding:13px;border:1px solid #334155;border-radius:12px;background:#0b1220;color:#fff;outline:none}.auth-card input:focus{border-color:#6366f1;box-shadow:0 0 0 3px rgba(99,102,241,.12)}.password-wrap{position:relative}.password-wrap input{padding-right:68px}.password-wrap button{position:absolute;right:7px;top:13px;border:0;background:transparent;color:#818cf8;font-size:11px;font-weight:800;cursor:pointer}.auth-primary{width:100%;margin-top:14px;padding:14px;border:0;border-radius:13px;background:linear-gradient(135deg,#6366f1,#4f46e5);color:#fff;font-weight:850;cursor:pointer;box-shadow:0 12px 30px rgba(79,70,229,.22)}.auth-primary:disabled{opacity:.6}.auth-error{background:#3f1518;color:#fecaca;border:1px solid #7f1d1d;border-radius:11px;padding:10px;font-size:12px}.auth-divider{display:flex;align-items:center;gap:10px;color:#475569;margin:22px 0}.auth-divider:before,.auth-divider:after{content:"";height:1px;background:#243047;flex:1}.auth-divider span{font-size:11px}.auth-footer{text-align:center;color:#94a3b8;font-size:13px}.auth-footer a{color:#a5b4fc;font-weight:800;text-decoration:none}@media(max-width:520px){.auth-card{padding:23px}.auth-heading h1{font-size:26px}}
`;

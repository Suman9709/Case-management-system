import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BriefcaseBusiness, ShieldCheck, ArrowRight } from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";

export default function LoginPage() {
  const [username, setUsername] = useState(""); const [password, setPassword] = useState("");
  const client = useQueryClient(); const navigate = useNavigate();
  const profile = useQuery({ queryKey: ["profile"], queryFn: api.profile, retry: false });
  const login = useMutation({ mutationFn: () => api.login(username, password), onSuccess: ({ user }) => { client.setQueryData(["profile"], user); navigate("/dashboard"); } });
  if (profile.isSuccess) return <Navigate to="/dashboard" replace />;
  return <main className="login-page"><section className="login-card"><aside className="login-aside"><div className="brand"><span className="brand-icon"><BriefcaseBusiness size={20}/></span><span className="brand-wordmark"><strong>LEXORA</strong><small>BY VELQO</small></span></div><div><p className="eyebrow">CASE MANAGEMENT, MADE CLEAR</p><h1>Your legal work, in one calm workspace.</h1><p className="muted-light">Keep case records, hearing dates and documents organized with your team.</p></div><p className="muted-light"><ShieldCheck size={16}/> Secure team access</p></aside><form className="login-form" onSubmit={(event) => { event.preventDefault(); login.mutate(); }}><div><p className="eyebrow">WELCOME BACK</p><h2>Sign in to your account</h2><p className="muted">Enter your account details to continue.</p></div><label className="form-field">Username<input autoComplete="username" required value={username} onChange={(event) => setUsername(event.target.value)}/></label><label className="form-field">Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)}/></label>{login.isError && <div className="error-banner">{login.error.message}</div>}<button className="button primary login-submit" disabled={login.isPending}>{login.isPending ? "Signing in…" : "Sign in"}<ArrowRight size={17}/></button><p className="muted small">Having trouble signing in? Contact your system administrator.</p></form></section></main>;
}

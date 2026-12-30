import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import {
  Bot, Mic, MicOff, MonitorUp, MonitorStop, Send, Volume2,
  FileText, Ticket, BarChart3, ShieldCheck, ChevronDown, Sparkles,
  LogOut, MessageSquare, CircleHelp, X
} from "lucide-react";
import "./styles.css";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const departments = ["Procurement", "Finance", "HR", "Administration", "IT"];

function findSources(message, department, documents) {
  const terms = new Set(String(message).toLowerCase().match(/[a-z0-9]+/g)?.filter((word) => word.length > 2) || []);
  if (!terms.size) return [];
  return documents
    .filter((doc) => department === "All" || doc.department === department)
    .map((doc) => {
      const text = `${doc.title} ${doc.department} ${doc.section || ""} ${doc.summary}`.toLowerCase();
      const hits = [...terms].filter((term) => text.includes(term)).length;
      return { ...doc, score: hits / Math.sqrt(terms.size * Math.max(1, text.split(/\s+/).length)) };
    })
    .filter((doc) => doc.score > 0.012)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
}

function Avatar({ state }) {
  return (
    <div className={`avatar ${state.toLowerCase()}`}>
      <div className="avatar-core"><Bot size={34}/></div>
      <span>{state}</span>
    </div>
  );
}

function SourceCard({ source }) {
  return (
    <div className="source-card">
      <div className="source-icon"><FileText size={18}/></div>
      <div>
        <strong>{source.title}</strong>
        <div>{source.authority} · Updated {source.updated_as_of || "date not listed"}</div>
        <a href={source.source_url} target="_blank" rel="noreferrer">Open official source ↗</a>
      </div>
    </div>
  );
}

function AuthGate({ busy, error, message, onSubmit, mode, setMode }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return <main className="auth-shell"><section className="auth-card">
    <div className="brand-mark auth-mark"><Bot size={25}/></div>
    <div className="eyebrow">SAHAYAKAI · OFFICIAL SOURCE SEARCH</div>
    <h1>{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
    <p>Sign in to save helpdesk requests and keep your account data private.</p>
    <form onSubmit={(event) => { event.preventDefault(); onSubmit(email, password); }}>
      <label>Email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)}/></label>
      <label>Password<input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)}/></label>
      {error && <div className="auth-error" role="alert">{error}</div>}
      {message && <div className="auth-message" role="status">{message}</div>}
      <button className="primary full" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}</button>
    </form>
    <button className="auth-switch" onClick={() => setMode(mode === "signup" ? "signin" : "signup")}>
      {mode === "signup" ? "Already have an account? Sign in" : "New here? Create an account"}
    </button>
    <small className="auth-note">SahayakAI searches public Indian government sources. It does not send requests to a government helpdesk.</small>
  </section></main>;
}

function PortalMock({ onAsk }) {
  return (
    <div className="portal">
      <div className="browser-bar"><span className="dot red"/><span className="dot yellow"/><span className="dot green"/>
        <span className="url">https://demo-government-portal.local/procurement</span>
      </div>
      <div className="portal-body">
        <aside>
          <h4>Gov Portal</h4>
          {["Dashboard","New Request","Documents","Approval","Reports"].map((x,i)=>
            <div key={x} className={`nav-item ${i===1?"active":""}`}>{x}</div>
          )}
        </aside>
        <main>
          <div className="portal-title">Create Procurement Request</div>
          {[
            ["Procurement Type","Goods"],
            ["Estimated Value","₹ 2,50,000"],
            ["Required Document","Approval Letter"]
          ].map(([a,b])=>
            <div className="field" key={a}><label>{a}</label><div>{b}</div></div>
          )}
          <button className="continue">Continue</button>
        </main>
      </div>
      <div className="screen-ai">
        <div className="mini-avatar"><Bot size={22}/></div>
        <div>
          <strong>SahayakAI</strong>
          <p>Screen-aware assistance</p>
          <div className="ai-tip">
            <b>Current context:</b> Basic Details<br/>
            <b>Suggested:</b> Verify the required document before continuing.
          </div>
          <button className="ask-screen" onClick={onAsk}>What should I do here?</button>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [department, setDepartment] = useState("Procurement");
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState("signin");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [officialDocs, setOfficialDocs] = useState([]);
  const [docsError, setDocsError] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hello! I'm SahayakAI. Ask about a central government procedure and I’ll search the official-source index and show the source link and update date.",
      sources: []
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [voice, setVoice] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [screenVisible, setScreenVisible] = useState(false);
  const [avatarState, setAvatarState] = useState("IDLE");
  const [page, setPage] = useState("assistant");
  const [ticket, setTicket] = useState(null);
  const [showTicket, setShowTicket] = useState(false);
  const [analytics, setAnalytics] = useState(null);
  const [ticketError, setTicketError] = useState("");
  const recognitionRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    if (!supabase) { setAuthLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    supabase.from("sahayak_documents").select("id,title,department,authority,source_url,issued_on,updated_as_of,section,summary")
      .order("updated_as_of", { ascending: false })
      .then(({ data, error }) => {
        if (error) setDocsError("Official sources could not be loaded. Please retry after refreshing.");
        else setOfficialDocs(data || []);
      });
  }, [session]);

  const authenticate = async (email, password) => {
    if (!supabase) return;
    setAuthBusy(true); setAuthError(""); setAuthMessage("");
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
      : await supabase.auth.signInWithPassword({ email, password });
    setAuthBusy(false);
    if (result.error) setAuthError(result.error.message);
    else if (authMode === "signup" && !result.data.session) setAuthMessage("Check your inbox to confirm the email address, then sign in.");
  };

  useEffect(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    return () => streamRef.current?.getTracks().forEach(t => t.stop());
  }, []);

  const speak = (text) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.98;
    utter.onstart = () => { setSpeaking(true); setAvatarState("SPEAKING"); };
    utter.onend = () => { setSpeaking(false); setAvatarState("IDLE"); };
    window.speechSynthesis.speak(utter);
  };

  const send = async (message = input) => {
    const clean = message.trim();
    if (!clean || loading) return;
    setInput("");
    setMessages(m => [...m, { role: "user", content: clean }]);
    setLoading(true);
    setAvatarState("THINKING");
    try {
      const sources = findSources(clean, department, officialDocs);
      const content = sources.length
        ? `I found an official source that may help. ${sources[0].summary} Check the linked source for the exact rule and any newer instructions before acting. This search tool does not replace advice from your department’s competent authority.`
        : `I couldn't find a sufficiently relevant official source in the current index for ${department}. Try a more specific rule or document name, or verify it with your department’s competent authority.`;
      const data = { id: crypto.randomUUID(), role: "assistant", content, sources, created_at: new Date().toISOString() };
      const count = Number(localStorage.getItem("sahayakai-query-count") || 0) + 1;
      localStorage.setItem("sahayakai-query-count", String(count));
      setMessages(m => [...m, data]);
      speak(data.content);
    } catch {
      const fallback = { role: "assistant", content: docsError || "The official source index is unavailable. Please try again in a moment.", sources: [] };
      setMessages(m => [...m, fallback]);
      setAvatarState("IDLE");
    } finally {
      setLoading(false);
    }
  };

  const toggleVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      alert("Speech recognition is not supported in this browser. Try Chrome or Edge.");
      return;
    }
    if (voice) {
      recognitionRef.current?.stop();
      setVoice(false);
      setAvatarState("IDLE");
      return;
    }
    const recognition = new SR();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.onstart = () => { setVoice(true); setAvatarState("LISTENING"); };
    recognition.onresult = (e) => {
      const text = e.results[0][0].transcript;
      setVoice(false);
      send(text);
    };
    recognition.onerror = () => { setVoice(false); setAvatarState("IDLE"); };
    recognition.onend = () => setVoice(false);
    recognitionRef.current = recognition;
    recognition.start();
  };

  const toggleScreen = async () => {
    if (screenSharing) {
      streamRef.current?.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      setScreenSharing(false);
      setScreenVisible(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      streamRef.current = stream;
      setScreenSharing(true);
      setScreenVisible(true);
      stream.getVideoTracks()[0].onended = () => {
        setScreenSharing(false);
        setScreenVisible(false);
      };
    } catch {
      alert("Screen sharing was cancelled or is not available.");
    }
  };

  const screenAnswer = () => {
    const content = "This is an illustrative procurement portal preview. Automatic screenshot analysis is not connected yet, so I can’t inspect a real government portal screen. For real guidance, ask a question in Assistant and review the linked official source.";
    setMessages(m => [...m, {role:"assistant", content, sources:[]}]);
    speak(content);
  };

  const createTicket = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setTicketError("");
    try {
      const { data, error } = await supabase.from("sahayak_tickets").insert({
        user_id: session.user.id,
        department,
        question: String(fd.get("question") || "").trim(),
        priority: fd.get("priority"),
        details: String(fd.get("details") || "").trim()
      }).select("id,department,question,priority,details,status,created_at").single();
      if (error) throw error;
      const count = Number(localStorage.getItem("sahayakai-ticket-count") || 0) + 1;
      localStorage.setItem("sahayakai-ticket-count", String(count));
      setTicket(data);
      setShowTicket(false);
    } catch {
      setTicketError("The helpdesk service is unavailable. Please try again.");
    }
  };

  const loadAnalytics = async () => {
    try {
      const [{ count: documentCount, error: docError }, { data: tickets, error: ticketFetchError }] = await Promise.all([
        supabase.from("sahayak_documents").select("id", { count: "exact", head: true }),
        supabase.from("sahayak_tickets").select("id,status").eq("user_id", session.user.id)
      ]);
      if (docError || ticketFetchError) throw docError || ticketFetchError;
      const openTickets = (tickets || []).filter((item) => item.status !== "RESOLVED").length;
      const resolvedTickets = (tickets || []).length - openTickets;
      setAnalytics({
        total_documents: documentCount || 0,
        total_queries: Number(localStorage.getItem("sahayakai-query-count") || 0),
        open_tickets: openTickets,
        resolved_queries: resolvedTickets
      });
    } catch {
      setAnalytics({
        total_documents: officialDocs.length,
        total_queries: Number(localStorage.getItem("sahayakai-query-count") || 0),
        open_tickets: 0,
        resolved_queries: 0
      });
    }
    setPage("admin");
  };

  if (!supabase) return <main className="auth-shell"><section className="auth-card"><div className="brand-mark auth-mark"><Bot size={25}/></div><h1>Setup required</h1><p>Configure the Supabase URL and publishable key in the Vercel project environment, then redeploy this app.</p></section></main>;
  if (authLoading) return <main className="auth-shell"><section className="auth-card"><h1>Loading SahayakAI…</h1></section></main>;
  if (!session) return <AuthGate busy={authBusy} error={authError} message={authMessage} onSubmit={authenticate} mode={authMode} setMode={(mode) => { setAuthMode(mode); setAuthError(""); setAuthMessage(""); }} />;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><div className="brand-mark"><Bot size={25}/></div><div><b>SahayakAI</b><span>Government Employee Helpdesk</span></div></div>
        <div className="top-actions">
          <div className="department"><span>Department</span><select value={department} onChange={e=>setDepartment(e.target.value)}>{departments.map(d=><option key={d}>{d}</option>)}</select><ChevronDown size={15}/></div>
          <button className="icon-button" onClick={loadAnalytics} title="Admin"><BarChart3 size={18}/></button>
          <button className="profile" title="Sign out" onClick={() => supabase.auth.signOut()}><LogOut size={16}/></button>
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <button className={page==="assistant"?"side active":"side"} onClick={()=>setPage("assistant")}><MessageSquare size={18}/> Assistant</button>
          <button className={page==="screen"?"side active":"side"} onClick={()=>setPage("screen")}><MonitorUp size={18}/> Screen Assist</button>
          <button className={page==="tickets"?"side active":"side"} onClick={()=>setPage("tickets")}><Ticket size={18}/> Helpdesk</button>
          <div className="side-spacer"/>
          <div className="security"><ShieldCheck size={17}/><div><b>Account protected</b><span>Requests use owner-only access.</span></div></div>
        </aside>

        <main className="content">
          {docsError && <div className="form-error" role="alert">{docsError}</div>}
          {page==="assistant" && (
            <>
              <div className="hero">
                <div><div className="eyebrow">OFFICIAL SOURCE SEARCH · SIH1407</div><h1>How can I help you today?</h1><p>Search central government procedure sources and open the official document before acting.</p></div>
                <Avatar state={avatarState}/>
              </div>

              <div className="quick-actions">
                <button className={`action voice-action ${voice?"active":""}`} onClick={toggleVoice}><Mic size={22}/><span><b>{voice?"Listening…":"Talk to SahayakAI"}</b><small>Natural voice conversation</small></span></button>
                <button className="action" onClick={toggleScreen}>{screenSharing?<MonitorStop size={22}/>:<MonitorUp size={22}/>}<span><b>{screenSharing?"Stop Screen Sharing":"Share Screen"}</b><small>Preview only; no automatic screen analysis</small></span></button>
                <button className="action" onClick={()=>setInput("I need help submitting a procurement request.")}><CircleHelp size={22}/><span><b>Ask a Question</b><small>{officialDocs.length} official source entries</small></span></button>
              </div>

              <div className="assistant-grid">
                <section className="chat-card">
                  <div className="card-header"><div><b>Conversation</b><span>Department: {department}</span></div><div className="live-dot">● Live</div></div>
                  <div className="messages">
                    {messages.map((m,i)=><div className={`message-row ${m.role}`} key={i}><div className="message-avatar">{m.role==="assistant"?<Bot size={17}/>:<span>PG</span>}</div><div className="message"><div className="message-text">{m.content}</div>{m.sources?.map((s,j)=><SourceCard source={s} key={j}/>)}</div></div>)}
                    {loading && <div className="typing"><span/> <span/> <span/> SahayakAI is thinking…</div>}
                  </div>
                  <div className="composer">
                    <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Ask SahayakAI about a government procedure…" />
                    <button className={voice?"mic active":"mic"} onClick={toggleVoice}>{voice?<MicOff size={19}/>:<Mic size={19}/>}</button>
                    <button className="send" onClick={()=>send()}><Send size={18}/></button>
                  </div>
                </section>

                <section className="assistant-panel">
                  <div className="panel-title"><span>Source assistant</span><span className="status">● Ready</span></div>
                  <Avatar state={avatarState}/>
                  <p className="assistant-caption">"I search the official-source index and show you the source. Screen interpretation is not connected."</p>
                  {screenSharing && <div className="screen-status"><span/> Screen sharing active</div>}
                  <button className="ticket-button" onClick={()=>setShowTicket(true)}><Ticket size={17}/> Raise Helpdesk Request</button>
                </section>
              </div>
            </>
          )}

          {page==="screen" && (
            <div>
              <div className="page-heading"><div><div className="eyebrow">ILLUSTRATIVE PREVIEW</div><h2>Government Portal Guidance</h2><p>Screen sharing is user-controlled. Automatic screenshot interpretation is not connected; the portal below is a sample.</p></div><button className="primary" onClick={toggleScreen}>{screenSharing?<MonitorStop/>:<MonitorUp/>}{screenSharing?"Stop Sharing":"Share Screen"}</button></div>
              {screenVisible ? <PortalMock onAsk={screenAnswer}/> :
                <div className="empty-state"><MonitorUp size={44}/><h3>Open the sample portal</h3><p>The sample is illustrative only. Screen sharing here does not send screenshots to a model or inspect a real portal.</p><button className="primary" onClick={()=>setScreenVisible(true)}>Open Sample Portal</button></div>}
            </div>
          )}

          {page==="tickets" && (
            <div className="page-heading"><div><div className="eyebrow">ACCOUNT-SAVED REQUEST</div><h2>Helpdesk Request</h2><p>Save a request to your private SahayakAI account. It is not sent to a government department.</p></div><button className="primary" onClick={()=>setShowTicket(true)}><Ticket/> Raise Request</button>
              {ticket && <div className="success-card"><ShieldCheck/><div><b>Request saved: {ticket.id.slice(0, 8).toUpperCase()}</b><span>Private to your account · Department: {ticket.department}</span></div></div>}
            </div>
          )}

          {page==="admin" && (
            <div>
              <div className="page-heading"><div><div className="eyebrow">YOUR ACCOUNT</div><h2>Source Index & Request Activity</h2><p>Request counts are scoped to your signed-in account; query counts stay in this browser.</p></div><button className="primary" onClick={loadAnalytics}>Refresh</button></div>
              <div className="stats">{[
                ["Official sources", analytics?.total_documents ?? officialDocs.length, FileText],
                ["Queries", analytics?.total_queries ?? 0, MessageSquare],
                ["Resolved requests", analytics?.resolved_queries ?? 0, ShieldCheck],
                ["Open requests", analytics?.open_tickets ?? 0, Ticket]
              ].map(([t,n,I])=><div className="stat" key={t}><I/><span>{t}</span><b>{n}</b></div>)}</div>
              <div className="admin-card"><h3>Official government source index</h3>{officialDocs.map((doc)=><div className="doc-row" key={doc.id}><FileText size={18}/><span><a href={doc.source_url} target="_blank" rel="noreferrer">{doc.title}</a><small>{doc.authority} · updated {doc.updated_as_of || "not listed"}</small></span><em>{doc.department}</em></div>)}</div>
            </div>
          )}
        </main>
      </div>

      {showTicket && <div className="modal-backdrop" onClick={()=>setShowTicket(false)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><h3>Raise Helpdesk Request</h3><button onClick={()=>setShowTicket(false)}><X/></button></div>
        <form onSubmit={createTicket}>
          <label>Department<select value={department} disabled><option>{department}</option></select></label>
          <label>Question<textarea name="question" required defaultValue={input || "I need further assistance with this government procedure."}/></label>
          <label>Priority<select name="priority"><option>Low</option><option selected>Medium</option><option>High</option></select></label>
          <label>Additional details<textarea name="details" placeholder="Optional context…"/></label>
          {ticketError && <p className="form-error" role="alert">{ticketError}</p>}
          <button className="primary full" type="submit"><Send size={17}/> Create Request</button>
        </form>
      </div></div>}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);

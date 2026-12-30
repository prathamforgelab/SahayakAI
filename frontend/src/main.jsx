import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Bot, Mic, MicOff, MonitorUp, MonitorStop, Send, Volume2,
  FileText, Ticket, BarChart3, ShieldCheck, ChevronDown, Sparkles,
  LogOut, MessageSquare, CircleHelp, X
} from "lucide-react";
import "./styles.css";

const API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const departments = ["Procurement", "Finance", "HR", "Administration", "IT"];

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
        <div>{source.department} · Section {source.section} · Page {source.page}</div>
        <small>{source.status} · Retrieval score {source.score}</small>
      </div>
    </div>
  );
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
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hello! I'm SahayakAI. I can help you find procedures, explain demo documents, talk with you by voice, and guide you on a government portal.",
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
      const res = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({ message: clean, department })
      });
      if (!res.ok) throw new Error("The assistant request could not be completed.");
      const data = await res.json();
      const count = Number(localStorage.getItem("sahayakai-query-count") || 0) + 1;
      localStorage.setItem("sahayakai-query-count", String(count));
      setMessages(m => [...m, data]);
      speak(data.content);
    } catch {
      const fallback = {
        role: "assistant",
        content: "The helpdesk service is unavailable right now. Please try again in a moment.",
        sources: []
      };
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
    const content = "You are currently on the Basic Details section of the demo procurement portal. Select or verify the Procurement Type, check the required supporting document, and then continue. This guidance is based on the demo Procurement SOP.";
    setMessages(m => [...m, {role:"assistant", content, sources:[{
      title:"Procurement SOP — DEMO", department:"Procurement", section:"4.2", page:4, status:"DEMO / SAMPLE", score:1
    }]}]);
    speak(content);
  };

  const createTicket = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setTicketError("");
    try {
      const res = await fetch(`${API}/api/tickets`, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({
          department,
          question: fd.get("question"),
          priority: fd.get("priority"),
          details: fd.get("details")
        })
      });
      if (!res.ok) throw new Error("Request could not be created.");
      const data = await res.json();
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
      const res = await fetch(`${API}/api/analytics`);
      if (!res.ok) throw new Error("Analytics are unavailable.");
      const data = await res.json();
      setAnalytics({
        ...data,
        total_queries: Number(localStorage.getItem("sahayakai-query-count") || 0),
        open_tickets: Number(localStorage.getItem("sahayakai-ticket-count") || 0),
        resolved_queries: Math.max(0, Number(localStorage.getItem("sahayakai-query-count") || 0) - Number(localStorage.getItem("sahayakai-ticket-count") || 0))
      });
    } catch {
      setAnalytics({
        total_documents: 4,
        total_queries: Number(localStorage.getItem("sahayakai-query-count") || 0),
        open_tickets: Number(localStorage.getItem("sahayakai-ticket-count") || 0),
        resolved_queries: 0
      });
    }
    setPage("admin");
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><div className="brand-mark"><Bot size={25}/></div><div><b>SahayakAI</b><span>Government Employee Helpdesk</span></div></div>
        <div className="top-actions">
          <div className="department"><span>Department</span><select value={department} onChange={e=>setDepartment(e.target.value)}>{departments.map(d=><option key={d}>{d}</option>)}</select><ChevronDown size={15}/></div>
          <button className="icon-button" onClick={loadAnalytics} title="Admin"><BarChart3 size={18}/></button>
          <button className="profile">PG</button>
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <button className={page==="assistant"?"side active":"side"} onClick={()=>setPage("assistant")}><MessageSquare size={18}/> Assistant</button>
          <button className={page==="screen"?"side active":"side"} onClick={()=>setPage("screen")}><MonitorUp size={18}/> Screen Assist</button>
          <button className={page==="tickets"?"side active":"side"} onClick={()=>setPage("tickets")}><Ticket size={18}/> Helpdesk</button>
          <div className="side-spacer"/>
          <div className="security"><ShieldCheck size={17}/><div><b>Demo privacy</b><span>Screen sharing is user-controlled.</span></div></div>
        </aside>

        <main className="content">
          {page==="assistant" && (
            <>
              <div className="hero">
                <div><div className="eyebrow">SMART AUTOMATION · SIH1407</div><h1>How can I help you today?</h1><p>Ask about procedures, rules or workflows — or show me where you're stuck.</p></div>
                <Avatar state={avatarState}/>
              </div>

              <div className="quick-actions">
                <button className={`action voice-action ${voice?"active":""}`} onClick={toggleVoice}><Mic size={22}/><span><b>{voice?"Listening…":"Talk to SahayakAI"}</b><small>Natural voice conversation</small></span></button>
                <button className="action" onClick={toggleScreen}>{screenSharing?<MonitorStop size={22}/>:<MonitorUp size={22}/>}<span><b>{screenSharing?"Stop Screen Sharing":"Share Screen"}</b><small>Context-aware portal guidance</small></span></button>
                <button className="action" onClick={()=>setInput("I need help submitting a procurement request.")}><CircleHelp size={22}/><span><b>Ask a Question</b><small>Verified demo knowledge</small></span></button>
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
                  <div className="panel-title"><span>AI Assistant</span><span className="status">● Ready</span></div>
                  <Avatar state={avatarState}/>
                  <p className="assistant-caption">"Ask me a question, talk to me, or share your screen for contextual help."</p>
                  {screenSharing && <div className="screen-status"><span/> Screen sharing active</div>}
                  <button className="ticket-button" onClick={()=>setShowTicket(true)}><Ticket size={17}/> Raise Helpdesk Request</button>
                </section>
              </div>
            </>
          )}

          {page==="screen" && (
            <div>
              <div className="page-heading"><div><div className="eyebrow">CONTEXTUAL ASSISTANCE</div><h2>Screen-Aware Government Portal Guidance</h2><p>Screen sharing is explicit and user-controlled. The demo below simulates a procurement portal.</p></div><button className="primary" onClick={toggleScreen}>{screenSharing?<MonitorStop/>:<MonitorUp/>}{screenSharing?"Stop Sharing":"Share Screen"}</button></div>
              {screenVisible ? <PortalMock onAsk={screenAnswer}/> :
                <div className="empty-state"><MonitorUp size={44}/><h3>Share your screen to begin</h3><p>In the demo, this page also provides a simulated portal so the SIH flow can be shown without accessing a real government website.</p><button className="primary" onClick={()=>setScreenVisible(true)}>Open Demo Portal</button></div>}
            </div>
          )}

          {page==="tickets" && (
            <div className="page-heading"><div><div className="eyebrow">HUMAN-IN-THE-LOOP</div><h2>Helpdesk Escalation</h2><p>Create a demo request when the sample knowledge base cannot help. Requests are not sent to a real department.</p></div><button className="primary" onClick={()=>setShowTicket(true)}><Ticket/> Raise Request</button>
              {ticket && <div className="success-card"><ShieldCheck/><div><b>Demo request created: {ticket.id}</b><span>Not sent to a real helpdesk · Department: {ticket.department}</span></div></div>}
            </div>
          )}

          {page==="admin" && (
            <div>
              <div className="page-heading"><div><div className="eyebrow">ADMIN DEMO</div><h2>Knowledge & Helpdesk Overview</h2><p>Prototype metrics for the SIH demonstration.</p></div><button className="primary" onClick={loadAnalytics}>Refresh</button></div>
              <div className="stats">{[
                ["Documents", analytics?.total_documents ?? 4, FileText],
                ["Queries", analytics?.total_queries ?? 0, MessageSquare],
                ["Resolved", analytics?.resolved_queries ?? 0, ShieldCheck],
                ["Open Tickets", analytics?.open_tickets ?? 0, Ticket]
              ].map(([t,n,I])=><div className="stat" key={t}><I/><span>{t}</span><b>{n}</b></div>)}</div>
              <div className="admin-card"><h3>Knowledge Base</h3>{["Procurement SOP — DEMO","Finance Approval Guide — DEMO","HR Procedure Guide — DEMO","Administrative Process Guide — DEMO"].map(x=><div className="doc-row" key={x}><FileText size={18}/><span>{x}</span><em>DEMO / SAMPLE</em></div>)}</div>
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


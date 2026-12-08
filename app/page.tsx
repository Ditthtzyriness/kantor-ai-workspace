 "use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Activity, ArrowDown, ArrowRight, ArrowUpRight, BriefcaseBusiness, Check, CheckCircle2, ChevronDown, ChevronRight, Clock3, Command, Download, FileJson, FileText, LayoutDashboard, LoaderCircle, Menu, MessageSquare, Plus, Radio, Send, Settings, ShieldCheck, Sparkles, Trash2, Users, X, Zap } from "lucide-react";
import { agents, demoResponses, type Agent, type AgentStatus } from "@/lib/agents";

type Provider = "openai" | "openrouter" | "gemini" | "groq";
type Message = { id: string; role: "user" | "agent"; agentId?: string; content: string; timestamp: number };
type Task = { id: string; title: string; prompt: string; status: "running" | "done" | "error"; createdAt: number; results: Record<string, string> };
type Config = { provider: Provider; apiKey: string; model: string };
type Log = { id: string; text: string; time: number; type: "info" | "success" | "error" };
const STORE = { config: "kantor-ai-config-v2", messages: "kantor-ai-messages-v2", tasks: "kantor-ai-tasks-v2" };
const initialConfig: Config = { provider: "openai", apiKey: "", model: "" };
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
const clock = (time: number) => new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit" }).format(time);
function readStore<T>(key: string, fallback: T): T {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; }
  catch { return fallback; }
}
function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = filename; document.body.appendChild(anchor); anchor.click(); anchor.remove();
  URL.revokeObjectURL(url);
}
function MarkdownText({ content }: { content: string }) {
  return <div className="markdown-content">{content.split("\n").map((line, index) => {
    const value = line.trim();
    if (!value) return <div className="md-space" key={index} />;
    if (value.startsWith("### ")) return <h4 key={index}>{value.slice(4)}</h4>;
    if (value.startsWith("## ")) return <h3 key={index}>{value.slice(3)}</h3>;
    if (value.startsWith("# ")) return <h2 key={index}>{value.slice(2)}</h2>;
    if (/^[-*] /.test(value)) return <div className="md-list" key={index}><span>•</span><span>{value.slice(2)}</span></div>;
    if (/^\d+\. /.test(value)) return <div className="md-list" key={index}><span>{value.match(/^\d+/)?.[0]}.</span><span>{value.replace(/^\d+\. /, "")}</span></div>;
    if (value === "---") return <hr key={index} />;
    return <p key={index}>{value.split(/(\*\*.*?\*\*)/g).map((part, i) => part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <span key={i}>{part}</span>)}</p>;
  })}</div>;
}
export default function Home() {
  const [nav, setNav] = useState("workspace");
  const [selectedAgent, setSelectedAgent] = useState("ceo");
  const [config, setConfig] = useState<Config>(initialConfig);
  const [messages, setMessages] = useState<Message[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [statuses, setStatuses] = useState<Record<string, AgentStatus>>({});
  const [logs, setLogs] = useState<Log[]>([]);
  const [prompt, setPrompt] = useState("");
  const [brief, setBrief] = useState("");
  const [pipelineMode, setPipelineMode] = useState<"parallel" | "sequential">("parallel");
  const [running, setRunning] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pipelineOpen, setPipelineOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [showActivity, setShowActivity] = useState(true);
  const [ready, setReady] = useState(false);
  const [search, setSearch] = useState("");
  const [showKey, setShowKey] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setConfig(readStore(STORE.config, initialConfig));
    setMessages(readStore(STORE.messages, []));
    setTasks(readStore(STORE.tasks, []));
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(STORE.config, JSON.stringify(config)); }, [config, ready]);
  useEffect(() => { if (ready) { localStorage.setItem(STORE.messages, JSON.stringify(messages)); bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); } }, [messages, ready]);
  useEffect(() => { if (ready) localStorage.setItem(STORE.tasks, JSON.stringify(tasks)); }, [tasks, ready]);

  const addLog = useCallback((text: string, type: Log["type"] = "info") => {
    setLogs(previous => [{ id: uid(), text, time: Date.now(), type }, ...previous].slice(0, 60));
  }, []);
  const setAgentStatus = (id: string, value: AgentStatus) => setStatuses(previous => ({ ...previous, [id]: value }));

  const callAgent = async (agent: Agent, instruction: string, context = ""): Promise<string> => {
    if (!config.apiKey.trim()) {
      await new Promise(resolve => setTimeout(resolve, 650 + Math.random() * 650));
      return demoResponses[agent.id] || "Simulasi analisis selesai.";
    }
    const response = await fetch("/api/agent", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: config.provider, apiKey: config.apiKey, model: config.model,
        system: `${agent.instruction}\n\nKamu bekerja di Kantor AI Workspace. Jawab dalam Bahasa Indonesia kecuali diminta lain. Gunakan Markdown yang rapi dan rekomendasi praktis. Jangan mengklaim telah melakukan tindakan nyata.`,
        prompt: `${instruction}\n\n${context ? `Konteks dari divisi lain:\n${context}` : ""}`
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request AI gagal.");
    return String(data.content || "");
  };

  const sendMessage = async () => {
    const value = prompt.trim();
    if (!value || running) return;
    const agent = agents.find(item => item.id === selectedAgent) || agents[0];
    setPrompt("");
    setMessages(previous => [...previous, { id: uid(), role: "user", content: value, timestamp: Date.now() }]);
    setRunning(true); setAgentStatus(agent.id, "thinking"); addLog(`${agent.name} menerima instruksi.`);
    try {
      setAgentStatus(agent.id, "working");
      const result = await callAgent(agent, value);
      setMessages(previous => [...previous, { id: uid(), role: "agent", agentId: agent.id, content: result, timestamp: Date.now() }]);
      setAgentStatus(agent.id, "done"); addLog(`${agent.name} menyelesaikan respons.`, "success");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Terjadi kesalahan.";
      setMessages(previous => [...previous, { id: uid(), role: "agent", agentId: agent.id, content: `**Terjadi kesalahan:** ${message}`, timestamp: Date.now() }]);
      setAgentStatus(agent.id, "error"); addLog(`${agent.name}: ${message}`, "error");
    } finally { setRunning(false); }
  };

  const runPipeline = async () => {
    const value = brief.trim();
    if (!value || running) return;
    setPipelineOpen(false); setBrief(""); setRunning(true);
    const taskId = uid();
    const task: Task = { id: taskId, title: value.slice(0, 72), prompt: value, status: "running", createdAt: Date.now(), results: {} };
    setTasks(previous => [task, ...previous]);
    setMessages(previous => [...previous, { id: uid(), role: "user", content: `**PROJECT PIPELINE**\n\n${value}`, timestamp: Date.now() }]);
    addLog(`Pipeline dimulai: ${task.title}`);
    const results: Record<string, string> = {};
    const execute = async (agent: Agent) => {
      setAgentStatus(agent.id, "thinking"); addLog(`${agent.name} sedang menganalisis brief.`);
      setAgentStatus(agent.id, "working");
      const context = Object.entries(results).map(([id, content]) => `${agents.find(item => item.id === id)?.role || id}:\n${content}`).join("\n\n");
      const result = await callAgent(agent, `Brief proyek:\n${value}\n\nTanggung jawab divisi: ${agent.instruction}\nBuat deliverable spesifik dan dapat ditindaklanjuti.`, context);
      results[agent.id] = result;
      setTasks(previous => previous.map(item => item.id === taskId ? { ...item, results: { ...results } } : item));
      setMessages(previous => [...previous, { id: uid(), role: "agent", agentId: agent.id, content: result, timestamp: Date.now() }]);
      setAgentStatus(agent.id, "done"); addLog(`${agent.name} menyelesaikan deliverable.`, "success");
    };
    let failures = 0;
    try {
      if (pipelineMode === "parallel") {
        const outcomes = await Promise.allSettled(agents.map(execute));
        outcomes.forEach((outcome, index) => {
          if (outcome.status === "rejected") {
            failures++;
            const message = outcome.reason instanceof Error ? outcome.reason.message : "Proses gagal.";
            setAgentStatus(agents[index].id, "error"); addLog(`${agents[index].name}: ${message}`, "error");
          }
        });
      } else {
        for (const agent of agents) {
          try { await execute(agent); }
          catch (cause) {
            failures++; setAgentStatus(agent.id, "error");
            addLog(`${agent.name}: ${cause instanceof Error ? cause.message : "Proses gagal."}`, "error");
          }
        }
      }
      const successful = Object.keys(results).length;
      setTasks(previous => previous.map(item => item.id === taskId ? { ...item, status: successful ? "done" : "error", results: { ...results } } : item));
      addLog(`Pipeline selesai: ${successful}/6 agen berhasil${failures ? `, ${failures} gagal` : ""}.`, successful ? "success" : "error");
    } finally { setRunning(false); }
  };

  const exportTask = (task: Task, format: "md" | "json") => {
    const content = format === "json" ? JSON.stringify(task, null, 2) :
      `# ${task.title}\n\nTanggal: ${new Date(task.createdAt).toLocaleString("id-ID")}\n\nStatus: ${task.status}\n\n## Project brief\n${task.prompt}\n\n${agents.map(agent => `## ${agent.role}\n\n${task.results[agent.id] || "Belum ada hasil."}`).join("\n\n---\n\n")}`;
    downloadFile(`kantor-ai-${task.id}.${format}`, content, format === "json" ? "application/json" : "text/markdown");
    addLog(`Export ${format.toUpperCase()} berhasil.`, "success");
  };
  const exportAll = (format: "md" | "json") => {
    const content = format === "json" ? JSON.stringify({ exportedAt: new Date().toISOString(), messages, tasks }, null, 2) :
      tasks.map(task => `# ${task.title}\n\n${agents.map(agent => `## ${agent.role}\n\n${task.results[agent.id] || "Belum ada hasil."}`).join("\n\n")}`).join("\n\n---\n\n");
    downloadFile(`kantor-ai-workspace.${format}`, content, format === "json" ? "application/json" : "text/markdown");
  };
  const clearHistory = () => {
    if (!window.confirm("Hapus seluruh riwayat percakapan dan proyek dari browser ini?")) return;
    setMessages([]); setTasks([]); addLog("Riwayat workspace dibersihkan.", "success");
  };

  const filteredAgents = useMemo(() => agents.filter(agent =>
    `${agent.name} ${agent.role} ${agent.department}`.toLowerCase().includes(search.toLowerCase())
  ), [search]);
  const activeAgent = agents.find(agent => agent.id === selectedAgent) || agents[0];
  const completed = tasks.filter(task => task.status === "done").length;
  const activeCount = Object.values(statuses).filter(value => value === "working" || value === "thinking").length;
  const navItems = [
    { id: "workspace", label: "Workspace", icon: LayoutDashboard },
    { id: "agents", label: "AI Team", icon: Users },
    { id: "projects", label: "Projects", icon: BriefcaseBusiness }
  ];

  return <main className="app-shell">
    {mobileNav && <button className="mobile-overlay" aria-label="Tutup navigasi" onClick={() => setMobileNav(false)} />}
    <aside className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileNav ? "mobile-open" : ""}`}>
      <div className="brand"><div className="brand-symbol"><Command size={20} /></div>
        {!collapsed && <div className="brand-copy"><strong>kantor<span>.ai</span></strong><small>INTELLIGENT WORKSPACE</small></div>}
        <button className="icon-button sidebar-collapse" onClick={() => setCollapsed(!collapsed)} aria-label="Toggle sidebar"><ChevronDown size={16} /></button>
      </div>
      <div className="workspace-switch"><div className="workspace-avatar">K</div>{!collapsed && <div className="workspace-copy"><strong>My Workspace</strong><small>Personal workspace</small></div>}{!collapsed && <ChevronDown size={15} />}</div>
      {!collapsed && <div className="nav-caption">WORKSPACE</div>}
      <nav className="main-nav">{navItems.map(item => {
        const Icon = item.icon;
        return <button key={item.id} className={`nav-item ${nav === item.id ? "active" : ""}`} onClick={() => { setNav(item.id); setMobileNav(false); }}>
          <Icon size={18} /><span>{collapsed ? "" : item.label}</span>{item.id === "projects" && tasks.length > 0 && !collapsed && <small className="nav-count">{tasks.length}</small>}
        </button>;
      })}</nav>
      {!collapsed && <div className="nav-caption team-caption">YOUR AI TEAM <span>06</span></div>}
      <div className="team-list">{agents.map(agent => <button key={agent.id} className={`team-member ${selectedAgent === agent.id && nav === "workspace" ? "selected" : ""}`} onClick={() => { setSelectedAgent(agent.id); setNav("workspace"); setMobileNav(false); }}>
        <div className="avatar" style={{ "--agent-color": agent.color } as React.CSSProperties}>{agent.initials}<span className={`presence ${statuses[agent.id] || "idle"}`} /></div>
        {!collapsed && <div className="member-info"><strong>{agent.name}</strong><small>{agent.role}</small></div>}
        {!collapsed && <span className={`mini-status ${statuses[agent.id] || "idle"}`} />}
      </button>)}</div>
      <div className="sidebar-bottom"><div className={`plan-card ${collapsed ? "compact" : ""}`}>
        {!collapsed ? <><div className="plan-icon"><Zap size={16} /></div><strong>Workspace Demo</strong><p>Hubungkan API milikmu untuk menggunakan AI provider secara langsung.</p><button onClick={() => setSettingsOpen(true)}>Configure AI <ArrowRight size={13} /></button></> :
          <button className="icon-button" onClick={() => setSettingsOpen(true)} aria-label="Settings"><Zap size={18} /></button>}
      </div><button className="nav-item settings-nav" onClick={() => setSettingsOpen(true)}><Settings size={18} />{!collapsed && "Settings"}</button>
      {!collapsed && <div className="sidebar-footer"><span className="online-dot" /> All systems operational <span>v2.0</span></div>}</div>
    </aside>

    <section className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu-button" onClick={() => setMobileNav(true)} aria-label="Buka navigasi"><Menu size={20} /></button>
        <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>{nav === "agents" ? "AI Team" : nav === "projects" ? "Projects" : "Overview"}</strong></div></div>
        <div className="topbar-actions"><div className={`connection-pill ${config.apiKey ? "connected" : ""}`}><span />{config.apiKey ? "API configured" : "Demo mode"}</div>
          <button className="icon-button" title="Settings" onClick={() => setSettingsOpen(true)}><Settings size={18} /></button><div className="user-avatar">K</div></div>
      </header>

      <div className="content-scroll">
        {nav === "workspace" && <>
          <section className="welcome-section"><div className="welcome-copy"><div className="eyebrow"><span /> YOUR AI-POWERED OFFICE</div>
            <h1>Good work starts<br />with <em>great minds.</em></h1><p>Your intelligent team is ready. Bring an idea, delegate the work, and build something remarkable.</p></div>
            <div className="welcome-art" aria-hidden="true"><div className="art-orbit orbit-a" /><div className="art-orbit orbit-b" /><div className="art-core"><Command size={34} /></div><i className="art-dot dot-a" /><i className="art-dot dot-b" /><i className="art-dot dot-c" /></div>
          </section>
          <section className="stats-grid">
            <div className="stat-card"><div className="stat-top"><span>AI SPECIALISTS</span><div className="stat-icon purple"><Users size={17} /></div></div><strong>06</strong><small>Dedicated AI departments</small></div>
            <div className="stat-card"><div className="stat-top"><span>PROJECTS COMPLETED</span><div className="stat-icon green"><CheckCircle2 size={17} /></div></div><strong>{String(completed).padStart(2, "0")}</strong><small>Successfully completed</small></div>
            <div className="stat-card"><div className="stat-top"><span>ACTIVE AGENTS</span><div className="stat-icon blue"><Activity size={17} /></div></div><strong>{String(activeCount).padStart(2, "0")}</strong><small>Currently processing</small></div>
            <div className="stat-card"><div className="stat-top"><span>WORKSPACE MODE</span><div className="stat-icon amber"><Radio size={17} /></div></div><strong className="mode-value">{config.apiKey ? "LIVE" : "DEMO"}</strong><small>{config.apiKey ? config.provider.toUpperCase() + " connected" : "Simulation environment"}</small></div>
          </section>
          <div className="section-heading"><div><span className="section-kicker">COLLABORATION</span><h2>Choose your workspace</h2><p>Start a conversation or delegate a complete project.</p></div><button className="secondary-button" onClick={() => setPipelineOpen(true)}><Plus size={16} /> New project</button></div>
          <section className="workspace-grid">
            <div className="chat-panel panel"><div className="panel-header"><div className="panel-title"><div className="panel-icon"><MessageSquare size={17} /></div><div><strong>Direct conversation</strong><small>Talk to an AI specialist</small></div></div><span className="live-tag"><span /> LIVE</span></div>
              <div className="agent-selector"><div className="avatar large" style={{ "--agent-color": activeAgent.color } as React.CSSProperties}>{activeAgent.initials}</div><div className="selected-agent-copy"><strong>{activeAgent.name}</strong><small>{activeAgent.role}</small></div>
                <select aria-label="Pilih agen" value={selectedAgent} onChange={event => setSelectedAgent(event.target.value)}>{agents.map(agent => <option value={agent.id} key={agent.id}>{agent.name}</option>)}</select></div>
              <div className="chat-messages">{messages.length === 0 ? <div className="chat-empty"><div className="empty-symbol"><Sparkles size={22} /></div><strong>Your conversation starts here.</strong><p>Ask {activeAgent.name.split(" ")[0]} anything about your next big idea.</p>
                <div className="suggestion-chips"><button onClick={() => setPrompt("Bantu saya menyusun strategi dan rencana proyek baru.")}>Plan a new project <ArrowUpRight size={12} /></button><button onClick={() => setPrompt("Review ide saya dan identifikasi risiko utamanya.")}>Review an idea <ArrowUpRight size={12} /></button></div></div> :
                messages.map(message => { const agent = agents.find(item => item.id === message.agentId); return <article key={message.id} className={`message ${message.role}`}>
                  {message.role === "agent" && <div className="message-avatar" style={{ "--agent-color": agent?.color || "#a78bfa" } as React.CSSProperties}>{agent?.initials || "AI"}</div>}
                  <div className="message-body"><div className="message-meta"><strong>{message.role === "user" ? "You" : agent?.name || "AI Agent"}</strong><time>{clock(message.timestamp)}</time></div>
                    {message.role === "agent" ? <MarkdownText content={message.content} /> : <p className="user-text">{message.content}</p>}</div></article>; })}
                {running && <div className="typing-indicator"><LoaderCircle size={15} className="spin" /> Agent is working...</div>}<div ref={bottomRef} /></div>
              <form className="composer" onSubmit={event => { event.preventDefault(); void sendMessage(); }}><textarea value={prompt} onChange={event => setPrompt(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} placeholder={`Message ${activeAgent.name.split(" ")[0]}...`} rows={2} />
                <div className="composer-bottom"><span><ShieldCheck size={13} /> {config.apiKey ? "Provider request" : "Demo simulation"} · Shift + Enter for new line</span><button className="send-button" type="submit" disabled={!prompt.trim() || running} aria-label="Kirim pesan"><Send size={16} /></button></div></form>
            </div>
            <div className="team-panel panel"><div className="panel-header"><div className="panel-title"><div className="panel-icon"><Users size={17} /></div><div><strong>Your AI team</strong><small>Six specialists, one workspace</small></div></div><span className="count-label">06 MEMBERS</span></div>
              <div className="team-cards">{agents.map(agent => <button className="agent-card" key={agent.id} onClick={() => setSelectedAgent(agent.id)}>
                <div className="avatar agent-avatar" style={{ "--agent-color": agent.color } as React.CSSProperties}>{agent.initials}<span className={`presence ${statuses[agent.id] || "idle"}`} /></div>
                <div className="agent-card-copy"><strong>{agent.name}</strong><small>{agent.role}</small><p>{agent.description}</p></div>
                <div className={`status-label ${statuses[agent.id] || "idle"}`}><i />{statuses[agent.id] || "idle"}</div>
              </button>)}</div><button className="view-team-button" onClick={() => setNav("agents")}>View all specialists <ArrowRight size={15} /></button>
            </div>
          </section>
          <section className="pipeline-banner"><div className="pipeline-banner-icon"><Zap size={22} /></div><div><span className="section-kicker">MULTI-AGENT ORCHESTRATION</span><h3>One brief. Six minds. One coordinated result.</h3><p>Let every department contribute to your project automatically.</p></div><button className="primary-button" onClick={() => setPipelineOpen(true)}>Launch pipeline <ArrowRight size={16} /></button></section>
        </>}

        {nav === "agents" && <section className="page-section"><div className="page-heading"><div><span className="section-kicker">THE PEOPLE BEHIND THE WORK</span><h1>Meet your AI team.</h1><p>Choose a specialist to start a focused conversation.</p></div><div className="search-box"><Users size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search specialists..." /></div></div>
          <div className="directory-grid">{filteredAgents.map(agent => <button className="directory-card panel" key={agent.id} onClick={() => { setSelectedAgent(agent.id); setNav("workspace"); }}>
            <div className="directory-card-top"><div className="avatar directory-avatar" style={{ "--agent-color": agent.color } as React.CSSProperties}>{agent.initials}</div><span className={`status-label ${statuses[agent.id] || "idle"}`}><i />{statuses[agent.id] || "idle"}</span></div>
            <span className="department-label">{agent.department}</span><h3>{agent.name}</h3><strong>{agent.role}</strong><p>{agent.description}</p><div className="directory-action">Start conversation <ArrowUpRight size={15} /></div>
          </button>)}</div>
        </section>}

        {nav === "projects" && <section className="page-section"><div className="page-heading"><div><span className="section-kicker">YOUR WORK, IN ONE PLACE</span><h1>Project history.</h1><p>Review pipeline results and export deliverables.</p></div><button className="primary-button" onClick={() => setPipelineOpen(true)}><Plus size={16} /> New project</button></div>
          {tasks.length === 0 ? <div className="empty-projects panel"><div className="empty-symbol"><BriefcaseBusiness size={24} /></div><h3>No projects yet</h3><p>Your completed AI projects will appear here.</p><button className="primary-button" onClick={() => setPipelineOpen(true)}>Create your first project <ArrowRight size={15} /></button></div> :
            <div className="project-list">{tasks.map(task => <article className="project-card panel" key={task.id}><div className="project-card-main"><div className="project-icon"><BriefcaseBusiness size={19} /></div><div><h3>{task.title}</h3><p>{task.prompt}</p><small><Clock3 size={12} /> {new Date(task.createdAt).toLocaleString("id-ID")} · {Object.keys(task.results).length}/6 deliverables</small></div></div>
              <div className={`project-status ${task.status}`}>{task.status === "done" ? <CheckCircle2 size={14} /> : task.status === "running" ? <LoaderCircle size={14} className="spin" /> : <X size={14} />}{task.status}</div>
              <div className="project-actions"><button onClick={() => exportTask(task, "md")}><FileText size={14} /> Markdown</button><button onClick={() => exportTask(task, "json")}><FileJson size={14} /> JSON</button></div>
              <div className="result-agent-list">{agents.map(agent => <span key={agent.id} className={task.results[agent.id] ? "result-ready" : ""}><i />{agent.department}</span>)}</div>
            </article>)}</div>}
          {tasks.length > 0 && <div className="history-actions"><button className="secondary-button" onClick={() => exportAll("md")}><Download size={15} /> Export all Markdown</button><button className="secondary-button" onClick={() => exportAll("json")}><FileJson size={15} /> Export all JSON</button><button className="danger-button" onClick={clearHistory}><Trash2 size={15} /> Clear history</button></div>}
        </section>}
      </div>
    </section>

    {showActivity && <aside className="activity-sidebar"><div className="activity-header"><div><span className="section-kicker">LIVE FEED</span><h3>Activity log</h3></div><button className="icon-button" onClick={() => setShowActivity(false)} aria-label="Tutup activity log"><X size={17} /></button></div>
      <div className="activity-summary"><span className="online-dot" /> Workspace activity <strong>{logs.length}</strong></div>
      <div className="activity-list">{logs.length === 0 ? <div className="activity-empty"><Activity size={22} /><p>Activity will appear here as your team gets to work.</p></div> : logs.map(item => <div className="activity-item" key={item.id}><span className={`activity-dot ${item.type}`} /><div><p>{item.text}</p><time>{clock(item.time)}</time></div></div>)}</div>
      <div className="activity-footer"><span><span className="online-dot" /> Live updates</span><button onClick={() => setLogs([])}>Clear</button></div>
    </aside>}
    {!showActivity && <button className="activity-reopen" onClick={() => setShowActivity(true)}><Activity size={17} /> Activity</button>}

    {settingsOpen && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSettingsOpen(false); }}>
      <section className="modal settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title"><div className="modal-header"><div><span className="section-kicker">WORKSPACE CONFIGURATION</span><h2 id="settings-title">AI provider settings</h2><p>API key disimpan di browser ini dan dikirim ke server route saat request dibuat.</p></div><button className="icon-button" onClick={() => setSettingsOpen(false)} aria-label="Tutup"><X size={19} /></button></div>
        <label className="field-label">AI PROVIDER</label><select className="field-control" value={config.provider} onChange={event => setConfig(previous => ({ ...previous, provider: event.target.value as Provider, model: "" }))}><option value="openai">OpenAI</option><option value="openrouter">OpenRouter</option><option value="gemini">Google Gemini</option><option value="groq">Groq</option></select>
        <label className="field-label">API KEY</label><div className="key-input-wrap"><input className="field-control" type={showKey ? "text" : "password"} autoComplete="off" placeholder="Masukkan API key..." value={config.apiKey} onChange={event => setConfig(previous => ({ ...previous, apiKey: event.target.value }))} /><button onClick={() => setShowKey(!showKey)}>{showKey ? "Hide" : "Show"}</button></div>
        <label className="field-label">MODEL ID <span>OPTIONAL</span></label><input className="field-control" value={config.model} onChange={event => setConfig(previous => ({ ...previous, model: event.target.value }))} placeholder={config.provider === "gemini" ? "gemini-2.0-flash" : config.provider === "groq" ? "llama-3.3-70b-versatile" : config.provider === "openrouter" ? "openai/gpt-4o-mini" : "gpt-4o-mini"} />
        <div className="security-note"><ShieldCheck size={17} /><p><strong>Security note</strong> API key disimpan di LocalStorage browser dan dikirim ke server route. Untuk multi-user production, gunakan autentikasi dan secret manager server-side.</p></div>
        <div className="demo-note"><Sparkles size={16} /><div><strong>Demo mode tersedia</strong><p>Kosongkan API key untuk simulasi lokal tanpa request provider.</p></div></div>
        <div className="modal-actions"><button className="secondary-button" onClick={() => setConfig(initialConfig)}>Reset</button><button className="primary-button" onClick={() => { setSettingsOpen(false); addLog(config.apiKey ? `Provider ${config.provider} dikonfigurasi.` : "Demo mode diaktifkan.", "success"); }}>Save settings <Check size={15} /></button></div>
      </section>
    </div>}

    {pipelineOpen && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setPipelineOpen(false); }}>
      <section className="modal pipeline-modal" role="dialog" aria-modal="true" aria-labelledby="pipeline-title"><div className="modal-header"><div><span className="section-kicker">MULTI-AGENT ORCHESTRATION</span><h2 id="pipeline-title">Start a new project</h2><p>Berikan satu brief. Keenam divisi akan menyiapkan deliverable.</p></div><button className="icon-button" onClick={() => setPipelineOpen(false)} aria-label="Tutup"><X size={19} /></button></div>
        <label className="field-label">PROJECT BRIEF</label><textarea className="field-control brief-input" value={brief} onChange={event => setBrief(event.target.value)} placeholder="Contoh: Bangun platform SaaS untuk mengelola inventaris toko kecil, dengan dashboard, manajemen produk, laporan, dan role pengguna..." rows={6} />
        <label className="field-label">EXECUTION MODE</label><div className="execution-options">
          <button className={pipelineMode === "parallel" ? "chosen" : ""} onClick={() => setPipelineMode("parallel")}><Zap size={17} /><span><strong>Parallel</strong><small>Semua agen bekerja bersamaan. Lebih cepat.</small></span>{pipelineMode === "parallel" && <Check size={16} />}</button>
          <button className={pipelineMode === "sequential" ? "chosen" : ""} onClick={() => setPipelineMode("sequential")}><ArrowDown size={17} /><span><strong>Sequential</strong><small>Agen bergiliran dan berbagi konteks.</small></span>{pipelineMode === "sequential" && <Check size={16} />}</button>
        </div>
        <div className="pipeline-team-preview">{agents.map(agent => <div key={agent.id} title={agent.role} className="avatar" style={{ "--agent-color": agent.color } as React.CSSProperties}>{agent.initials}</div>)}<span>6 AI specialists assigned</span></div>
        <div className="modal-actions"><button className="secondary-button" onClick={() => setPipelineOpen(false)}>Cancel</button><button className="primary-button" disabled={!brief.trim()} onClick={() => void runPipeline()}>Launch pipeline <ArrowRight size={15} /></button></div>
      </section>
    </div>}
  </main>;
}

"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Download,
  LoaderCircle,
  Play,
  Send,
  Settings,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import IsometricOffice3D from "@/components/IsometricOffice3D";
import { agents, demoResponses, type Agent, type AgentStatus } from "@/lib/agents";

type Provider = "openai" | "openrouter" | "gemini" | "groq";
type Message = { id: string; role: "user" | "agent"; agentId?: string; content: string; time: string };
type Config = { provider: Provider; apiKey: string; model: string };
type LogItem = { id: string; text: string; time: string };

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const nowStr = () =>
  new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

export default function HomePage() {
  const [selectedAgentId, setSelectedAgentId] = useState<string>("raka");
  const [statuses, setStatuses] = useState<Record<string, AgentStatus>>({});
  const [latestOutputs, setLatestOutputs] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<Message[]>([]);
  const [logs, setLogs] = useState<LogItem[]>([
    { id: "init", text: "Kantor AI 3D siap. Semua agen sedang beraktivitas.", time: nowStr() },
  ]);
  const [input, setInput] = useState("");
  const [missionBrief, setMissionBrief] = useState("");
  const [running, setRunning] = useState(false);
  const [missionModal, setMissionModal] = useState(false);
  const [settingsModal, setSettingsModal] = useState(false);
  const [config, setConfig] = useState<Config>({
    provider: "openai",
    apiKey: "",
    model: "",
  });

  useEffect(() => {
    try {
      const savedCfg = localStorage.getItem("kantor-3d-cfg");
      if (savedCfg) setConfig(JSON.parse(savedCfg));
      const savedMsg = localStorage.getItem("kantor-3d-msg");
      if (savedMsg) setMessages(JSON.parse(savedMsg));
      const savedOut = localStorage.getItem("kantor-3d-out");
      if (savedOut) setLatestOutputs(JSON.parse(savedOut));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("kantor-3d-cfg", JSON.stringify(config));
    } catch {}
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem("kantor-3d-msg", JSON.stringify(messages));
    } catch {}
  }, [messages]);

  useEffect(() => {
    try {
      localStorage.setItem("kantor-3d-out", JSON.stringify(latestOutputs));
    } catch {}
  }, [latestOutputs]);

  const pushLog = (text: string) => {
    setLogs((prev) => [{ id: uid(), text, time: nowStr() }, ...prev].slice(0, 30));
  };

  const runAgent = async (agent: Agent, promptText: string): Promise<string> => {
    setStatuses((p) => ({ ...p, [agent.id]: "working" }));
    pushLog(`${agent.name} menuju meja kerja & memproses tugas...`);

    if (!config.apiKey.trim()) {
      await new Promise((r) => setTimeout(r, 1400 + Math.random() * 1000));
      const res = demoResponses[agent.id] || "Tugas selesai dikerjakan.";
      setStatuses((p) => ({ ...p, [agent.id]: "done" }));
      setLatestOutputs((p) => ({ ...p, [agent.id]: res }));
      pushLog(`${agent.name} selesai kerja!`);
      return res;
    }

    const resp = await fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: config.provider,
        apiKey: config.apiKey,
        model: config.model,
        system: `${agent.instruction} Jawab dalam Bahasa Indonesia dengan format Markdown yang jelas dan padat.`,
        prompt: promptText,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      setStatuses((p) => ({ ...p, [agent.id]: "error" }));
      throw new Error(data.error || "Gagal memanggil AI");
    }
    const content = String(data.content || "");
    setStatuses((p) => ({ ...p, [agent.id]: "done" }));
    setLatestOutputs((p) => ({ ...p, [agent.id]: content }));
    pushLog(`${agent.name} selesai kerja!`);
    return content;
  };

  const handleDirectSend = async () => {
    const text = input.trim();
    if (!text || running) return;
    const agent = agents.find((a) => a.id === selectedAgentId) || agents[0];
    setInput("");
    setRunning(true);
    setMessages((prev) => [
      ...prev,
      { id: uid(), role: "user", content: text, time: nowStr() },
    ]);

    try {
      const reply = await runAgent(agent, text);
      setMessages((prev) => [
        ...prev,
        { id: uid(), role: "agent", agentId: agent.id, content: reply, time: nowStr() },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error";
      setMessages((prev) => [
        ...prev,
        { id: uid(), role: "agent", agentId: agent.id, content: `Error: ${msg}`, time: nowStr() },
      ]);
    } finally {
      setRunning(false);
    }
  };

  const handleLaunchMission = async () => {
    const brief = missionBrief.trim();
    if (!brief || running) return;
    setMissionModal(false);
    setMissionBrief("");
    setRunning(true);
    pushLog(`Misi Tim dimulai: "${brief.slice(0, 45)}..."`);
    setMessages((prev) => [
      ...prev,
      { id: uid(), role: "user", content: `📋 MISI TIM:\n${brief}`, time: nowStr() },
    ]);

    await Promise.allSettled(
      agents.map(async (ag) => {
        try {
          const reply = await runAgent(ag, `Brief proyek:\n${brief}\n\nKerjakan bagian divisimu (${ag.role}).`);
          setMessages((prev) => [
            ...prev,
            { id: uid(), role: "agent", agentId: ag.id, content: reply, time: nowStr() },
          ]);
        } catch {}
      })
    );
    setRunning(false);
    pushLog("Semua agen selesai mengerjakan misi!");
  };

  const exportMarkdown = () => {
    const md = agents
      .map(
        (ag) =>
          `# ${ag.name} (${ag.role})\n\n${latestOutputs[ag.id] || "_Belum ada hasil kerja._"}`
      )
      .join("\n\n---\n\n");
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hasil-kantor-ai-3d.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeAgent = agents.find((a) => a.id === selectedAgentId) || agents[0];

  return (
    <div className="min-h-screen bg-[#fefce8] text-slate-950">
      <header className="sticky top-0 z-30 border-b-2 border-slate-950 bg-[#facc15] px-4 py-3 shadow-[0_3px_0_#0f172a]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-slate-950 bg-white font-black shadow-[2px_2px_0px_#0f172a]">
              🏠
            </div>
            <div>
              <h1 className="text-base font-black leading-none tracking-tight sm:text-lg">
                Kantor AI 3D
              </h1>
              <p className="text-[11px] font-bold text-slate-800">
                Virtual Isometric Office · {config.apiKey ? config.provider.toUpperCase() : "Demo Aktif"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMissionModal(true)}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-950 bg-slate-950 px-3 py-2 text-xs font-black text-white shadow-[2px_2px_0px_#fff] transition hover:bg-slate-800 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Misi Tim
            </button>
            <button
              type="button"
              onClick={() => setSettingsModal(true)}
              aria-label="Settings"
              className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-slate-950 bg-white shadow-[2px_2px_0px_#0f172a]"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-3 py-4 sm:px-6 sm:py-6">
        <IsometricOffice3D
          statuses={statuses}
          latestOutputs={latestOutputs}
          selectedAgent={selectedAgentId}
          onSelectAgent={setSelectedAgentId}
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <section className="flex flex-col rounded-2xl border-2 border-slate-950 bg-white p-4 shadow-[4px_4px_0px_#0f172a] lg:col-span-2">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-950 pb-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-slate-950 text-xs font-black text-white"
                  style={{ backgroundColor: activeAgent.color }}
                >
                  {activeAgent.initials}
                </span>
                <div>
                  <p className="text-sm font-black">{activeAgent.name}</p>
                  <p className="text-[11px] font-bold text-slate-500">{activeAgent.role}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {agents.map((ag) => (
                  <button
                    key={ag.id}
                    type="button"
                    onClick={() => setSelectedAgentId(ag.id)}
                    className={`rounded-lg border-2 border-slate-950 px-2 py-1 text-[11px] font-black transition ${
                      selectedAgentId === ag.id
                        ? "bg-[#facc15] text-slate-950 shadow-[2px_2px_0px_#0f172a]"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {ag.name.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-3 max-h-[300px] min-h-[180px] flex-1 space-y-2.5 overflow-y-auto rounded-xl border-2 border-slate-950 bg-[#fffdf7] p-3">
              {messages.length === 0 ? (
                <div className="flex h-36 flex-col items-center justify-center text-center text-xs font-bold text-slate-500">
                  <Sparkles className="mb-1.5 h-5 w-5 text-slate-900" />
                  <p>Klik karakter di rumah 3D atau kirim tugas ke {activeAgent.name.split(" ")[0]}!</p>
                </div>
              ) : (
                messages.map((m) => {
                  const ag = agents.find((a) => a.id === m.agentId);
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border-2 border-slate-950 p-3 text-xs ${
                        m.role === "user"
                          ? "ml-6 bg-[#bae6fd] font-bold"
                          : "mr-6 bg-white"
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between text-[10px] font-black uppercase text-slate-600">
                        <span>{m.role === "user" ? "Kamu (Boss)" : ag?.name}</span>
                        <span>{m.time}</span>
                      </div>
                      <pre className="whitespace-pre-wrap font-sans leading-relaxed text-slate-900">
                        {m.content}
                      </pre>
                    </div>
                  );
                })
              )}
              {running && (
                <div className="flex items-center gap-2 text-xs font-black text-slate-700">
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Agen sedang menuju meja &amp; mengerjakan tugas...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleDirectSend();
              }}
              className="flex gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Suruh ${activeAgent.name.split(" ")[0]} ngerjain sesuatu...`}
                className="flex-1 rounded-xl border-2 border-slate-950 bg-white px-3.5 py-2.5 text-xs font-bold focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim() || running}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-950 bg-[#facc15] px-4 py-2.5 text-xs font-black shadow-[3px_3px_0px_#0f172a] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Kirim
              </button>
            </form>
          </section>

          <section className="flex flex-col justify-between rounded-2xl border-2 border-slate-950 bg-white p-4 shadow-[4px_4px_0px_#0f172a]">
            <div>
              <div className="mb-3 flex items-center justify-between border-b-2 border-slate-950 pb-2.5">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  <h2 className="text-sm font-black">Log Aktivitas Kantor</h2>
                </div>
                <span className="rounded-full border border-slate-950 bg-emerald-300 px-2 py-0.5 text-[10px] font-black">
                  LIVE
                </span>
              </div>

              <div className="max-h-[250px] space-y-2 overflow-y-auto">
                {logs.map((lg) => (
                  <div
                    key={lg.id}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-[11px] font-semibold"
                  >
                    <p className="text-slate-900">{lg.text}</p>
                    <span className="text-[9px] font-bold text-slate-500">{lg.time}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t-2 border-slate-950 pt-3">
              <button
                type="button"
                onClick={exportMarkdown}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-slate-950 bg-[#bae6fd] px-3 py-2 text-xs font-black shadow-[2px_2px_0px_#0f172a]"
              >
                <Download className="h-3.5 w-3.5" />
                Export MD
              </button>
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setLatestOutputs({});
                  pushLog("Riwayat dibersihkan.");
                }}
                className="inline-flex items-center justify-center rounded-xl border-2 border-slate-950 bg-rose-300 px-3 py-2 text-xs font-black shadow-[2px_2px_0px_#0f172a]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </section>
        </div>
      </main>

      {missionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl border-2 border-slate-950 bg-white p-5 shadow-[6px_6px_0px_#0f172a]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-black">🚀 Kasih Misi ke Semua Agen</h3>
              <button
                type="button"
                onClick={() => setMissionModal(false)}
                className="rounded-lg border-2 border-slate-950 p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs font-semibold text-slate-600">
              Raka, Sekar, Dimas, dan Nadia akan langsung balik ke meja masing-masing untuk ngerjain brief kamu!
            </p>
            <textarea
              rows={4}
              value={missionBrief}
              onChange={(e) => setMissionBrief(e.target.value)}
              placeholder="Contoh: Buatkan konsep aplikasi kasir UMKM lengkap dengan strategi, PRD, arsitektur database, dan desain UI..."
              className="mb-3 w-full rounded-xl border-2 border-slate-950 p-3 text-xs font-bold"
            />
            <button
              type="button"
              onClick={() => void handleLaunchMission()}
              disabled={!missionBrief.trim()}
              className="w-full rounded-xl border-2 border-slate-950 bg-[#facc15] py-2.5 text-xs font-black shadow-[3px_3px_0px_#0f172a] disabled:opacity-50"
            >
              Mulai Kerjakan Sekarang
            </button>
          </div>
        </div>
      )}

      {settingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl border-2 border-slate-950 bg-white p-5 shadow-[6px_6px_0px_#0f172a]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-black">⚙️ Pengaturan AI Provider</h3>
              <button
                type="button"
                onClick={() => setSettingsModal(false)}
                className="rounded-lg border-2 border-slate-950 p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-black">Provider</label>
                <select
                  value={config.provider}
                  onChange={(e) =>
                    setConfig({ ...config, provider: e.target.value as Provider })
                  }
                  className="w-full rounded-xl border-2 border-slate-950 bg-white p-2.5 font-bold"
                >
                  <option value="openai">OpenAI</option>
                  <option value="gemini">Google Gemini</option>
                  <option value="groq">Groq</option>
                  <option value="openrouter">OpenRouter</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-black">API Key (Kosongkan untuk Demo)</label>
                <input
                  type="password"
                  value={config.apiKey}
                  onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                  placeholder="sk-... / AIza..."
                  className="w-full rounded-xl border-2 border-slate-950 p-2.5 font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block font-black">Model ID (Opsional)</label>
                <input
                  value={config.model}
                  onChange={(e) => setConfig({ ...config, model: e.target.value })}
                  placeholder="gpt-4o-mini / gemini-2.0-flash"
                  className="w-full rounded-xl border-2 border-slate-950 p-2.5 font-bold"
                />
              </div>
              <button
                type="button"
                onClick={() => setSettingsModal(false)}
                className="w-full rounded-xl border-2 border-slate-950 bg-[#facc15] py-2.5 font-black shadow-[3px_3px_0px_#0f172a]"
              >
                Simpan Pengaturan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from "react";

function readSessions() {
  try {
    const saved = JSON.parse(localStorage.getItem("still-sessions") || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function App() {
  const [sessions, setSessions] = useState(readSessions);
  const [sessionId, setSessionId] = useState(() => sessions[0]?.id ?? crypto.randomUUID());
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("still-sessions", JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    let active = true;
    setMessages([]);
    setError("");
    fetch(`/api/chats/${encodeURIComponent(sessionId)}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load this conversation.");
        return data;
      })
      .then((data) => {
        if (active) setMessages(data.messages || []);
      })
      .catch((cause) => {
        if (active && cause.message !== "Failed to fetch") setError(cause.message);
      });
    return () => { active = false; };
  }, [sessionId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  function startNewChat() {
    const id = crypto.randomUUID();
    setSessions((current) => [{ id, title: "New conversation" }, ...current]);
    setSessionId(id);
    setMessages([]);
    setError("");
    setSidebarOpen(false);
    inputRef.current?.focus();
  }

  async function sendMessage(value = input) {
    const content = value.trim();
    if (!content || loading) return;
    setInput("");
    setError("");
    setMessages((current) => [...current, { role: "user", content }]);
    setLoading(true);
    setSessions((current) => {
      const exists = current.some((session) => session.id === sessionId);
      const updated = current.map((session) => session.id === sessionId && session.title === "New conversation"
        ? { ...session, title: content.slice(0, 34) }
        : session);
      return exists ? updated : [{ id: sessionId, title: content.slice(0, 34) }, ...updated];
    });
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, content }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not send your message.");
      setMessages(data.messages);
    } catch (cause) {
      setError(cause.message === "Failed to fetch"
        ? "Could not reach the server. Check that the chat server is running."
        : cause.message);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage();
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <a className="brand" href="#" onClick={(event) => event.preventDefault()}>
          <span>AI Chat</span>
        </a>
        <button className="new-chat" onClick={startNewChat}>
          <span className="plus">＋</span> New conversation
        </button>
        <div className="history-label">RECENT</div>
        <nav className="history-list" aria-label="Recent conversations">
          {sessions.map((session) => (
            <button
              className={`history-item ${session.id === sessionId ? "history-active" : ""}`}
              key={session.id}
              onClick={() => { setSessionId(session.id); setSidebarOpen(false); }}
              title={session.title}
            >
              <span className="history-dot" />{session.title}
            </button>
          ))}
          {sessions.length === 0 && <p className="history-empty">Your conversations will appear here.</p>}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-avatar">U</div>
          <div className="profile-copy"><strong>Ujjwal</strong><span>Your Account</span></div>
        </div>
      </aside>

      <main className="main-panel">
  
        <section className={`conversation ${messages.length ? "conversation-active" : ""}`}>
          {messages.length === 0 ? (
            <div className="welcome">
              <h1>What’s on your mind?</h1>
              <p className="welcome-subtitle">A thoughtful conversation starts with a question.</p>
            </div>
          ) : (
            <div className="message-list">
              {messages.map((message, index) => (
                <article className={`message message-${message.role}`} key={`${index}-${message.role}`}>
                  {message.role === "assistant" && <div className="assistant-mark">s.</div>}
                  <div className="message-body">
                    {message.role === "assistant" && <span className="message-label">STILL</span>}
                    <p>{message.content}</p>
                  </div>
                </article>
              ))}
              {loading && (
                <article className="message message-assistant">
                  <div className="assistant-mark">s.</div>
                  <div className="message-body"><span className="message-label">STILL</span><div className="typing"><i /><i /><i /></div></div>
                </article>
              )}
              <div ref={endRef} />
            </div>
          )}
        </section>

        <div className={`composer-wrap ${messages.length === 0 ? "composer-welcome" : ""}`}>
          {error && <div className="error-message" role="alert">{error}</div>}
          <form className="composer" onSubmit={handleSubmit}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  handleSubmit(event);
                }
              }}
              placeholder="Ask anything..."
              aria-label="Message"
              rows={1}
              maxLength={10000}
            />
            <div className="composer-footer">
              <span className="composer-hint">A quiet place for curious minds.</span>
              <button className="send-button" type="submit" disabled={!input.trim() || loading} aria-label="Send message">
                ↑
              </button>
            </div>
          </form>
        </div>
      </main>
      {sidebarOpen && <button className="mobile-scrim" aria-label="Close conversations" onClick={() => setSidebarOpen(false)} />}
    </div>
  );
}

export default App;

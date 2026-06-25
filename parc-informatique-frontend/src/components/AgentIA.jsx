import { useState, useRef, useEffect } from "react";

const ROLES_LABELS = {
  ADMIN: "Administrateur",
  TECHNICIEN: "Technicien",
  EMPLOYE: "Employé",
};

function getSessionId(userId) {
  return `session_${userId}_${Date.now()}`;
}

function MessageBubble({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div
      style={{
        display: "flex",
        justifyContent: isUser ? "flex-end" : "flex-start",
        marginBottom: 12,
      }}
    >
      {!isUser && (
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #10b981, #059669)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 16,
            marginRight: 8,
            flexShrink: 0,
            alignSelf: "flex-end",
          }}
        >
          🤖
        </div>
      )}
      <div
        style={{
          maxWidth: "75%",
          padding: "10px 14px",
          borderRadius: isUser ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
          background: isUser
            ? "linear-gradient(135deg, #10b981, #059669)"
            : "var(--bg-card, #1e2533)",
          color: isUser ? "#fff" : "var(--text-primary, #e2e8f0)",
          fontSize: 14,
          lineHeight: 1.5,
          border: isUser ? "none" : "1px solid var(--border, #2d3748)",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        {msg.content}
      </div>
      {isUser && (
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: "50%",
            background: "#3b82f6",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 14,
            marginLeft: 8,
            flexShrink: 0,
            alignSelf: "flex-end",
            fontWeight: "bold",
            color: "#fff",
          }}
        >
          {msg.userName ? msg.userName[0].toUpperCase() : "U"}
        </div>
      )}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div style={{ display: "flex", alignItems: "center", marginBottom: 12 }}>
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #10b981, #059669)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 16,
          marginRight: 8,
          flexShrink: 0,
        }}
      >
        🤖
      </div>
      <div
        style={{
          padding: "10px 16px",
          borderRadius: "18px 18px 18px 4px",
          background: "var(--bg-card, #1e2533)",
          border: "1px solid var(--border, #2d3748)",
          display: "flex",
          gap: 4,
          alignItems: "center",
        }}
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: "#10b981",
              display: "inline-block",
              animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default function AgentIA({
  // Props à passer depuis le composant parent
  userId = 1,
  userNom = "Utilisateur",
  role = "ADMIN",
  token = "",
  // Optionnel : afficher en modal ou en panneau intégré
  mode = "panel", // "panel" | "floating"
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: `Bonjour ${userNom} ! 👋 Je suis votre assistant IA pour la gestion du parc informatique.\n\nEn tant que **${ROLES_LABELS[role] || role}**, je peux vous aider à :\n• Analyser l'état de vos équipements\n• Consulter les alertes et pannes\n• Générer des rapports\n• Répondre à vos questions\n\nComment puis-je vous aider ?`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => getSessionId(userId));
  const [rapport, setRapport] = useState(null);
  const [rapportLoading, setRapportLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const envoyerMessage = async (texte) => {
    if (!texte.trim() || loading) return;

    const userMsg = { role: "user", content: texte, userName: userNom };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:8001/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: texte,
          session_id: sessionId,
          user_id: userId,
          role: role,
          token: token,
          user_nom: userNom,
        }),
      });

      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reponse },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "⚠️ Je ne peux pas répondre pour le moment. Vérifiez que le module IA est démarré sur le port 8001.",
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const genererRapport = async (type) => {
    setRapportLoading(true);
    setRapport(null);
    try {
      const res = await fetch("http://localhost:8001/agent/rapport", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, type_rapport: type }),
      });
      const data = await res.json();
      setRapport(data.rapport);
    } catch {
      setRapport("Erreur lors de la génération du rapport.");
    } finally {
      setRapportLoading(false);
    }
  };

  const viderHistorique = async () => {
    try {
      await fetch(`http://localhost:8001/agent/session/${sessionId}`, {
        method: "DELETE",
      });
    } catch {}
    setMessages([
      {
        role: "assistant",
        content: "Conversation réinitialisée. Comment puis-je vous aider ?",
      },
    ]);
    setRapport(null);
  };

  const suggestionsRapides = [
    "Quels équipements sont critiques ?",
    "Résume les pannes récentes",
    "Donne-moi les équipements à remplacer",
    "Quel est l'état du parc ?",
  ];

  // ── Style du bouton flottant (mode floating) ──────────────────────
  if (mode === "floating" && !isOpen) {
    return (
      <>
        <style>{`
          @keyframes bounce {
            0%, 80%, 100% { transform: scale(0); opacity: 0.4; }
            40% { transform: scale(1); opacity: 1; }
          }
          @keyframes pulse-ring {
            0% { transform: scale(1); opacity: 0.8; }
            100% { transform: scale(1.4); opacity: 0; }
          }
        `}</style>
        <button
          onClick={() => setIsOpen(true)}
          style={{
            position: "fixed",
            bottom: 28,
            right: 28,
            width: 60,
            height: 60,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #10b981, #059669)",
            border: "none",
            cursor: "pointer",
            boxShadow: "0 4px 20px rgba(16,185,129,0.4)",
            fontSize: 26,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            transition: "transform 0.2s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.1)")}
          onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
          title="Ouvrir l'assistant IA"
        >
          🤖
        </button>
      </>
    );
  }

  // ── Conteneur principal ───────────────────────────────────────────
  const containerStyle =
    mode === "floating"
      ? {
          position: "fixed",
          bottom: 28,
          right: 28,
          width: 400,
          height: 620,
          borderRadius: 20,
          boxShadow: "0 20px 60px rgba(0,0,0,0.4)",
          zIndex: 1000,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          background: "var(--bg-main, #131a26)",
          border: "1px solid var(--border, #2d3748)",
        }
      : {
          width: "100%",
          height: "100%",
          minHeight: 600,
          display: "flex",
          flexDirection: "column",
          background: "var(--bg-main, #131a26)",
          borderRadius: 16,
          overflow: "hidden",
          border: "1px solid var(--border, #2d3748)",
        };

  return (
    <>
      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
        .agent-input:focus { outline: none; }
        .quick-btn:hover { background: rgba(16,185,129,0.2) !important; border-color: #10b981 !important; }
        .send-btn:hover:not(:disabled) { background: #059669 !important; }
        .rapport-btn:hover { background: rgba(99,102,241,0.2) !important; }
      `}</style>

      <div style={containerStyle}>
        {/* ── Header ── */}
        <div
          style={{
            padding: "14px 18px",
            background: "linear-gradient(135deg, #065f46, #064e3b)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid rgba(16,185,129,0.2)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: "50%",
                background: "rgba(16,185,129,0.2)",
                border: "2px solid #10b981",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 18,
              }}
            >
              🤖
            </div>
            <div>
              <div style={{ color: "#fff", fontWeight: 700, fontSize: 15 }}>
                Assistant IA
              </div>
              <div style={{ color: "#6ee7b7", fontSize: 12 }}>
                ● En ligne · {ROLES_LABELS[role] || role}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={viderHistorique}
              title="Nouvelle conversation"
              style={{
                background: "rgba(255,255,255,0.1)",
                border: "none",
                borderRadius: 8,
                color: "#fff",
                cursor: "pointer",
                padding: "6px 10px",
                fontSize: 14,
              }}
            >
              🗑️
            </button>
            {mode === "floating" && (
              <button
                onClick={() => setIsOpen(false)}
                style={{
                  background: "rgba(255,255,255,0.1)",
                  border: "none",
                  borderRadius: 8,
                  color: "#fff",
                  cursor: "pointer",
                  padding: "6px 10px",
                  fontSize: 14,
                }}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* ── Boutons rapport (ADMIN seulement) ── */}
        {role === "ADMIN" && (
          <div
            style={{
              padding: "8px 14px",
              display: "flex",
              gap: 6,
              borderBottom: "1px solid var(--border, #2d3748)",
              background: "var(--bg-card, #1e2533)",
              flexWrap: "wrap",
            }}
          >
            <span style={{ color: "#94a3b8", fontSize: 12, alignSelf: "center" }}>
              Rapports :
            </span>
            {["hebdomadaire", "mensuel", "critique"].map((type) => (
              <button
                key={type}
                className="rapport-btn"
                onClick={() => genererRapport(type)}
                disabled={rapportLoading}
                style={{
                  background: "transparent",
                  border: "1px solid #4f46e5",
                  borderRadius: 6,
                  color: "#818cf8",
                  fontSize: 11,
                  padding: "3px 10px",
                  cursor: "pointer",
                  transition: "all 0.2s",
                  textTransform: "capitalize",
                }}
              >
                {type === "critique" ? "🚨" : type === "mensuel" ? "📅" : "📊"}{" "}
                {type}
              </button>
            ))}
          </div>
        )}

        {/* ── Zone rapport généré ── */}
        {(rapport || rapportLoading) && (
          <div
            style={{
              margin: "10px 14px 0",
              padding: 12,
              background: "rgba(79,70,229,0.1)",
              border: "1px solid #4f46e5",
              borderRadius: 10,
              maxHeight: 180,
              overflowY: "auto",
              fontSize: 13,
              color: "var(--text-primary, #e2e8f0)",
              lineHeight: 1.6,
            }}
          >
            {rapportLoading ? (
              <div style={{ color: "#818cf8" }}>
                ⏳ Génération du rapport en cours...
              </div>
            ) : (
              <>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 6,
                  }}
                >
                  <span style={{ color: "#818cf8", fontWeight: 600, fontSize: 12 }}>
                    📋 RAPPORT GÉNÉRÉ
                  </span>
                  <button
                    onClick={() => setRapport(null)}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#94a3b8",
                      cursor: "pointer",
                      fontSize: 12,
                    }}
                  >
                    ✕
                  </button>
                </div>
                <pre style={{ whiteSpace: "pre-wrap", margin: 0, fontSize: 12 }}>
                  {rapport}
                </pre>
              </>
            )}
          </div>
        )}

        {/* ── Messages ── */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "14px",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {messages.map((msg, i) => (
            <MessageBubble key={i} msg={msg} />
          ))}
          {loading && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>

        {/* ── Suggestions rapides ── */}
        {messages.length <= 1 && (
          <div
            style={{
              padding: "6px 14px",
              display: "flex",
              flexWrap: "wrap",
              gap: 6,
            }}
          >
            {suggestionsRapides.map((s) => (
              <button
                key={s}
                className="quick-btn"
                onClick={() => envoyerMessage(s)}
                style={{
                  background: "transparent",
                  border: "1px solid var(--border, #2d3748)",
                  borderRadius: 20,
                  color: "#94a3b8",
                  fontSize: 12,
                  padding: "4px 12px",
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* ── Input ── */}
        <div
          style={{
            padding: "12px 14px",
            borderTop: "1px solid var(--border, #2d3748)",
            display: "flex",
            gap: 8,
            background: "var(--bg-card, #1e2533)",
          }}
        >
          <input
            ref={inputRef}
            className="agent-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                envoyerMessage(input);
              }
            }}
            placeholder="Posez votre question..."
            disabled={loading}
            style={{
              flex: 1,
              background: "var(--bg-main, #131a26)",
              border: "1px solid var(--border, #2d3748)",
              borderRadius: 12,
              padding: "10px 14px",
              color: "var(--text-primary, #e2e8f0)",
              fontSize: 14,
              transition: "border-color 0.2s",
            }}
            onFocus={(e) =>
              (e.target.style.borderColor = "#10b981")
            }
            onBlur={(e) =>
              (e.target.style.borderColor = "var(--border, #2d3748)")
            }
          />
          <button
            className="send-btn"
            onClick={() => envoyerMessage(input)}
            disabled={loading || !input.trim()}
            style={{
              background: "#10b981",
              border: "none",
              borderRadius: 12,
              width: 42,
              height: 42,
              cursor: loading || !input.trim() ? "not-allowed" : "pointer",
              opacity: loading || !input.trim() ? 0.5 : 1,
              fontSize: 18,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              transition: "background 0.2s",
            }}
          >
            ➤
          </button>
        </div>
      </div>
    </>
  );
}

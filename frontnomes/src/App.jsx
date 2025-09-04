import { useEffect, useState, useRef } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

async function fetchWithTimeout(resource, options = {}) {
  const { timeout = 3000 } = options;
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(resource, { ...options, signal: controller.signal });
    return response;
  } finally {
    clearTimeout(id);
  }
}

export default function App() {
  const [pessoas, setPessoas] = useState([]);
  const [novoNome, setNovoNome] = useState("");
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(false);
  const pollRef = useRef(null);

  const carregar = async () => {
    setLoading(true);
    try {
      const resp = await fetchWithTimeout(`${API_URL}/api/pessoas/`, { timeout: 3000 });
      if (!resp.ok) throw new Error("Erro na API");
      const data = await resp.json();
      setPessoas(data);
      setOffline(false);
    } catch (e) {
      // Se não conseguir falar com o back (timeout/erro de rede/5xx), marca offline:
      setOffline(true);
    } finally {
      setLoading(false);
    }
  };

  const adicionar = async (evt) => {
    evt.preventDefault();
    if (!novoNome.trim()) return;
    try {
      const resp = await fetch(`${API_URL}/api/pessoas/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: novoNome.trim() }),
      });
      if (!resp.ok) throw new Error("Falha ao adicionar");
      setNovoNome("");
      await carregar();
    } catch (e) {
      setOffline(true);
    }
  };

  useEffect(() => {
    carregar();
    // Poll a cada 5s para detectar se o back voltou/caiu:
    pollRef.current = setInterval(carregar, 5000);
    return () => clearInterval(pollRef.current);
  }, []);

  return (
    <div style={{ maxWidth: 720, margin: "40px auto", fontFamily: "system-ui, Arial" }}>
      <h1>Lista de Pessoas</h1>

      {/* Aviso quando o backend estiver offline */}
      {offline && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 12,
            border: "1px solid #ddd",
            background: "#fff3cd",
            marginBottom: 16,
          }}
        >
          <strong>Ricardo, apagou o back</strong> — não consegui conectar ao servidor.
          <button
            onClick={carregar}
            style={{ marginLeft: 12, padding: "6px 12px", borderRadius: 8, cursor: "pointer" }}
          >
            Tentar novamente
          </button>
        </div>
      )}

      <form onSubmit={adicionar} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input
          placeholder="Nome da pessoa"
          value={novoNome}
          onChange={(e) => setNovoNome(e.target.value)}
          style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
        />
        <button
          type="submit"
          style={{ padding: "10px 16px", borderRadius: 8, cursor: "pointer" }}
          disabled={offline}
          title={offline ? "Servidor offline" : "Adicionar"}
        >
          Adicionar
        </button>
      </form>

      {loading && <p>Carregando...</p>}

      {!loading && pessoas.length === 0 && !offline && <p>Nenhuma pessoa cadastrada.</p>}

      <ul style={{ listStyle: "none", padding: 0 }}>
        {pessoas.map((p) => (
          <li
            key={p.id}
            style={{
              padding: "10px 12px",
              border: "1px solid #eee",
              borderRadius: 10,
              marginBottom: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span>{p.nome}</span>
            <small style={{ opacity: 0.6 }}>{new Date(p.created_at).toLocaleString()}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

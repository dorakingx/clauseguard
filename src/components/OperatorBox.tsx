"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const KEY = "cg-operator-token";

export function getOperatorToken(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export async function operatorPost(url: string, body: unknown): Promise<any> {
  const token = getOperatorToken();
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  if (!res.ok || json.ok === false) throw new Error(json.error ?? `HTTP ${res.status}`);
  return json;
}

/** Operator sign-in. The token lives only in this tab's sessionStorage. Public viewers never need it. */
export function OperatorBox({ hideOn }: { hideOn?: string } = {}) {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [token, setToken] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const path = usePathname();

  useEffect(() => {
    setSignedIn(!!getOperatorToken());
    const o = () => setOpen(true);
    window.addEventListener("cg-open-signin", o);
    return () => window.removeEventListener("cg-open-signin", o);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/operator", { method: "POST", headers: { authorization: `Bearer ${token}` } });
    const j = await res.json().catch(() => ({}));
    if (j.operator) {
      try {
        sessionStorage.setItem(KEY, token);
      } catch {}
      setSignedIn(true);
      setOpen(false);
      setToken("");
      window.dispatchEvent(new Event("cg-operator"));
    } else setMsg(res.status === 429 ? "Too many attempts. Wait a minute." : j.enabled === false ? "Operator actions are disabled on this server." : "Token not accepted.");
  }

  if (signedIn)
    return (
      <span className="row small">
        <span className="pill" style={{ background: "var(--teal-soft)", color: "var(--teal)" }}>
          Operator signed in
        </span>
        <button
          className="linkbtn small"
          onClick={() => {
            try {
              sessionStorage.removeItem(KEY);
            } catch {}
            setSignedIn(false);
            window.dispatchEvent(new Event("cg-operator"));
          }}
        >
          Sign out
        </button>
      </span>
    );
  return (
    <span style={{ position: "relative" }}>
      <button className={`btn small${hideOn && path === hideOn && !open ? " invisible" : ""}`} aria-expanded={open} aria-label="Operator sign-in" onClick={() => setOpen(!open)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
          <path d="M4 12h11M11 8l4 4-4 4" />
        </svg>
        Sign in
      </button>
      {open && (
        <form onSubmit={submit} className="card stack" style={{ position: "absolute", right: 0, top: 44, width: 300, zIndex: 10 }}>
          <label>
            Operator token
            <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} />
          </label>
          <p className="tiny muted">Needed only to run the AI or sign test transactions. Viewing is free and open.</p>
          {msg && <p className="alert bad">{msg}</p>}
          <button className="btn primary small" type="submit" disabled={token.length < 16}>
            Sign in
          </button>
        </form>
      )}
    </span>
  );
}

export function useOperator(): boolean {
  const [op, setOp] = useState(false);
  useEffect(() => {
    const f = () => setOp(!!getOperatorToken());
    f();
    window.addEventListener("cg-operator", f);
    return () => window.removeEventListener("cg-operator", f);
  }, []);
  return op;
}

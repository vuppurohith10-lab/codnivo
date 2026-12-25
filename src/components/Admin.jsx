import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  ArrowUpRight,
  Bot,
  Clock3,
  KeyRound,
  LockKeyhole,
  LogOut,
  MonitorSmartphone,
  RefreshCw,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import "../styles/fonts.css";
import "../styles/admin.css";

const format = (value) => value.toLocaleString();
async function request(action, credential) {
  const response = await fetch("/api/admin", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", "X-Codnivo": "1" },
    body: JSON.stringify({ action, credential }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await response.json();
  if (response.status === 401 && data.client && data.nonce)
    return { challenge: data };
  if (response.status === 429)
    throw Error("Too many sign-in attempts. Try again in 15 minutes.");
  if (response.status === 403)
    throw Error(
      "Owner verification failed. Try again with the authorized Google account.",
    );
  if (!response.ok)
    throw Error("The admin service is unavailable. Please try again.");
  return data;
}

function Gate({ challenge, error }) {
  const target = useRef(null);
  const [message, setMessage] = useState("");
  const [retry, setRetry] = useState(false);
  useEffect(() => {
    if (!challenge) return;
    let active = true;
    const fail = (text) => {
      if (!active) return;
      target.current.replaceChildren();
      setMessage(text);
      setRetry(true);
    };
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.onload = () => {
      if (!active) return;
      try {
        const id = window.google.accounts.id;
        id.initialize({
          client_id: challenge.client,
          nonce: challenge.nonce,
          auto_select: false,
          callback: async ({ credential }) => {
            if (!active) return;
            target.current.replaceChildren();
            setMessage("Verifying your account…");
            try {
              await request("login", credential);
              location.reload();
            } catch (e) {
              fail(e.message);
            }
          },
        });
        id.renderButton(target.current, {
          theme: "outline",
          size: "large",
          text: "signin_with",
          width: Math.min(300, target.current.clientWidth),
        });
      } catch {
        fail("Google sign-in could not start.");
      }
    };
    script.onerror = () =>
      fail(
        "Could not load Google sign-in. Check your connection or browser settings.",
      );
    document.head.append(script);
    const timer = setTimeout(
      () => fail("The sign-in window has expired. Please try again."),
      290000,
    );
    return () => {
      active = false;
      clearTimeout(timer);
      script.remove();
    };
  }, [challenge]);
  return (
    <main className="gate">
      <div className="gatePanel">
        <div className="art" aria-hidden="true">
          <div className="halo">
            <LockKeyhole size={58} strokeWidth={1.7} />
          </div>
        </div>
        <div className="gateBody">
          <div className="tag">
            <ShieldCheck /> Owner access
          </div>
          <h1>Admin dashboard</h1>
          <p>
            Sign in with the authorized Google account to view Codnivo activity
            and security settings.
          </p>
          <div ref={target} className="googleButton" />
          <p className="message" role="status">
            {error || message || (!challenge && "Checking access…")}
          </p>
          {(error || retry) && (
            <button onClick={() => location.reload()}>
              <RefreshCw /> Try again
            </button>
          )}
          <small>
            <Clock3 /> Read-only access expires after 15 minutes.
          </small>
        </div>
      </div>
    </main>
  );
}

function Chart({ label, total, amount }) {
  return (
    <div className="meter">
      <div>
        <span>{label}</span>
        <b>{format(amount)}</b>
      </div>
      <progress aria-label={label} max={total || 1} value={amount} />
    </div>
  );
}

function Dashboard({ data, refresh, logout, busy }) {
  const { accounts, sessions, usage, security, now, expires } = data;
  const [minutes, setMinutes] = useState(Math.ceil((expires - now) / 60000));
  useEffect(() => {
    const update = () =>
      setMinutes(Math.max(0, Math.ceil((expires - Date.now()) / 60000)));
    update();
    const interval = setInterval(update, 10000);
    return () => clearInterval(interval);
  }, [expires]);
  return (
    <main className="dash">
      <div className="bar">
        <div>
          <div className="tag">
            <ShieldCheck /> Read-only admin
          </div>
          <h1>Overview</h1>
        </div>
        <div className="actions">
          <span role="status">
            {busy
              ? "Updating…"
              : "Updated " + new Date(now).toLocaleTimeString()}
          </span>
          <button disabled={busy} onClick={refresh}>
            <RefreshCw /> Refresh
          </button>
        </div>
      </div>
      <section className="stats" aria-label="Account activity">
        <article className="primary">
          <h2>
            <UsersRound />
            Registered accounts
          </h2>
          <strong>{format(accounts.total)}</strong>
          <p>{format(accounts.saved)} with saved C progress</p>
        </article>
        <article>
          <h2>
            <MonitorSmartphone />
            Active sessions
          </h2>
          <strong>{format(sessions.total)}</strong>
          <p>Across {format(sessions.accounts)} signed-in accounts</p>
        </article>
        <article>
          <h2>
            <Bot />
            Nivo AI requests
          </h2>
          <strong>{format(usage.requests)}</strong>
          <p>{format(usage.blocked)} over the daily limit</p>
        </article>
      </section>
      <section className="panels" aria-label="Details">
        <article>
          <h2>
            <KeyRound /> Sign-in methods
          </h2>
          <Chart
            label="Google"
            amount={accounts.google}
            total={accounts.total}
          />
          <Chart
            label="Email and password"
            amount={accounts.password}
            total={accounts.total}
          />
          <hr />
          <h2>
            <Bot /> Nivo AI today
          </h2>
          <Chart
            label="Within quota"
            amount={usage.requests - usage.blocked}
            total={usage.requests}
          />
          <p>
            Counts valid submissions since midnight UTC, including retries. A
            request within quota may still fail.
          </p>
        </article>
        <article>
          <h2>
            <ShieldCheck /> Security settings
          </h2>
          <dl>
            {[
              ["Owner access", "Verified Google", true],
              [
                "Progress encryption",
                security.encryption ? "Configured" : "Check key",
                security.encryption,
              ],
              [
                "Email resets",
                security.reset ? "Configured" : "Disabled",
                security.reset,
              ],
              [
                "Workers AI",
                security.ai ? "Configured" : "Unavailable",
                security.ai,
              ],
              ["Admin session", minutes + " min left", true],
            ].map(([label, value, on]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd className={on ? "on" : ""}>{value}</dd>
              </div>
            ))}
          </dl>
          <a href="/security" target="_blank" rel="noopener noreferrer">
            View live security checks <ArrowUpRight />
          </a>
        </article>
      </section>
      <div className="foot">
        <p>Active sessions are valid sign-ins, not a count of people online.</p>
        <button onClick={logout}>
          <LogOut /> Sign out of admin
        </button>
      </div>
    </main>
  );
}
function App() {
  const [state, setState] = useState({});
  const [busy, setBusy] = useState(false);
  const current = useRef(0);
  async function load(action = "overview") {
    const n = ++current.current;
    setBusy(true);
    if (action === "logout") setState({});
    try {
      const data = await request(action);
      if (current.current !== n) return;
      if (action === "logout") {
        location.replace("/");
        return;
      }
      setState(
        data.challenge
          ? data
          : {
              data: { ...data, expires: Date.now() + data.expires - data.now },
            },
      );
    } catch {
      if (current.current === n)
        setState({
          error:
            action === "logout"
              ? "Could not confirm sign-out. Reconnect and try again."
              : "Unable to verify access. Please check your connection and try again.",
        });
    } finally {
      if (current.current === n) setBusy(false);
    }
  }
  useEffect(() => {
    load();
    const pagehide = () => {
      ++current.current;
      document.body.hidden = true;
    };
    const pageshow = (event) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("pagehide", pagehide);
    window.addEventListener("pageshow", pageshow);
    return () => {
      window.removeEventListener("pagehide", pagehide);
      window.removeEventListener("pageshow", pageshow);
    };
  }, []);
  useEffect(() => {
    if (!state.data) return;
    const expire = () => {
      ++current.current;
      setState({
        error: "Your admin session ended. Sign in again to continue.",
      });
    };
    const timer = setTimeout(
      expire,
      Math.max(0, state.data.expires - Date.now()),
    );
    const recheck = () => {
      if (!document.hidden) load();
    };
    document.addEventListener("visibilitychange", recheck);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", recheck);
    };
  }, [state.data]);
  return (
    <>
      <header>
        <nav>
          <a className="brand" href="/">
            <img src="/mark.svg" width="34" height="34" alt="" />
            Codnivo
          </a>
          <a href="/">
            <ArrowLeft /> Back to site
          </a>
        </nav>
      </header>
      {state.data ? (
        <Dashboard
          data={state.data}
          busy={busy}
          refresh={() => load()}
          logout={() => load("logout")}
        />
      ) : (
        <Gate challenge={state.challenge} error={state.error} />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);

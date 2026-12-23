"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft, Check, Pencil, Plus, Save, Settings, Store, UserRound, UserRoundX,
} from "lucide-react";

type Driver = { id: string; name: string; is_active: boolean };
type City = { city: string; price: number };

async function api(url: string, options?: RequestInit) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error || "Request failed.");
  return json;
}

export default function SettingsClient() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [name, setName] = useState("");
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const result = await api("/api/dashboard");
      setDrivers(result.drivers);
      setCities(result.cities);
      setPrices(Object.fromEntries(result.cities.map((city: City) => [city.city, String(city.price)])));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load settings.");
    }
  }

  useEffect(() => { void load(); }, []);

  async function addDriver(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api("/api/drivers", { method: "POST", body: JSON.stringify({ name }) });
      setName("");
      setMessage("Driver added.");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not add driver.");
    } finally {
      setBusy(false);
    }
  }

  async function saveDriver(id: string) {
    setBusy(true);
    setError("");
    try {
      await api("/api/drivers/" + id, { method: "PATCH", body: JSON.stringify({ name: editName }) });
      setEditing(null);
      setMessage("Driver updated.");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update driver.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleDriver(driver: Driver) {
    const action = driver.is_active ? "deactivate" : "activate";
    if (!window.confirm(action[0].toUpperCase() + action.slice(1) + " " + driver.name + "? Past deliveries will be kept.")) return;
    setError("");
    try {
      await api("/api/drivers/" + driver.id, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !driver.is_active }),
      });
      setMessage("Driver " + action + "d.");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update driver.");
    }
  }

  async function savePrices() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({
          cities: cities.map((city) => ({ city: city.city, price: Number(prices[city.city]) })),
        }),
      });
      setMessage("Delivery prices saved.");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save prices.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark"><Store size={22} /></span>
          <span>Burger House <span style={{ fontWeight: 400, opacity: .7 }}>· Settings</span></span>
        </div>
        <div className="top-actions"><span className="role-pill">Owner</span></div>
      </header>

      <main className="page">
        <div className="page-heading">
          <div><div className="eyebrow">Owner area</div><h1 className="page-title">Settings</h1></div>
          <a className="secondary-btn" href="/" style={{ display: "inline-flex", alignItems: "center", gap: 7, textDecoration: "none" }}>
            <ArrowLeft size={16} />Back to dashboard
          </a>
        </div>

        {message && <div className="notice success">{message}</div>}
        {error && <div className="notice error">{error}</div>}

        <div className="settings-grid">
          <section className="card">
            <h2 className="card-title"><UserRound size={19} color="var(--wine)" />Manage drivers</h2>
            <form className="inline-form" onSubmit={addDriver}>
              <input className="field" placeholder="Driver name" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} />
              <button className="primary-btn" style={{ width: "auto", whiteSpace: "nowrap", padding: "0 15px" }} disabled={busy || !name.trim()}>
                <Plus size={17} />Add
              </button>
            </form>

            <div style={{ height: 15 }} />
            <div className="driver-list">
              {drivers.length === 0 ? <div className="empty">No drivers yet. Add the first driver above.</div> : drivers.map((driver) => (
                <div className="driver-row" key={driver.id}>
                  <div className="avatar"><UserRound size={17} /></div>
                  <div className="driver-info">
                    {editing === driver.id ? (
                      <input className="field" value={editName} onChange={(event) => setEditName(event.target.value)} autoFocus />
                    ) : (
                      <>
                        <div className="driver-name">{driver.name}</div>
                        <div className="subtle">{driver.is_active ? "Active driver" : "Inactive · past records kept"}</div>
                      </>
                    )}
                  </div>
                  {editing === driver.id ? (
                    <button className="secondary-btn" onClick={() => void saveDriver(driver.id)} disabled={busy} aria-label="Save driver name"><Save size={15} /></button>
                  ) : (
                    <button className="secondary-btn" aria-label="Edit driver" onClick={() => { setEditing(driver.id); setEditName(driver.name); }}><Pencil size={15} /></button>
                  )}
                  <button className="danger-btn" aria-label={driver.is_active ? "Deactivate driver" : "Activate driver"} onClick={() => void toggleDriver(driver)}>
                    <UserRoundX size={15} />
                  </button>
                </div>
              ))}
            </div>
            <p className="subtle" style={{ lineHeight: 1.5, marginTop: 14 }}>
              Drivers are deactivated instead of permanently deleted, so old delivery history and totals remain intact.
            </p>
          </section>

          <section className="card">
            <h2 className="card-title"><Settings size={19} color="var(--wine)" />Delivery prices</h2>
            <p className="subtle" style={{ marginTop: -9, marginBottom: 13 }}>Change the fixed price for each delivery city.</p>
            {cities.map((city) => (
              <div className="price-row" key={city.city}>
                <div><div className="driver-name">{city.city}</div><div className="subtle">Price per delivery</div></div>
                <label style={{ position: "relative" }}>
                  <input
                    aria-label={city.city + " price"} className="field" type="number" min="0" step="0.5"
                    value={prices[city.city] ?? ""}
                    onChange={(event) => setPrices((current) => ({ ...current, [city.city]: event.target.value }))}
                  />
                  <span style={{ position: "absolute", right: 12, top: 14, fontWeight: 800, color: "var(--muted)" }}>₪</span>
                </label>
              </div>
            ))}
            <button className="primary-btn" style={{ marginTop: 17 }} onClick={() => void savePrices()} disabled={busy || cities.length === 0}>
              <Check size={17} />{busy ? "Saving…" : "Save prices"}
            </button>
          </section>
        </div>
      </main>
    </div>
  );
}

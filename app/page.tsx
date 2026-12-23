"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, CalendarDays, Clock3, LogOut, Plus, Settings, Store,
  Trash2, Truck, Users, Wallet,
} from "lucide-react";

type Driver = { id: string; name: string; is_active: boolean };
type Delivery = {
  id: string;
  driver_id: string;
  city: string;
  price: number;
  delivered_at: string;
  drivers?: { name: string } | null;
};
type City = { city: string; price: number };
type DashboardData = { drivers: Driver[]; deliveries: Delivery[]; cities: City[]; date: string };

function localDate() {
  const date = new Date();
  return date.getFullYear() + "-" +
    String(date.getMonth() + 1).padStart(2, "0") + "-" +
    String(date.getDate()).padStart(2, "0");
}

async function api(url: string, options?: RequestInit) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error || "Something went wrong.");
  return json;
}

function Login({ onLogin }: { onLogin: (role: string) => void }) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const result = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ pin }),
      });
      onLogin(result.role);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Login failed.");
      setPin("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-screen">
      <form className="login-card" onSubmit={submit}>
        <div className="login-logo"><Store size={31} /></div>
        <p className="eyebrow">Burger House</p>
        <h1 className="login-title">Delivery Tracker</h1>
        <p className="login-copy">Enter your PIN to open the delivery dashboard.</p>
        <label className="field-label" htmlFor="pin">Access PIN</label>
        <input
          id="pin" className="field pin-input" inputMode="numeric" type="password"
          maxLength={20} autoComplete="current-password" placeholder="••••"
          value={pin} onChange={(event) => setPin(event.target.value)} autoFocus
        />
        <div style={{ height: 14 }} />
        {message && <div className="notice error">{message}</div>}
        <button className="primary-btn" disabled={busy || !pin}>
          {busy ? "Checking…" : "Continue"}
        </button>
        <p className="subtle" style={{ textAlign: "center", marginTop: 17 }}>
          Ask the owner for your access PIN.
        </p>
      </form>
    </main>
  );
}

export default function Home() {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardData | null>(null);
  const [date, setDate] = useState(localDate());
  const [driverId, setDriverId] = useState("");
  const [city, setCity] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async (selectedDate = date) => {
    try {
      const result = await api("/api/dashboard?date=" + selectedDate);
      setData(result);
      setRole((current) => current || "driver");
      setDriverId((current) =>
        result.drivers.some((driver: Driver) => driver.id === current && driver.is_active)
          ? current
          : (result.drivers.find((driver: Driver) => driver.is_active)?.id || "")
      );
      setCity((current) =>
        result.cities.some((item: City) => item.city === current)
          ? current
          : (result.cities[0]?.city || "")
      );
      setError("");
    } catch (caught) {
      if (caught instanceof Error && caught.message.toLowerCase().includes("sign in")) {
        setRole(null);
      } else {
        setError(caught instanceof Error ? caught.message : "Could not load data.");
      }
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => { void load(date); }, [load, date]);

  const activeDrivers = data?.drivers.filter((driver) => driver.is_active) || [];
  const total = useMemo(
    () => data?.deliveries.reduce((sum, delivery) => sum + Number(delivery.price), 0) || 0,
    [data]
  );
  const driverStats = useMemo(() => (data?.drivers || [])
    .map((driver) => {
      const rows = data?.deliveries.filter((delivery) => delivery.driver_id === driver.id) || [];
      return {
        ...driver,
        count: rows.length,
        total: rows.reduce((sum, delivery) => sum + Number(delivery.price), 0),
      };
    })
    .filter((driver) => driver.is_active || driver.count > 0)
    .sort((a, b) => b.total - a.total), [data]);

  async function addDelivery() {
    if (!driverId || !city) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await api("/api/deliveries", {
        method: "POST",
        body: JSON.stringify({ driver_id: driverId, city }),
      });
      setNotice("Delivery added successfully!");
      await load(date);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not add delivery.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteDelivery(id: string) {
    if (!window.confirm("Delete this delivery? This cannot be undone.")) return;
    setNotice("");
    setError("");
    try {
      await api("/api/deliveries/" + id, { method: "DELETE" });
      setNotice("Delivery deleted.");
      await load(date);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete delivery.");
    }
  }

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    setRole(null);
    setData(null);
  }

  if (loading) {
    return <main className="login-screen"><div style={{ color: "white", fontWeight: 800 }}>Loading Burger House…</div></main>;
  }
  if (!role) return <Login onLogin={(nextRole) => { setRole(nextRole); setLoading(true); void load(date); }} />;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark"><Store size={22} /></span>
          <span>Burger House <span style={{ fontWeight: 400, opacity: .7 }}>· Deliveries</span></span>
        </div>
        <div className="top-actions">
          {role === "admin" && <a className="muted-link" href="/settings"><Settings size={16} style={{ verticalAlign: "middle", marginRight: 5 }} />Settings</a>}
          <span className="role-pill">{role === "admin" ? "Owner" : "Driver access"}</span>
          <button onClick={() => void logout()} aria-label="Sign out" className="muted-link" style={{ background: "none", border: 0 }}>
            <LogOut size={17} />
          </button>
        </div>
      </header>

      <main className="page">
        <div className="page-heading">
          <div>
            <div className="eyebrow">Daily operations</div>
            <h1 className="page-title">Delivery dashboard</h1>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--muted)", fontSize: 12, fontWeight: 700 }}>
            <CalendarDays size={17} />
            <input className="date-input" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </label>
        </div>

        {notice && <div className="notice success">{notice}</div>}
        {error && <div className="notice error">{error}</div>}

        <div className="layout-grid">
          <section className="card">
            <h2 className="card-title">
              <span style={{ background: "#fff0e8", color: "var(--wine)", height: 32, width: 32, borderRadius: 10, display: "grid", placeItems: "center" }}>
                <Plus size={20} />
              </span>
              Add delivery
            </h2>

            <div className="field-group">
              <label className="field-label" htmlFor="driver">Delivery person</label>
              <select id="driver" className="select" value={driverId} onChange={(event) => setDriverId(event.target.value)}>
                <option value="">Select driver</option>
                {activeDrivers.map((driver) => <option key={driver.id} value={driver.id}>{driver.name}</option>)}
              </select>
            </div>

            <div className="field-group">
              <span className="field-label">Delivery city</span>
              <div className="city-grid">
                {(data?.cities || []).map((item) => (
                  <button
                    type="button" key={item.city}
                    className={"city-choice " + (city === item.city ? "selected" : "")}
                    onClick={() => setCity(item.city)}
                  >
                    <div className="city-name">{item.city}</div>
                    <div className="city-price">{Number(item.price).toLocaleString()} <small>₪</small></div>
                    {city === item.city && <div style={{ color: "var(--green)", fontSize: 11, fontWeight: 800, marginTop: 3 }}>Selected</div>}
                  </button>
                ))}
              </div>
            </div>

            <button className="primary-btn" onClick={() => void addDelivery()} disabled={busy || !driverId || !city || activeDrivers.length === 0}>
              <Plus size={19} />{busy ? "Adding…" : "Add delivery"}
            </button>
            {activeDrivers.length === 0 && <p className="subtle" style={{ marginTop: 12 }}>No active drivers yet. The owner can add drivers in Settings.</p>}
          </section>

          <section>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-label"><Truck size={15} style={{ verticalAlign: "middle", marginRight: 5 }} />Deliveries</div>
                <div className="stat-value">{data?.deliveries.length || 0}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label"><Wallet size={15} style={{ verticalAlign: "middle", marginRight: 5 }} />Total amount</div>
                <div className="stat-value">{total.toLocaleString()} <small>₪</small></div>
              </div>
              <div className="stat-card">
                <div className="stat-label"><Users size={15} style={{ verticalAlign: "middle", marginRight: 5 }} />Drivers</div>
                <div className="stat-value">{activeDrivers.length}</div>
              </div>
            </div>

            <div className="card section-card">
              <h2 className="card-title"><Activity size={19} color="var(--wine)" />By delivery person</h2>
              {driverStats.length === 0 ? <div className="empty">No drivers added yet.</div> : (
                <div className="driver-list">
                  {driverStats.map((driver) => (
                    <div className="driver-row" key={driver.id}>
                      <div className="avatar">{driver.name.slice(0, 1).toUpperCase()}</div>
                      <div className="driver-info">
                        <div className="driver-name">{driver.name}</div>
                        <div className="subtle">{driver.count} {driver.count === 1 ? "delivery" : "deliveries"}</div>
                      </div>
                      <div className="driver-total">{driver.total.toLocaleString()} ₪</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        <section className="card section-card" style={{ marginTop: 18 }}>
          <h2 className="card-title">
            <Clock3 size={19} color="var(--wine)" />Delivery history
            <span className="subtle" style={{ fontWeight: 500 }}>· {data?.deliveries.length || 0} records</span>
          </h2>
          {!data?.deliveries.length ? <div className="empty">No deliveries for this date. Add the first one above.</div> : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Time</th><th>Delivery person</th><th>City</th><th>Price</th>{role === "admin" && <th />}</tr></thead>
                <tbody>
                  {data.deliveries.map((delivery) => (
                    <tr key={delivery.id}>
                      <td>{new Date(delivery.delivered_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
                      <td>{delivery.drivers?.name || data.drivers.find((driver) => driver.id === delivery.driver_id)?.name || "—"}</td>
                      <td><span className="city-tag">{delivery.city}</span></td>
                      <td style={{ fontWeight: 900 }}>{Number(delivery.price).toLocaleString()} ₪</td>
                      {role === "admin" && <td><button className="danger-btn" aria-label="Delete delivery" onClick={() => void deleteDelivery(delivery.id)}><Trash2 size={15} /></button></td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <p className="subtle" style={{ textAlign: "center", marginTop: 22 }}>Simple delivery tracking · No orders, no customers, just deliveries.</p>
      </main>
    </div>
  );
}

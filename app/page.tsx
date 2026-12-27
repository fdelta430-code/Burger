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
  tip: number;
  delivered_at: string;
  drivers?: { name: string } | null;
};
type City = { city: string; price: number };
type WorkShift = {
  id: string;
  driver_id: string;
  started_at: string;
  ended_at: string | null;
  drivers?: { name: string } | null;
};
type DashboardData = {
  drivers: Driver[];
  deliveries: Delivery[];
  cities: City[];
  shifts: WorkShift[];
  activeShifts: WorkShift[];
  shiftSchemaMissing?: boolean;
  date: string;
};

function displayTime(value: string) {
  return new Date(value).toLocaleTimeString("en-GB", {
    timeZone: "Asia/Jerusalem",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function durationText(start: string, end: string) {
  const minutes = Math.max(0, Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 60000));
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours > 0 ? `${hours}h ${remainder}m` : `${remainder}m`;
}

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
  const [tip, setTip] = useState("0");
  const [editingTipId, setEditingTipId] = useState<string | null>(null);
  const [tipDraft, setTipDraft] = useState("0");
  const [busy, setBusy] = useState(false);
  const [shiftBusy, setShiftBusy] = useState(false);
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
  const selectedDriver = activeDrivers.find((driver) => driver.id === driverId);
  const selectedActiveShift = data?.activeShifts.find((shift) => shift.driver_id === driverId);
  const deliveryFees = useMemo(
    () => data?.deliveries.reduce((sum, delivery) => sum + Number(delivery.price), 0) || 0,
    [data]
  );
  const totalTips = useMemo(
    () => data?.deliveries.reduce((sum, delivery) => sum + Number(delivery.tip || 0), 0) || 0,
    [data]
  );
  const total = deliveryFees + totalTips;
  const driverStats = useMemo(() => (data?.drivers || [])
    .map((driver) => {
      const rows = data?.deliveries.filter((delivery) => delivery.driver_id === driver.id) || [];
      return {
        ...driver,
        count: rows.length,
        fees: rows.reduce((sum, delivery) => sum + Number(delivery.price), 0),
        tips: rows.reduce((sum, delivery) => sum + Number(delivery.tip || 0), 0),
        total: rows.reduce((sum, delivery) => sum + Number(delivery.price) + Number(delivery.tip || 0), 0),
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
        body: JSON.stringify({ driver_id: driverId, city, tip: Number(tip || 0) }),
      });
      setTip("0");
      setNotice("Delivery added successfully!");
      await load(date);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not add delivery.");
    } finally {
      setBusy(false);
    }
  }

  async function startShift() {
    if (!driverId) {
      setError("Select a delivery person first.");
      return;
    }
    setShiftBusy(true);
    setNotice("");
    setError("");
    try {
      await api("/api/shifts", {
        method: "POST",
        body: JSON.stringify({ driver_id: driverId }),
      });
      setNotice("Work shift started.");
      await load(date);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not start shift.");
    } finally {
      setShiftBusy(false);
    }
  }

  async function endShift(id: string) {
    setShiftBusy(true);
    setNotice("");
    setError("");
    try {
      await api("/api/shifts/" + id, { method: "PATCH" });
      setNotice("Work shift ended.");
      await load(date);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not end shift.");
    } finally {
      setShiftBusy(false);
    }
  }

  async function saveTip(id: string) {
    const value = Number(tipDraft);
    if (!Number.isSafeInteger(value) || value < 0) {
      setError("Tip must be a whole number of 0 or more.");
      return;
    }

    setNotice("");
    setError("");
    try {
      await api("/api/deliveries/" + id, {
        method: "PATCH",
        body: JSON.stringify({ tip: value }),
      });
      setEditingTipId(null);
      setNotice("Tip saved.");
      await load(date);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save tip.");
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

            <div className="field-group">
              <label className="field-label" htmlFor="delivery-tip">Tip (optional, ₪)</label>
              <input
                id="delivery-tip"
                className="field"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                pattern="[0-9]*"
                placeholder="0"
                value={tip}
                onChange={(event) => setTip(event.target.value)}
              />
              <p className="subtle">Enter a whole-shekel tip now, or leave 0 and add it later.</p>
            </div>

            <button className="primary-btn" onClick={() => void addDelivery()} disabled={busy || !driverId || !city || activeDrivers.length === 0 || !Number.isSafeInteger(Number(tip || 0)) || Number(tip || 0) < 0}>
              <Plus size={19} />{busy ? "Adding…" : "Add delivery"}
            </button>
            {activeDrivers.length === 0 && <p className="subtle" style={{ marginTop: 12 }}>No active drivers yet. The owner can add drivers in Settings.</p>}

            <div style={{ borderTop: "1px solid var(--line)", marginTop: 20, paddingTop: 17 }}>
              <h3 className="card-title" style={{ marginBottom: 10 }}>
                <Clock3 size={19} color="var(--wine)" />Work shift
              </h3>
              {!selectedDriver ? (
                <p className="subtle">Select a delivery person above to start or finish their shift.</p>
              ) : selectedActiveShift ? (
                <>
                  <div className="notice success" style={{ marginBottom: 12 }}>
                    <strong>{selectedDriver.name}</strong> is currently on shift.
                    <div style={{ marginTop: 4 }}>Started at {displayTime(selectedActiveShift.started_at)}</div>
                  </div>
                  <button className="primary-btn" style={{ background: "#8c2924" }} disabled={shiftBusy} onClick={() => void endShift(selectedActiveShift.id)}>
                    {shiftBusy ? "Saving…" : "End shift"}
                  </button>
                </>
              ) : (
                <>
                  <p className="subtle" style={{ marginBottom: 12 }}>
                    No active shift for <strong>{selectedDriver.name}</strong>.
                  </p>
                  <button className="primary-btn" style={{ background: "var(--green)" }} disabled={shiftBusy || Boolean(data?.shiftSchemaMissing)} onClick={() => void startShift()}>
                    {shiftBusy ? "Saving…" : "Start shift"}
                  </button>
                </>
              )}
              {data?.shiftSchemaMissing && (
                <div className="notice" style={{ marginTop: 10 }}>
                  Work-shift database setup is not complete yet. Run the new SQL migration in Supabase, then refresh.
                </div>
              )}
            </div>
          </section>

          <section>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-label"><Truck size={15} style={{ verticalAlign: "middle", marginRight: 5 }} />Deliveries</div>
                <div className="stat-value">{data?.deliveries.length || 0}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Delivery fees</div>
                <div className="stat-value">{deliveryFees.toLocaleString()} <small>₪</small></div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Tips</div>
                <div className="stat-value">{totalTips.toLocaleString()} <small>₪</small></div>
              </div>
              <div className="stat-card">
                <div className="stat-label"><Wallet size={15} style={{ verticalAlign: "middle", marginRight: 5 }} />Total earnings</div>
                <div className="stat-value">{total.toLocaleString()} <small>₪</small></div>
              </div>
            </div>

            <div className="card section-card">
              <h2 className="card-title"><Clock3 size={19} color="var(--wine)" />Currently on shift</h2>
              {!data?.activeShifts.length ? (
                <div className="empty">No one is currently on shift.</div>
              ) : (
                <div className="driver-list">
                  {data.activeShifts.map((shift) => (
                    <div className="driver-row" key={shift.id}>
                      <div className="avatar">{(shift.drivers?.name || "D").slice(0, 1).toUpperCase()}</div>
                      <div className="driver-info">
                        <div className="driver-name">{shift.drivers?.name || "Driver"}</div>
                        <div className="subtle">Started at {displayTime(shift.started_at)}</div>
                      </div>
                      <span className="city-tag">On shift</span>
                    </div>
                  ))}
                </div>
              )}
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
                        <div className="subtle">
                          {driver.count} {driver.count === 1 ? "delivery" : "deliveries"} · fees {driver.fees.toLocaleString()} ₪ + tips {driver.tips.toLocaleString()} ₪
                        </div>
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
                <thead><tr><th>Time</th><th>Delivery person</th><th>City</th><th>Delivery fee</th><th>Tip</th><th>Total</th>{role === "admin" && <th />}</tr></thead>
                <tbody>
                  {data.deliveries.map((delivery) => (
                    <tr key={delivery.id}>
                      <td>{new Date(delivery.delivered_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
                      <td>{delivery.drivers?.name || data.drivers.find((driver) => driver.id === delivery.driver_id)?.name || "—"}</td>
                      <td><span className="city-tag">{delivery.city}</span></td>
                      <td style={{ fontWeight: 800 }}>{Number(delivery.price).toLocaleString()} ₪</td>
                      <td>
                        {editingTipId === delivery.id ? (
                          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                            <input
                              aria-label="Tip amount in whole shekels"
                              className="field"
                              style={{ width: 76, minHeight: 36, padding: "6px 8px" }}
                              type="number"
                              inputMode="numeric"
                              min="0"
                              step="1"
                              value={tipDraft}
                              onChange={(event) => setTipDraft(event.target.value)}
                            />
                            <button className="secondary-btn" style={{ padding: "8px 9px" }} onClick={() => void saveTip(delivery.id)}>Save</button>
                            <button className="secondary-btn" style={{ padding: "8px 9px" }} onClick={() => setEditingTipId(null)}>Cancel</button>
                          </div>
                        ) : (
                          <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                            <strong>{Number(delivery.tip || 0).toLocaleString()} ₪</strong>
                            <button
                              className="secondary-btn"
                              style={{ padding: "7px 9px", fontSize: 11 }}
                              onClick={() => { setEditingTipId(delivery.id); setTipDraft(String(delivery.tip || 0)); }}
                            >
                              {Number(delivery.tip || 0) > 0 ? "Edit tip" : "Add tip"}
                            </button>
                          </div>
                        )}
                      </td>
                      <td style={{ fontWeight: 900, color: "var(--green)" }}>
                        {(Number(delivery.price) + Number(delivery.tip || 0)).toLocaleString()} ₪
                      </td>
                      {role === "admin" && <td><button className="danger-btn" aria-label="Delete delivery" onClick={() => void deleteDelivery(delivery.id)}><Trash2 size={15} /></button></td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="card section-card" style={{ marginTop: 18 }}>
          <h2 className="card-title"><Clock3 size={19} color="var(--wine)" />Work shift history</h2>
          {!data?.shifts.length ? (
            <div className="empty">No shifts started on this date.</div>
          ) : (
            <div className="table-wrap">
              <table style={{ minWidth: 560 }}>
                <thead><tr><th>Driver</th><th>Start</th><th>Finish</th><th>Duration</th><th>Status</th></tr></thead>
                <tbody>
                  {data.shifts.map((shift) => (
                    <tr key={shift.id}>
                      <td>{shift.drivers?.name || data.drivers.find((driver) => driver.id === shift.driver_id)?.name || "—"}</td>
                      <td>{displayTime(shift.started_at)}</td>
                      <td>{shift.ended_at ? displayTime(shift.ended_at) : "—"}</td>
                      <td>{durationText(shift.started_at, shift.ended_at || new Date().toISOString())}</td>
                      <td>{shift.ended_at ? <span className="city-tag">Finished</span> : <span className="city-tag">In progress</span>}</td>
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

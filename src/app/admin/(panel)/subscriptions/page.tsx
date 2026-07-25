'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Card } from '@/components/ui/Card';
import adminApi from '@/lib/adminApi';

/* ─── Helpers ── */
function Label({ text }: { text: string }) {
  return <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>{text}</div>;
}
function StatusPill({ status }: { status?: string }) {
  const active = status === 'active';
  return (
    <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: active ? 'rgba(52,211,153,0.12)' : 'rgba(248,113,113,0.12)', color: active ? '#34d399' : '#f87171', border: `1px solid ${active ? 'rgba(52,211,153,0.3)' : 'rgba(248,113,113,0.3)'}` }}>
      {(status || 'unknown').toUpperCase()}
    </span>
  );
}

type Tab = 'Subscriptions' | 'Plans' | 'Analytics';

export default function AdminSubscriptionsPage() {
  const [tab, setTab] = useState<Tab>('Subscriptions');
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const toast = (text: string, ok: boolean) => { setMsg({ text, ok }); setTimeout(() => setMsg(null), 4000); };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } } input::placeholder { color: rgba(255,255,255,0.3); }`}</style>

      <div>
        <h1 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Subscription Control Centre</h1>
        <p style={{ color: 'rgba(255,255,255,0.5)', margin: 0, fontSize: 14 }}>Manage platform subscriptions, control global plans, and review analytics.</p>
      </div>

      {msg && (
        <div style={{ position: 'fixed', top: 24, left: '50%', transform: 'translateX(-50%)', zIndex: 9999, padding: '12px 20px', borderRadius: 10, background: msg.ok ? 'rgba(52,211,153,0.15)' : 'rgba(239,68,68,0.15)', border: `1px solid ${msg.ok ? '#34d399' : '#f87171'}`, color: msg.ok ? '#34d399' : '#f87171', fontSize: 13, fontWeight: 500 }}>
          {msg.ok ? '✓' : '⚠'} {msg.text}
        </div>
      )}

      {/* ── Tab Bar ── */}
      <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 14 }}>
        {(['Subscriptions', 'Plans', 'Analytics'] as Tab[]).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{ padding: '7px 20px', borderRadius: 24, fontSize: 13, fontWeight: 500, cursor: 'pointer', transition: 'all 0.15s', background: tab === t ? '#fff' : 'transparent', color: tab === t ? '#000' : 'rgba(255,255,255,0.6)', border: tab === t ? 'none' : '1px solid rgba(255,255,255,0.1)' }}>{t}</button>
        ))}
      </div>

      {tab === 'Subscriptions' && <AllSubscriptionsTab toast={toast} />}
      {tab === 'Plans' && <PlansTab toast={toast} />}
      {tab === 'Analytics' && <AnalyticsTab />}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SUBSCRIPTIONS TAB — paginated table of all user subscriptions
════════════════════════════════════════════════════════════════ */
function AllSubscriptionsTab({ toast }: { toast: (t: string, ok: boolean) => void }) {
  const [subs, setSubs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const pageSize = 20;

  // inline control state
  const [extendTarget, setExtendTarget] = useState<string | null>(null);
  const [extendDays, setExtendDays] = useState('30');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await adminApi.get('/admin/subscriptions', { params: { limit: pageSize, offset: page * pageSize } });
      setSubs(r.data.subscriptions || []);
      setTotal(r.data.total || 0);
    } catch { /* */ } finally { setLoading(false); }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const cancel = async (subId: string) => {
    if (!confirm('Soft-cancel this subscription?')) return;
    try { await adminApi.post(`/admin/subscriptions/cancel/${subId}`); toast('Subscription cancelled.', true); load(); }
    catch (e: any) { toast(e?.response?.data?.detail || 'Failed.', false); }
  };

  const activate = async (subId: string) => {
    if (!confirm('Activate/Reactivate this subscription?')) return;
    try { await adminApi.post(`/admin/subscriptions/activate/${subId}`); toast('Subscription activated successfully.', true); load(); }
    catch (e: any) { toast(e?.response?.data?.detail || 'Failed.', false); }
  };

  const resetUsage = async (subId: string) => {
    if (!confirm('Reset all usage counters?')) return;
    try { await adminApi.post(`/admin/subscriptions/reset_usage/${subId}`); toast('Usage reset.', true); load(); }
    catch (e: any) { toast(e?.response?.data?.detail || 'Failed.', false); }
  };

  const extend = async (subId: string) => {
    try {
      await adminApi.post('/admin/subscriptions/extend', { subscription_id: subId, days: Number(extendDays) });
      toast(`Extended by ${extendDays} days.`, true); setExtendTarget(null); load();
    } catch (e: any) { toast(e?.response?.data?.detail || 'Failed.', false); }
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>{total} subscriptions in system</span>
        <button onClick={load} style={{ padding: '7px 16px', borderRadius: 8, background: 'rgba(124,109,240,0.12)', border: '1px solid rgba(124,109,240,0.25)', color: '#a78bfa', fontSize: 13, cursor: 'pointer' }}>↻ Refresh</button>
      </div>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead style={{ background: 'rgba(255,255,255,0.02)' }}>
              <tr>
                {['User', 'Plan', 'Status', 'Start', 'End', 'API Used', 'Tokens Used', 'Actions'].map((h, i) => (
                  <th key={h} style={{ padding: '13px 18px', textAlign: i === 7 ? 'right' : 'left', fontSize: 11, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: '1px solid rgba(255,255,255,0.06)', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ padding: 40, textAlign: 'center', color: 'rgba(255,255,255,0.4)' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 26, height: 26, border: '2px solid rgba(124,109,240,0.3)', borderTopColor: '#7c6df0', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                    Loading subscriptions…
                  </div>
                </td></tr>
              ) : subs.length === 0 ? (
                <tr><td colSpan={8} style={{ padding: 40, textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>No subscriptions found.</td></tr>
              ) : subs.map(s => (
                <React.Fragment key={s.subscription_id}>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '12px 18px' }}>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{s.user?.full_name || '—'}</div>
                      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>{s.user?.email || '—'}</div>
                    </td>
                    <td style={{ padding: '12px 18px' }}>
                      <span style={{ padding: '3px 10px', borderRadius: 6, background: 'rgba(124,109,240,0.12)', color: '#a78bfa', fontSize: 12 }}>{s.subscription_package_code || s.user?.subscription_plan || '—'}</span>
                    </td>
                    <td style={{ padding: '12px 18px' }}><StatusPill status={s.status} /></td>
                    <td style={{ padding: '12px 18px', color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>{s.start_date ? new Date(s.start_date).toLocaleDateString() : '—'}</td>
                    <td style={{ padding: '12px 18px', color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>{s.end_date ? new Date(s.end_date).toLocaleDateString() : '—'}</td>
                    <td style={{ padding: '12px 18px', color: 'rgba(255,255,255,0.6)' }}>{(s.user_api ?? 0).toLocaleString()}</td>
                    <td style={{ padding: '12px 18px', color: '#a78bfa' }}>{(s.user_token ?? 0).toLocaleString()}</td>
                    <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                        <button onClick={() => setExtendTarget(extendTarget === s.subscription_id ? null : s.subscription_id)} style={{ padding: '4px 10px', borderRadius: 6, background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.25)', color: '#34d399', fontSize: 11, cursor: 'pointer' }}>Extend</button>
                        <button onClick={() => resetUsage(s.subscription_id)} style={{ padding: '4px 10px', borderRadius: 6, background: 'rgba(251,146,60,0.1)', border: '1px solid rgba(251,146,60,0.25)', color: '#fb923c', fontSize: 11, cursor: 'pointer' }}>Reset</button>
                        {s.status === 'active' ? (
                          <button onClick={() => cancel(s.subscription_id)} style={{ padding: '4px 10px', borderRadius: 6, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171', fontSize: 11, cursor: 'pointer' }}>Cancel</button>
                        ) : (
                          <button onClick={() => activate(s.subscription_id)} style={{ padding: '4px 10px', borderRadius: 6, background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.25)', color: '#34d399', fontSize: 11, cursor: 'pointer' }}>Activate</button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {extendTarget === s.subscription_id && (
                    <tr style={{ background: 'rgba(52,211,153,0.03)', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td colSpan={8} style={{ padding: '12px 18px' }}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>Extend by:</span>
                          {['30', '60', '90', '180', '365'].map(d => (
                            <button key={d} onClick={() => setExtendDays(d)} style={{ padding: '5px 12px', borderRadius: 6, fontSize: 12, cursor: 'pointer', background: extendDays === d ? 'rgba(52,211,153,0.2)' : 'rgba(255,255,255,0.05)', border: `1px solid ${extendDays === d ? '#34d399' : 'rgba(255,255,255,0.1)'}`, color: extendDays === d ? '#34d399' : '#e5e5e5' }}>{d}d</button>
                          ))}
                          <button onClick={() => extend(s.subscription_id)} style={{ padding: '5px 14px', borderRadius: 6, background: 'rgba(52,211,153,0.15)', border: '1px solid rgba(52,211,153,0.35)', color: '#34d399', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>Confirm +{extendDays} days</button>
                          <button onClick={() => setExtendTarget(null)} style={{ padding: '5px 10px', borderRadius: 6, background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.4)', fontSize: 12, cursor: 'pointer' }}>✕</button>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div style={{ padding: '12px 20px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, color: 'rgba(255,255,255,0.4)' }}>
            <span>Page {page + 1} of {totalPages} ({total} total)</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)} style={{ padding: '5px 14px', borderRadius: 6, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: page === 0 ? 'rgba(255,255,255,0.2)' : '#fff', cursor: page === 0 ? 'default' : 'pointer' }}>← Prev</button>
              <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} style={{ padding: '5px 14px', borderRadius: 6, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: page >= totalPages - 1 ? 'rgba(255,255,255,0.2)' : '#fff', cursor: page >= totalPages - 1 ? 'default' : 'pointer' }}>Next →</button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   PLANS TAB — view all DimSubscriptionPackages
   and support adding/editing package plans dynamically.
════════════════════════════════════════════════════════════════ */
function PlansTab({ toast }: { toast: (t: string, ok: boolean) => void }) {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPlan, setEditingPlan] = useState<any | null>(null);
  const [showModal, setShowModal] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await adminApi.get('/admin/plans');
      setPlans(r.data.plans || []);
    } catch { /* */ } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: 'rgba(255,255,255,0.4)' }}>Loading plans…</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>{plans.length} plans in DimSubscriptionPackages</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => { setEditingPlan(null); setShowModal(true); }} style={{ padding: '7px 16px', borderRadius: 8, background: '#7c6df0', border: 'none', color: '#fff', fontSize: 13, cursor: 'pointer', fontWeight: 500 }}>+ Add Plan</button>
          <button onClick={load} style={{ padding: '7px 14px', borderRadius: 8, background: 'rgba(124,109,240,0.12)', border: '1px solid rgba(124,109,240,0.25)', color: '#a78bfa', fontSize: 13, cursor: 'pointer' }}>↻ Refresh</button>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
        {plans.map(p => (
          <div key={p.subscription_id || p.subscription_code} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14, padding: 24, display: 'flex', flexDirection: 'column', gap: 12, position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 18 }}>{p.package_name || p.subscription_name || p.subscription_code}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#a78bfa' }}>${p.price}<span style={{ fontSize: 12, fontWeight: 400, color: 'rgba(255,255,255,0.4)' }}>/{p.renewal_period === 'Yearly' ? 'yr' : 'mo'}</span></div>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <span style={{ padding: '4px 10px', borderRadius: 6, background: 'rgba(124,109,240,0.1)', color: '#a78bfa', fontSize: 12, fontFamily: 'monospace' }}>{p.subscription_code}</span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>{p.renewal_period}</span>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: 'rgba(255,255,255,0.5)', lineHeight: 1.4 }}>{p.description || 'No description provided.'}</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', fontSize: 13, borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 12, marginTop: 4 }}>
              {[
                ['Workspaces', p.workspaces],
                ['API Keys Limit', p.api_keys_limit],
                ['Doc Upload Limit', p.document_upload_limit],
                ['Query Limit', p.query_limit],
                ['Max Tokens', (p.max_tokens || 0).toLocaleString()],
                ['Analytics Tier', p.analytics || 'No'],
                ['Support Tier', p.support || 'None'],
                ['Paddle Product', p.paddle_product_id ? 'Configured' : '—'],
              ].map(([k, v]) => (
                <div key={k as string}>
                  <Label text={k as string} />
                  <div style={{ fontWeight: 500 }}>{v ?? '—'}</div>
                </div>
              ))}
            </div>
            <button onClick={() => { setEditingPlan(p); setShowModal(true); }} style={{ marginTop: 12, width: '100%', padding: '6px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: '#fff', fontSize: 12, cursor: 'pointer', fontWeight: 500, transition: 'all 0.15s' }}>Edit Plan</button>
          </div>
        ))}
        {plans.length === 0 && (
          <div style={{ gridColumn: '1/-1', padding: 40, textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>No plans configured in DimSubscriptionPackages.</div>
        )}
      </div>

      {showModal && (
        <PlanFormModal plan={editingPlan} onClose={() => setShowModal(false)} onSave={() => { setShowModal(false); load(); }} toast={toast} />
      )}
    </div>
  );
}

function PlanFormModal({ plan, onClose, onSave, toast }: { plan?: any; onClose: () => void; onSave: () => void; toast: (t: string, ok: boolean) => void }) {
  const [formData, setFormData] = useState({
    subscription_code:     plan?.subscription_code || '',
    package_name:          plan?.package_name || plan?.subscription_name || '',
    price:                 plan?.price ?? 10,
    document_upload_limit: plan?.document_upload_limit ?? 5,
    query_limit:           plan?.query_limit ?? 100,
    workspaces:            plan?.workspaces ?? 3,
    support:               plan?.support || 'Email Only',
    api_requests_limit:    plan?.api_requests_limit ?? 1000,
    max_tokens:            plan?.max_tokens ?? 50000,
    analytics:             plan?.analytics || 'No',
    api_keys_limit:        plan?.api_keys_limit ?? 3,
    renewal_period:        plan?.renewal_period || 'Monthly',
    description:           plan?.description || '',
    paddle_product_id:     plan?.paddle_product_id || '',
    paddle_price_id:       plan?.paddle_price_id || '',
  });

  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.subscription_code || !formData.package_name) {
      toast('Please enter Plan Code and Package Name.', false);
      return;
    }
    setSaving(true);
    try {
      if (plan?.subscription_id) {
        // Edit mode
        await adminApi.put(`/admin/plans/${plan.subscription_id}`, formData);
        toast('Subscription plan updated successfully.', true);
      } else {
        // Create mode
        await adminApi.post('/admin/plans', formData);
        toast('New subscription plan created successfully.', true);
      }
      onSave();
    } catch (err: any) {
      toast(err?.response?.data?.detail || 'Failed to save plan.', false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}>
      <div style={{ background: '#0d0d14', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, width: '100%', maxWidth: 640, maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{plan ? 'Edit Subscription Plan' : 'Add New Subscription Plan'}</h2>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.4)', fontSize: 20, cursor: 'pointer' }}>✕</button>
        </div>
        <form onSubmit={handleSubmit} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>Plan Code (Unique ID)</label>
              <input type="text" disabled={!!plan} value={formData.subscription_code} onChange={e => setFormData({ ...formData, subscription_code: e.target.value })} placeholder="e.g. BP-01" style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 13 }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>Package Name</label>
              <input type="text" value={formData.package_name} onChange={e => setFormData({ ...formData, package_name: e.target.value })} placeholder="e.g. Basic Plan" style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 13 }} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>Price ($)</label>
              <input type="number" step="0.01" value={formData.price} onChange={e => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })} style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 13 }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>Renewal Period</label>
              <select value={formData.renewal_period} onChange={e => setFormData({ ...formData, renewal_period: e.target.value })} style={{ width: '100%', background: '#0d0d14', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 13 }}>
                <option value="Monthly">Monthly</option>
                <option value="Yearly">Yearly</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>Workspaces</label>
              <input type="number" value={formData.workspaces} onChange={e => setFormData({ ...formData, workspaces: parseInt(e.target.value) || 0 })} style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 13 }} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>Doc Upload Limit</label>
              <input type="number" value={formData.document_upload_limit} onChange={e => setFormData({ ...formData, document_upload_limit: parseInt(e.target.value) || 0 })} style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 13 }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>Query Limit</label>
              <input type="number" value={formData.query_limit} onChange={e => setFormData({ ...formData, query_limit: parseInt(e.target.value) || 0 })} style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 13 }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>API Keys Limit</label>
              <input type="number" value={formData.api_keys_limit} onChange={e => setFormData({ ...formData, api_keys_limit: parseInt(e.target.value) || 0 })} style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 13 }} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>Max Tokens</label>
              <input type="number" value={formData.max_tokens} onChange={e => setFormData({ ...formData, max_tokens: parseInt(e.target.value) || 0 })} style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 13 }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>Analytics Tier</label>
              <select value={formData.analytics} onChange={e => setFormData({ ...formData, analytics: e.target.value })} style={{ width: '100%', background: '#0d0d14', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 13 }}>
                <option value="No">No</option>
                <option value="Yes">Yes</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>Support Tier</label>
              <select value={formData.support} onChange={e => setFormData({ ...formData, support: e.target.value })} style={{ width: '100%', background: '#0d0d14', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 13 }}>
                <option value="Email Only">Email Only</option>
                <option value="24/7 Chat">24/7 Chat</option>
                <option value="Priority Email">Priority Email</option>
                <option value="Dedicated Support">Dedicated Support</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>Paddle Product ID</label>
              <input type="text" value={formData.paddle_product_id} onChange={e => setFormData({ ...formData, paddle_product_id: e.target.value })} placeholder="e.g. pro_01kvy..." style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 13 }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>Paddle Price ID</label>
              <input type="text" value={formData.paddle_price_id} onChange={e => setFormData({ ...formData, paddle_price_id: e.target.value })} placeholder="e.g. pri_01kvy..." style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 13 }} />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>Description</label>
            <textarea rows={3} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="Short summary of this tier..." style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 13, resize: 'vertical' }} />
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 12 }}>
            <button type="button" onClick={onClose} style={{ padding: '8px 16px', borderRadius: 8, background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.6)', fontSize: 13, cursor: 'pointer' }}>Cancel</button>
            <button type="submit" disabled={saving} style={{ padding: '8px 20px', borderRadius: 8, background: '#7c6df0', border: 'none', color: '#fff', fontSize: 13, cursor: saving ? 'default' : 'pointer', fontWeight: 600 }}>{saving ? 'Saving…' : 'Save Plan'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   ANALYTICS TAB — plan distribution + aggregate usage
════════════════════════════════════════════════════════════════ */
function AnalyticsTab() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  useEffect(() => {
    adminApi.get('/admin/analytics/overview', { params: { days: 30 } })
      .then(r => { setData(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '300px', flexDirection: 'column', gap: 16 }}>
      <div style={{ width: 36, height: 36, border: '2px solid rgba(124,109,240,0.3)', borderTopColor: '#7c6df0', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 14 }}>Loading analytics stream…</span>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
  if (!data) return <div style={{ padding: 24, color: '#f87171' }}>⚠ Failed to load platform analytics.</div>;

  const dist: Record<string, number> = data.plan_distribution || {};
  const totalPlanUsers = Object.values(dist).reduce((a, b) => a + b, 0) || 1;

  // Custom colors for plans
  const planColors: Record<string, string> = {
    'Free': '#94a3b8',   // Slate
    'BP-01': '#34d399',  // Green/active
  };

  const getPlanColor = (plan: string, idx: number) => {
    if (planColors[plan]) return planColors[plan];
    const defaultColors = ['#7c6df0', '#fb923c', '#f87171', '#a78bfa', '#60a5fa'];
    return defaultColors[idx % defaultColors.length];
  };

  const statCards = [
    { label: 'Total Users', value: (data.growth?.total_users ?? 0).toLocaleString(), icon: '👥', color: '#fff', desc: 'Total registered accounts' },
    { label: 'New Users (30d)', value: (data.growth?.new_users ?? 0).toLocaleString(), icon: '📈', color: '#34d399', desc: 'Accounts created this month' },
    { label: 'New Workspaces (30d)', value: (data.growth?.new_workspaces ?? 0).toLocaleString(), icon: '🏢', color: '#a78bfa', desc: 'Workspaces created this month' },
    { label: 'Total API Calls', value: (data.usage_totals?.api_calls ?? 0).toLocaleString(), icon: '🔌', color: '#34d399', desc: 'Lifetime API queries processed' },
    { label: 'Total Tokens', value: (data.usage_totals?.tokens ?? 0).toLocaleString(), icon: '⚡', color: '#a78bfa', desc: 'Model tokens consumed' },
    { label: 'Total Documents', value: (data.usage_totals?.documents ?? 0).toLocaleString(), icon: '📄', color: '#fb923c', desc: 'Files stored in system storage' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* Overview insights panel */}
      <div style={{ 
        background: 'linear-gradient(135deg, rgba(124, 109, 240, 0.15) 0%, rgba(124, 109, 240, 0.02) 100%)', 
        border: '1px solid rgba(124, 109, 240, 0.3)', 
        borderRadius: 16, 
        padding: '20px 24px',
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        boxShadow: '0 8px 32px rgba(124, 109, 240, 0.05)'
      }}>
        <div style={{ fontSize: 32 }}>💡</div>
        <div>
          <h4 style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 600, color: '#a78bfa' }}>Platform Health & Subscription Status</h4>
          <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.7)', lineHeight: 1.5 }}>
            Analytics are refreshed in real-time. Currently, <strong>{dist['BP-01'] || 0}</strong> user is on an active premium package, and <strong>{dist['Free'] || 0}</strong> users are on the free tier. Platform query activity is stable.
          </p>
        </div>
      </div>

      {/* Stat summary grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        {statCards.map(({ label, value, icon, color, desc }) => {
          const isHovered = hoveredCard === label;
          return (
            <div 
              key={label} 
              onMouseEnter={() => setHoveredCard(label)}
              onMouseLeave={() => setHoveredCard(null)}
              style={{ 
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.01) 100%)', 
                border: isHovered ? '1px solid rgba(124, 109, 240, 0.4)' : '1px solid rgba(255, 255, 255, 0.07)', 
                borderRadius: 14, 
                padding: '20px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                transform: isHovered ? 'translateY(-3px)' : 'none',
                boxShadow: isHovered ? '0 12px 24px rgba(124, 109, 240, 0.08)' : 'none'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'rgba(255,255,255,0.4)' }}>{label}</span>
                <span style={{ fontSize: 18, filter: isHovered ? 'grayscale(0)' : 'grayscale(0.3)', transition: 'all 0.2s' }}>{icon}</span>
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, color, transition: 'all 0.2s' }}>{value}</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 2 }}>{desc}</div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        {/* Plan distribution card */}
        <Card style={{ padding: 24, background: 'linear-gradient(180deg, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0.005) 100%)', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <span style={{ fontSize: 16 }}>📊</span>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Plan Distribution</h3>
          </div>
          {Object.entries(dist).length === 0 ? (
            <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: 13, padding: 20, textAlign: 'center' }}>No subscription tier data available.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {Object.entries(dist).map(([plan, count], idx) => {
                const color = getPlanColor(plan, idx);
                const percent = ((count / totalPlanUsers) * 100).toFixed(0);
                return (
                  <div key={plan} style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.03)', borderRadius: 12, padding: '14px 16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8, alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, boxShadow: `0 0 8px ${color}` }} />
                        <span style={{ fontWeight: 600, color: '#fff' }}>{plan}</span>
                      </div>
                      <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>
                        <strong>{count}</strong> {count === 1 ? 'user' : 'users'} ({percent}%)
                      </span>
                    </div>
                    <div style={{ height: 6, background: 'rgba(255,255,255,0.05)', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${percent}%`, background: `linear-gradient(90deg, ${color}cc, ${color})`, borderRadius: 3, transition: 'width 0.8s ease-out' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Activity breakdown card */}
        {data.activity_breakdown && Object.keys(data.activity_breakdown).length > 0 && (
          <Card style={{ padding: 24, background: 'linear-gradient(180deg, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0.005) 100%)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
              <span style={{ fontSize: 16 }}>⚡</span>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>System Event Categories (Last 30 Days)</h3>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {Object.entries(data.activity_breakdown).map(([cat, count]) => (
                <div key={cat} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 12, padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <Label text={cat} />
                  <div style={{ fontSize: 24, fontWeight: 700, color: '#a78bfa' }}>{(count as number).toLocaleString()}</div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

    </div>
  );
}

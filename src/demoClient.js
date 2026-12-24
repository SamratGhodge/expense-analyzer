/**
 * demoClient.js
 * -------------
 * A tiny in-memory stand-in for the Supabase client. It supports only the calls
 * this app makes, so visitors can try every page without an account. Nothing is
 * sent anywhere: a page refresh restores the sample data.
 */

const FLAG = 'ea_demo';
export const DEMO_USER = {
  id: 'demo-user',
  email: 'demo@example.com',
  email_confirmed_at: '2026-01-01T00:00:00Z',
};

let demoOn = false;
try {
  demoOn = sessionStorage.getItem(FLAG) === '1';
} catch {
  demoOn = false; // storage can be blocked; the demo still works until refresh
}

const listeners = new Set();
let rows = null;
let nextId = 1;

export const isDemoActive = () => demoOn;

const session = () => (demoOn ? { user: DEMO_USER } : null);

function setDemo(on) {
  demoOn = on;
  rows = null;
  try {
    if (on) sessionStorage.setItem(FLAG, '1');
    else sessionStorage.removeItem(FLAG);
  } catch {
    // ignore blocked storage
  }
  listeners.forEach((fn) => fn(on ? 'SIGNED_IN' : 'SIGNED_OUT', session()));
}

export const startDemo = () => setDemo(true);

export function onDemoChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// [day of month, category, description, payment mode, amount]
const MONTHLY = [
  [2, 'Bills', 'Hostel wifi recharge', 'UPI', 499],
  [3, 'Food', 'Swiggy order', 'UPI', 320],
  [5, 'Transport', 'Uber trip', 'UPI', 240],
  [7, 'Food', 'BigBasket groceries', 'Card', 1150],
  [9, 'Entertainment', 'Netflix', 'Card', 199],
  [12, 'Shopping', 'Amazon order', 'Card', 1290],
  [14, 'Food', 'Zomato order', 'UPI', 410],
  [18, 'Transport', 'IRCTC ticket', 'UPI', 780],
  [21, 'Food', 'Cafe', 'Cash', 260],
  [25, 'Bills', 'Airtel postpaid bill', 'UPI', 599],
];
// Oldest month first; the last value is the current month
const MONTH_FACTORS = [0.9, 1.0, 0.95, 1.1, 1.15, 1.2];

/** Six months of sample transactions ending today. */
export function buildSampleRows(today = new Date()) {
  const out = [];
  MONTH_FACTORS.forEach((factor, i) => {
    const back = MONTH_FACTORS.length - 1 - i;
    const month = new Date(today.getFullYear(), today.getMonth() - back, 1);
    const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
    for (const [day, category, description, payment_mode, base] of MONTHLY) {
      if (back === 0 && day > today.getDate()) continue;
      const boost = back === 0 && category === 'Food' ? 1.6 : 1;
      out.push({
        id: `demo-${nextId++}`,
        user_id: DEMO_USER.id,
        category,
        description,
        payment_mode,
        amount: Math.round(base * factor * boost),
        txn_date: `${key}-${String(day).padStart(2, '0')}`,
      });
    }
  });
  return out;
}

class Query {
  constructor(table) {
    this.table = table;
    this.action = 'select';
    this.filters = [];
    this.one = false;
  }
  select() { return this; }
  insert(payload) { this.action = 'insert'; this.payload = payload; return this; }
  update(payload) { this.action = 'update'; this.payload = payload; return this; }
  upsert() { this.action = 'none'; return this; }
  delete() { this.action = 'delete'; return this; }
  eq(column, value) { this.filters.push([column, value]); return this; }
  single() { this.one = true; return this; }

  run() {
    if (this.table === 'profiles') {
      return { data: this.one ? { email_verified: true } : [], error: null };
    }
    rows ??= buildSampleRows();
    const hit = (row) => this.filters.every(([c, v]) => row[c] === v);
    if (this.action === 'insert') {
      const added = [].concat(this.payload).map((r) => ({ ...r, id: `demo-${nextId++}` }));
      rows = [...rows, ...added];
      return { data: added, error: null };
    }
    if (this.action === 'update') {
      rows = rows.map((r) => (hit(r) ? { ...r, ...this.payload } : r));
      return { data: null, error: null };
    }
    if (this.action === 'delete') {
      rows = rows.filter((r) => !hit(r));
      return { data: null, error: null };
    }
    return { data: rows.filter(hit).map((r) => ({ ...r })), error: null };
  }
  then(resolve, reject) {
    return Promise.resolve(this.run()).then(resolve, reject);
  }
}

const unavailable = async () => ({
  data: { user: null, session: null },
  error: { message: 'Accounts are not available here. Use "Try the demo" instead.' },
});

export const demoClient = {
  from: (table) => new Query(table),
  auth: {
    getSession: async () => ({ data: { session: session() } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signOut: async () => { setDemo(false); return { error: null }; },
    signInWithOtp: unavailable,
    signInWithPassword: unavailable,
    signUp: unavailable,
    verifyOtp: unavailable,
    resend: unavailable,
    updateUser: unavailable,
  },
};

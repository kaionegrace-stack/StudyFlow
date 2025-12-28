'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import axios from 'axios';

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [goals, setGoals] = useState('');
  const [plans, setPlans] = useState<any[]>([]);

  useEffect(() => {
    const session = supabase.auth.getSession().then(r => r.data.session);
    supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user));
    session.then(s => setUser(s?.user));
    fetchPlans();
  }, []);

  async function fetchPlans() {
    const { data } = await supabase
      .from('study_plans')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);
    setPlans(data || []);
  }

  async function generatePlan() {
    if (!user) {
      alert('Sign in first');
      return;
    }
    const res = await axios.post('/api/openai/generate-plan', { goals });
    if (res.data?.plan) {
      // refresh plans
      fetchPlans();
    }
  }

  async function signIn() {
    await supabase.auth.signInWithOAuth({ provider: 'github' });
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUser(null);
  }

  return (
    <div>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>StudyFlow</h1>
        <div>
          {user ? (
            <button onClick={signOut}>Sign out</button>
          ) : (
            <button onClick={signIn}>Sign in</button>
          )}
        </div>
      </header>

      <section style={{ marginTop: 20 }}>
        <h2>Create AI Study Plan</h2>
        <textarea value={goals} onChange={e => setGoals(e.target.value)} placeholder="Describe your goals, timeline, hours per week..." style={{ width: '100%', minHeight: 120 }} />
        <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
          <button onClick={generatePlan}>Generate plan (OpenAI)</button>
        </div>
      </section>

      <section style={{ marginTop: 40 }}>
        <h2>Your plans</h2>
        {plans.length === 0 && <div>No plans yet</div>}
        <ul>
          {plans.map(p => (
            <li key={p.id} style={{ marginBottom: 12, border: '1px solid #eee', padding: 12 }}>
              <h3>{p.title}</h3>
              <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(p.plan, null, 2)}</pre>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
import { NextRequest, NextResponse } from 'next/server';
import { serverSupabase } from '../../../lib/serverSupabase';
import fetch from 'node-fetch';

const OPENAI_KEY = process.env.OPENAI_API_KEY!;

export async function POST(req: NextRequest) {
  const { goals } = await req.json();
  const session = await serverSupabase.auth.getUser();
  const user = session?.data?.user;
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  // Compose prompt
  const prompt = `You are StudyFlow AI. Given these user goals produce a structured study plan JSON with:
- title
- duration_weeks
- milestones: [{title, weeks, objectives: [..], recommended_hours_per_week}]
- weekly_tasks: [{week_number, tasks: [{title, description, estimated_hours}]}]

User goals:
${goals}

Return ONLY JSON.`;

  // Call OpenAI completions (chat)
  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${OPENAI_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-4o-mini', // change to available model in your account
      messages: [{ role: 'system', content: 'You are a helpful study planner.' }, { role: 'user', content: prompt }],
      max_tokens: 1200,
      temperature: 0.2
    })
  });

  if (!resp.ok) {
    const txt = await resp.text();
    return NextResponse.json({ error: 'OpenAI failed', detail: txt }, { status: 500 });
  }

  const data = await resp.json();
  const raw = data.choices?.[0]?.message?.content || data.choices?.[0]?.text;

  // Try parse JSON from model
  let plan;
  try {
    plan = JSON.parse(raw);
  } catch (e) {
    // if model returns text, wrap into a basic structure
    plan = { title: 'AI Plan', duration_weeks: 4, milestones: [], weekly_tasks: [], raw: raw };
  }

  // Insert into DB
  const insert = await serverSupabase.from('study_plans').insert({
    user_id: user.id,
    title: plan.title || 'Study Plan',
    description: '',
    goals: { raw: goals },
    plan
  }).select();

  if (insert.error) {
    return NextResponse.json({ error: insert.error.message }, { status: 500 });
  }

  // Optionally send push notification to user (if token exists)
  try {
    const tokens = await serverSupabase.from('expo_push_tokens').select('token').eq('user_id', user.id);
    if (!tokens.error && tokens.data?.length) {
      for (const row of tokens.data) {
        await fetch(process.env.NEXT_PUBLIC_EXPO_PUSH_ENDPOINT!, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: row.token,
            title: 'Study plan ready',
            body: `${plan.title || 'Your study plan'} is ready in StudyFlow`
          })
        });
      }
    }
  } catch (err) {
    console.warn('push send failed', err);
  }

  return NextResponse.json({ plan, inserted: insert.data?.[0] });
}
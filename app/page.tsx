'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { configured, supabase } from '../lib/supabase';
import { CalendarPage, ContentPage } from './planner';
import TeamPage from './team';
import TasksPage from './tasks';
import { COMMITTEES } from './committees';

type Person = { id: string; name: string; direction: string | null };
type PersonForm = { id?: string; name: string; direction: string; fromRequest?: boolean };
type Req = {
  id: string;
  event_date: string;
  title: string;
  committee: string;
  kind: string;
  assignee_id: string | null;
  status: string;
  note: string | null;
  due_date: string | null;
};
type Form = {
  id?: string;
  event_date: string;
  title: string;
  committee: string;
  kind: string;
  assignee_id: string;
  status: string;
  note: string;
  due_date: string;
};

const DIRECTIONS = ['Фото', 'Видео и рилс', 'SMM', 'Копирайт', 'Дизайн'];
const KINDS = ['Фото', 'Рилс', 'Монтаж', 'Дизайн', 'SMM', 'Копирайт'];
const STATUSES = ['Новая', 'В работе', 'Выполнена', 'Не в срок', 'Отклонена'];
const STATUS_COLORS: Record<string, { bg: string; fg: string }> = {
  'Новая': { bg: '#EFE9F7', fg: '#4A2F7A' },
  'В работе': { bg: '#E3EBF8', fg: '#27498A' },
  'Выполнена': { bg: '#E1F0E7', fg: '#17573B' },
  'Не в срок': { bg: '#FBE9CF', fg: '#7A4300' },
  'Отклонена': { bg: '#ECE8E6', fg: '#4F4548' },
};

const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function shiftMonth(m: string, delta: number) {
  const [y, mm] = m.split('-').map(Number);
  const d = new Date(y, mm - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function monthTitle(m: string) {
  const [y, mm] = m.split('-');
  return `${MONTHS[Number(mm) - 1]} ${y}`;
}
function fmtDate(iso: string) {
  const [, m, d] = iso.split('-');
  return `${d}.${m}`;
}
function emptyForm(): Form {
  const today = new Date().toISOString().slice(0, 10);
  return { event_date: today, title: '', committee: COMMITTEES[0], kind: KINDS[0], assignee_id: '', status: 'Новая', note: '', due_date: '' };
}

export default function Home() {
  const [tab, setTab] = useState<'list' | 'stats' | 'people' | 'content' | 'calendar' | 'team' | 'tasks'>('list');
  const [month, setMonth] = useState(currentMonth());
  const [kindFilter, setKindFilter] = useState('Все');
  const [reqs, setReqs] = useState<Req[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState<Form | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [saving, setSaving] = useState(false);
  const [personForm, setPersonForm] = useState<PersonForm | null>(null);

  const canEdit = Boolean(email);

  const load = useCallback(async () => {
    if (!configured) return;
    const [r, p] = await Promise.all([
      supabase.from('requests').select('*').order('event_date', { ascending: false }),
      supabase.from('people').select('*').order('name'),
    ]);
    if (r.error || p.error) {
      setError((r.error || p.error)!.message);
      return;
    }
    setError('');
    setReqs((r.data || []) as Req[]);
    setPeople((p.data || []) as Person[]);
  }, []);

  useEffect(() => {
    load();
    if (!configured) return;
    supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setEmail(session?.user.email ?? null));
    return () => sub.subscription.unsubscribe();
  }, [load]);

  const nameOf = useMemo(() => {
    const m = new Map(people.map((p) => [p.id, p.name]));
    return (id: string | null) => (id ? m.get(id) || '—' : 'не назначен');
  }, [people]);

  const dirOf = useMemo(() => {
    const m = new Map(people.map((p) => [p.id, p.direction]));
    return (id: string | null) => (id ? m.get(id) || 'Без направления' : 'Без направления');
  }, [people]);

  const monthReqs = useMemo(() => reqs.filter((r) => r.event_date.startsWith(month)), [reqs, month]);
  const rows = useMemo(
    () => monthReqs.filter((r) => kindFilter === 'Все' || r.kind === kindFilter),
    [monthReqs, kindFilter]
  );

  const stats = useMemo(() => {
    const done = monthReqs.filter((r) => r.status === 'Выполнена');
    const late = monthReqs.filter((r) => r.status === 'Не в срок').length;
    const closed = done.length + late;
    const byPerson = new Map<string, { count: number; kinds: Map<string, number> }>();
    const byKind = new Map<string, number>();
    const byCommittee = new Map<string, number>();
    const byDirection = new Map<string, number>();
    done.forEach((r) => {
      const n = nameOf(r.assignee_id);
      const p = byPerson.get(n) || { count: 0, kinds: new Map() };
      p.count += 1;
      p.kinds.set(r.kind, (p.kinds.get(r.kind) || 0) + 1);
      byPerson.set(n, p);
      byKind.set(r.kind, (byKind.get(r.kind) || 0) + 1);
      dirOf(r.assignee_id).split(', ').forEach((d) => byDirection.set(d, (byDirection.get(d) || 0) + 1));
    });
    monthReqs.forEach((r) => byCommittee.set(r.committee, (byCommittee.get(r.committee) || 0) + 1));
    return {
      total: monthReqs.length,
      done: done.length,
      rate: closed ? Math.round((done.length / closed) * 100) + '%' : '—',
      problems: late + monthReqs.filter((r) => r.status === 'Отклонена').length,
      people: [...byPerson.entries()].sort((a, b) => b[1].count - a[1].count),
      kinds: [...byKind.entries()].sort((a, b) => b[1] - a[1]),
      committees: [...byCommittee.entries()].sort((a, b) => b[1] - a[1]),
      directions: [...byDirection.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [monthReqs, nameOf, dirOf]);

  function openNew() {
    setForm(emptyForm());
  }
  function openEdit(r: Req) {
    if (!canEdit) return;
    setForm({
      id: r.id,
      event_date: r.event_date,
      title: r.title,
      committee: r.committee,
      kind: r.kind,
      assignee_id: r.assignee_id || '',
      status: r.status,
      note: r.note || '',
      due_date: r.due_date || '',
    });
  }

  async function save() {
    if (!form) return;
    if (!form.title.trim()) {
      setError('Напиши название мероприятия');
      return;
    }
    setSaving(true);
    const payload = {
      event_date: form.event_date,
      title: form.title.trim(),
      committee: form.committee,
      kind: form.kind,
      assignee_id: form.assignee_id || null,
      status: form.status,
      note: form.note.trim() || null,
      due_date: form.due_date || null,
    };
    const { error: e } = form.id
      ? await supabase.from('requests').update(payload).eq('id', form.id)
      : await supabase.from('requests').insert(payload);
    setSaving(false);
    if (e) {
      setError(e.message);
      return;
    }
    setForm(null);
    setError('');
    load();
  }

  async function remove() {
    if (!form?.id || !confirm('Удалить заявку?')) return;
    const { error: e } = await supabase.from('requests').delete().eq('id', form.id);
    if (e) {
      setError(e.message);
      return;
    }
    setForm(null);
    load();
  }

  function openNewPerson(fromRequest = false) {
    setPersonForm({ name: '', direction: DIRECTIONS[0], fromRequest });
  }

  async function savePerson() {
    if (!personForm) return;
    const name = personForm.name.trim();
    if (!name) {
      setError('Напиши имя исполнителя');
      return;
    }
    const payload = { name, direction: personForm.direction || null };
    if (personForm.id) {
      const { error: e } = await supabase.from('people').update(payload).eq('id', personForm.id);
      if (e) return setError(e.message);
    } else {
      const { data, error: e } = await supabase.from('people').insert(payload).select().single();
      if (e) return setError(e.message);
      if (personForm.fromRequest && data && form) setForm({ ...form, assignee_id: data.id });
    }
    setPersonForm(null);
    setError('');
    load();
  }

  async function removePerson() {
    if (!personForm?.id || !confirm('Удалить исполнителя? Его заявки останутся, но без исполнителя.')) return;
    const { error: e } = await supabase.from('people').delete().eq('id', personForm.id);
    if (e) return setError(e.message);
    setPersonForm(null);
    load();
  }

  function exportCsv() {
    const head = ['Дата', 'Мероприятие', 'Комитет', 'Вид', 'Исполнитель', 'Срок выполнения', 'Статус', 'Комментарий'];
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = monthReqs
      .slice()
      .sort((a, b) => a.event_date.localeCompare(b.event_date))
      .map((r) => [r.event_date, r.title, r.committee, r.kind, nameOf(r.assignee_id), r.due_date || '', r.status, r.note || ''].map(esc).join(';'));
    const blob = new Blob(['﻿' + [head.map(esc).join(';'), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `media-nur-${month}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="shell">
      <aside className="side">
        <div>
          <img className="brand" src={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/logo-w.png`} alt="Медиа НУР" />
        </div>
        <nav className="nav">
          <button className={tab === 'list' ? 'on' : ''} onClick={() => setTab('list')}>Заявки</button>
          <button className={tab === 'stats' ? 'on' : ''} onClick={() => setTab('stats')}>Статистика за месяц</button>
          <button className={tab === 'people' ? 'on' : ''} onClick={() => setTab('people')}>Исполнители</button>
          <button className={tab === 'content' ? 'on' : ''} onClick={() => setTab('content')}>Контент-план</button>
          <button className={tab === 'calendar' ? 'on' : ''} onClick={() => setTab('calendar')}>Календарь мероприятий</button>
          <button className={tab === 'team' ? 'on' : ''} onClick={() => setTab('team')}>Структура</button>
          <button className={tab === 'tasks' ? 'on' : ''} onClick={() => setTab('tasks')}>Задачи</button>
        </nav>
        <div className="sub" style={{ lineHeight: 1.5 }}>
          {canEdit ? (
            <>
              Вы вошли как {email}.<br />
              <button className="btn ghost" style={{ marginTop: 10 }} onClick={() => supabase.auth.signOut()}>Выйти</button>
            </>
          ) : (
            <>
              Просмотр открыт для всех. Чтобы добавлять и менять заявки, нужно войти.<br />
              <button className="btn ghost" style={{ marginTop: 10 }} onClick={() => setShowLogin(true)}>Войти</button>
            </>
          )}
        </div>
      </aside>

      <main className="main">
        {!configured && (
          <div className="warn">Не подключена база: добавь NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY (см. README).</div>
        )}
        {error && <div className="err">{error}</div>}

        <div className="head">
          <div>
            <h1>{tab === 'list' ? 'Заявки на съёмку' : tab === 'stats' ? 'Статистика за месяц' : tab === 'content' ? 'Контент-план' : tab === 'calendar' ? 'Календарь мероприятий' : tab === 'team' ? 'Структура' : tab === 'tasks' ? 'Задачи' : 'Исполнители'}</h1>
            <div className="muted">{tab === 'people' ? 'Команда и направления' : tab === 'team' ? 'Кто за что отвечает' : tab === 'tasks' ? 'Кто что делает и в каком статусе' : monthTitle(month)}</div>
          </div>
          <div className="row">
            {tab === 'calendar' && ['2026', '2027'].map((y) => (
              <button key={y} className={'chip' + (month.startsWith(y) ? ' on' : '')} onClick={() => setMonth(`${y}-${month.slice(5)}`)}>{y}</button>
            ))}
            {tab !== 'people' && tab !== 'team' && tab !== 'tasks' && <button className="btn ghost" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Предыдущий месяц">‹</button>}
            {tab !== 'people' && tab !== 'team' && tab !== 'tasks' && <input className="field" type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} style={{ width: 180 }} aria-label="Месяц" />}
            {tab !== 'people' && tab !== 'team' && tab !== 'tasks' && <button className="btn ghost" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Следующий месяц">›</button>}
            {tab === 'people' && canEdit && <button className="btn" onClick={() => openNewPerson()}>+ Исполнитель</button>}
            {tab === 'list' && canEdit && <button className="btn" onClick={openNew}>+ Новая заявка</button>}
            {tab === 'stats' && <button className="btn ghost" onClick={exportCsv}>Скачать отчёт (CSV)</button>}
          </div>
        </div>

        {tab === 'list' && (
          <>
            <div className="row">
              {['Все', ...KINDS].map((k) => (
                <button key={k} className={'chip' + (kindFilter === k ? ' on' : '')} onClick={() => setKindFilter(k)}>{k}</button>
              ))}
            </div>
            <div className="card scroll">
              <table>
                <thead>
                  <tr><th>Дата</th><th>Мероприятие</th><th>Комитет</th><th>Вид</th><th>Исполнитель</th><th>Срок</th><th>Статус</th></tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className={canEdit ? 'click' : ''} onClick={() => openEdit(r)}>
                      <td className="muted">{fmtDate(r.event_date)}</td>
                      <td style={{ fontWeight: 600 }}>{r.title}</td>
                      <td style={{ fontSize: 13, color: '#4F4548' }}>{r.committee}</td>
                      <td>{r.kind}</td>
                      <td>{nameOf(r.assignee_id)}</td>
                      <td style={{ whiteSpace: 'nowrap', color: r.due_date && r.due_date < new Date().toISOString().slice(0, 10) && r.status !== 'Выполнена' && r.status !== 'Отклонена' ? '#CF1216' : undefined }}>{r.due_date ? fmtDate(r.due_date) : <span className="muted">—</span>}</td>
                      <td>
                        <span className="badge" style={{ background: STATUS_COLORS[r.status]?.bg, color: STATUS_COLORS[r.status]?.fg }}>{r.status}</span>
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr><td colSpan={7} className="muted" style={{ padding: 28 }}>В этом месяце заявок пока нет.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {canEdit && <div className="muted">Нажми на строку, чтобы изменить заявку или назначить исполнителя.</div>}
          </>
        )}

        {tab === 'calendar' && <CalendarPage month={month} canEdit={canEdit} onError={setError} />}
        {tab === 'team' && <TeamPage />}
        {tab === 'tasks' && <TasksPage canEdit={canEdit} people={people} onError={setError} />}
        {tab === 'content' && <ContentPage month={month} canEdit={canEdit} people={people} onError={setError} />}

        {tab === 'people' && (() => {
          const counts = [...DIRECTIONS.map((d) => [d, people.filter((p) => (p.direction || '').split(', ').includes(d)).length] as [string, number]),
            ['Без направления', people.filter((p) => !p.direction).length] as [string, number]].filter(([d, n]) => n > 0 || d !== 'Без направления');
          const max = Math.max(1, ...counts.map(([, n]) => n));
          return (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="between" style={{ alignItems: 'baseline' }}>
                <strong style={{ fontSize: 18 }}>Исполнители по направлениям</strong>
                <span className="muted">всего {people.length}</span>
              </div>
              {counts.map(([d, n]) => (
                <div key={d} style={{ display: 'grid', gridTemplateColumns: '130px 1fr 32px', alignItems: 'center', gap: 10, fontSize: 14 }}>
                  <span>{d}</span>
                  <div style={{ background: '#F3ECE9', borderRadius: 6, height: 18 }}>
                    <div style={{ width: `${(n / max) * 100}%`, background: '#CF1216', height: '100%', borderRadius: 6 }} />
                  </div>
                  <b style={{ textAlign: 'right' }}>{n}</b>
                </div>
              ))}
              <span className="muted" style={{ fontSize: 12 }}>Если у человека несколько направлений, он учтён в каждом.</span>
            </div>
          );
        })()}
        {tab === 'people' && (
          <div className="card scroll">
            <table style={{ minWidth: 480 }}>
              <thead><tr><th>Имя</th><th>Направление</th></tr></thead>
              <tbody>
                {people.map((p) => (
                  <tr key={p.id} className={canEdit ? 'click' : ''} onClick={() => canEdit && setPersonForm({ id: p.id, name: p.name, direction: p.direction || '' })}>
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <td>{p.direction || 'не указано'}</td>
                  </tr>
                ))}
                {people.length === 0 && <tr><td colSpan={2} className="muted" style={{ padding: 28 }}>Исполнителей пока нет.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'stats' && (
          <>
            <div className="kpis">
              <div className="card kpi"><span className="muted">Заявок за месяц</span><b>{stats.total}</b></div>
              <div className="card kpi"><span className="muted">Выполнено</span><b>{stats.done}</b></div>
              <div className="card kpi"><span className="muted">Сдано в срок</span><b>{stats.rate}</b><span className="muted">из выполненных и просроченных</span></div>
              <div className="card kpi"><span className="muted">Не в срок или отклонено</span><b>{stats.problems}</b></div>
            </div>
            <div className="panels">
              <div className="card panel" style={{ flex: '2 1 420px' }}>
                <strong style={{ fontSize: 18 }}>Кто сколько выполнил</strong>
                {stats.people.length === 0 && <span className="muted">Выполненных заявок пока нет.</span>}
                {stats.people.map(([name, p]) => (
                  <div key={name} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div className="between"><b>{name}</b><b>{p.count}</b></div>
                    <div className="bar"><i style={{ width: `${(p.count / stats.people[0][1].count) * 100}%` }} /></div>
                    <span className="muted">{[...p.kinds.entries()].map(([k, n]) => `${k} ${n}`).join(' · ')}</span>
                  </div>
                ))}
              </div>
              <div className="card panel" style={{ flex: '1 1 280px' }}>
                <strong style={{ fontSize: 18 }}>По видам съёмки</strong>
                {stats.kinds.length === 0 && <span className="muted">Пока пусто.</span>}
                {stats.kinds.map(([k, n]) => (
                  <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div className="between"><b>{k}</b><b>{n}</b></div>
                    <div className="bar green"><i style={{ width: `${(n / stats.kinds[0][1]) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            </div>
            <div className="card panel">
              <strong style={{ fontSize: 18 }}>Выполнено по направлениям</strong>
              {stats.directions.length === 0 && <span className="muted">Пока пусто.</span>}
              {stats.directions.map(([d, n]) => (
                <div key={d} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className="between"><b>{d}</b><b>{n}</b></div>
                  <div className="bar green"><i style={{ width: `${(n / stats.directions[0][1]) * 100}%` }} /></div>
                </div>
              ))}
            </div>
            <div className="card panel">
              <strong style={{ fontSize: 18 }}>Заявки по комитетам</strong>
              {stats.committees.length === 0 && <span className="muted">Пока пусто.</span>}
              {stats.committees.map(([c, n]) => (
                <div key={c} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className="between"><span>{c}</span><b>{n}</b></div>
                  <div className="bar"><i style={{ width: `${(n / stats.committees[0][1]) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      {form && (
        <div className="overlay" onClick={() => setForm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <strong style={{ fontSize: 20 }}>{form.id ? 'Заявка' : 'Новая заявка'}</strong>
            <label>Мероприятие
              <input className="field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <label>Дата мероприятия
              <input className="field" type="date" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} />
            </label>
            <label>Срок выполнения
              <input className="field" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            </label>
            <label>Комитет
              <select className="field" value={form.committee} onChange={(e) => setForm({ ...form, committee: e.target.value })}>
                {COMMITTEES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>Вид съёмки
              <select className="field" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                {KINDS.map((k) => <option key={k}>{k}</option>)}
              </select>
            </label>
            <label>Исполнитель
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <select className="field" value={form.assignee_id} onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}>
                  <option value="">не назначен</option>
                  {people.map((p) => <option key={p.id} value={p.id}>{p.name}{p.direction ? ` · ${p.direction}` : ''}</option>)}
                </select>
                <button type="button" className="btn ghost" onClick={() => openNewPerson(true)} aria-label="Добавить исполнителя">+</button>
              </div>
            </label>
            <label>Статус
              <select className="field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>Комментарий
              <textarea className="field" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </label>
            {error && <div className="err">{error}</div>}
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div className="row">
                <button className="btn" onClick={save} disabled={saving}>{saving ? 'Сохраняю…' : 'Сохранить'}</button>
                <button className="btn ghost" onClick={() => setForm(null)}>Отмена</button>
              </div>
              {form.id && <button className="btn danger" onClick={remove}>Удалить</button>}
            </div>
          </div>
        </div>
      )}

      {personForm && (
        <div className="overlay" onClick={() => setPersonForm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <strong style={{ fontSize: 20 }}>{personForm.id ? 'Исполнитель' : 'Новый исполнитель'}</strong>
            <label>Имя
              <input className="field" value={personForm.name} onChange={(e) => setPersonForm({ ...personForm, name: e.target.value })} />
            </label>
            <div>
              <div className="muted" style={{ marginBottom: 6 }}>Направления (можно несколько)</div>
              <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
                {DIRECTIONS.map((d) => {
                  const cur = personForm.direction ? personForm.direction.split(', ') : [];
                  const on = cur.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      className={on ? 'btn' : 'btn ghost'}
                      onClick={() => {
                        const next = DIRECTIONS.filter((x) => (x === d ? !on : cur.includes(x)));
                        setPersonForm({ ...personForm, direction: next.join(', ') });
                      }}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>
            {error && <div className="err">{error}</div>}
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div className="row">
                <button className="btn" onClick={savePerson}>Сохранить</button>
                <button className="btn ghost" onClick={() => setPersonForm(null)}>Отмена</button>
              </div>
              {personForm.id && <button className="btn danger" onClick={removePerson}>Удалить</button>}
            </div>
          </div>
        </div>
      )}

      {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}
    </div>
  );
}

function LoginModal({ onClose }: { onClose: () => void }) {
  const [mail, setMail] = useState('');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: mail, password: pass });
    setBusy(false);
    if (error) {
      setErr('Не получилось войти: проверь почту и пароль');
      return;
    }
    onClose();
  }

  return (
    <div className="overlay" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <strong style={{ fontSize: 20 }}>Вход для редакторов</strong>
        <label>Почта
          <input className="field" type="email" value={mail} onChange={(e) => setMail(e.target.value)} required autoComplete="username" />
        </label>
        <label>Пароль
          <input className="field" type="password" value={pass} onChange={(e) => setPass(e.target.value)} required autoComplete="current-password" />
        </label>
        {err && <div className="err">{err}</div>}
        <div className="row">
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Вхожу…' : 'Войти'}</button>
          <button className="btn ghost" type="button" onClick={onClose}>Отмена</button>
        </div>
      </form>
    </div>
  );
}

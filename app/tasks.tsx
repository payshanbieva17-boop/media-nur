'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { configured, supabase } from '../lib/supabase';

type Person = { id: string; name: string; direction: string | null };
type Task = {
  id: string;
  parent_id: string | null;
  title: string;
  assignee_id: string | null;
  status: string;
  priority: string;
  deadline: string | null;
  note: string | null;
};
type TaskForm = {
  id?: string;
  parent_id: string;
  title: string;
  assignee_id: string;
  status: string;
  priority: string;
  deadline: string;
  note: string;
};

const STATUSES = ['Новая', 'В работе', 'На проверке', 'Готово'];
const PRIORITIES = ['Обычная', 'Важная', 'Срочная'];
const COLORS: Record<string, { bg: string; fg: string }> = {
  'Новая': { bg: '#EFEFEF', fg: '#444444' },
  'В работе': { bg: '#FAEEDA', fg: '#633806' },
  'На проверке': { bg: '#E6F1FB', fg: '#0C447C' },
  'Готово': { bg: '#EAF3DE', fg: '#27500A' },
};
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

function fmt(iso: string) {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_GEN[m - 1]}`;
}
function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function TasksPage({ canEdit, people, onError }: { canEdit: boolean; people: Person[]; onError: (m: string) => void }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [status, setStatus] = useState('Все');
  const [who, setWho] = useState('');
  const [form, setForm] = useState<TaskForm | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!configured) return;
    const { data, error } = await supabase.from('tasks').select('*').order('created_at');
    if (error) return onError('Задачи: ' + error.message);
    setTasks((data || []) as Task[]);
  }, [onError]);
  useEffect(() => {
    load();
  }, [load]);

  const nameOf = useMemo(() => {
    const m = new Map(people.map((p) => [p.id, p.name]));
    return (id: string | null) => (id ? m.get(id) || '' : '');
  }, [people]);

  const today = todayIso();
  const match = (t: Task) => (status === 'Все' || t.status === status) && (!who || t.assignee_id === who);
  const subsOf = (id: string) => tasks.filter((t) => t.parent_id === id);
  // Корневая задача видна, если подходит сама или любая из её подзадач.
  const roots = tasks.filter((t) => !t.parent_id && (match(t) || subsOf(t.id).some(match)));

  const total = tasks.length;
  const done = tasks.filter((t) => t.status === 'Готово').length;
  const overdue = tasks.filter((t) => t.deadline && t.deadline < today && t.status !== 'Готово').length;

  function openNew(parent = '') {
    if (canEdit) setForm({ parent_id: parent, title: '', assignee_id: '', status: 'Новая', priority: 'Обычная', deadline: '', note: '' });
  }
  function openEdit(t: Task) {
    if (canEdit)
      setForm({
        id: t.id,
        parent_id: t.parent_id || '',
        title: t.title,
        assignee_id: t.assignee_id || '',
        status: t.status,
        priority: t.priority,
        deadline: t.deadline || '',
        note: t.note || '',
      });
  }
  async function save() {
    if (!form) return;
    if (!form.title.trim()) return onError('Напиши задачу');
    setBusy(true);
    const payload = {
      parent_id: form.parent_id || null,
      title: form.title.trim(),
      assignee_id: form.assignee_id || null,
      status: form.status,
      priority: form.priority,
      deadline: form.deadline || null,
      note: form.note.trim() || null,
    };
    const { error } = form.id
      ? await supabase.from('tasks').update(payload).eq('id', form.id)
      : await supabase.from('tasks').insert(payload);
    setBusy(false);
    if (error) return onError(error.message);
    setForm(null);
    onError('');
    load();
  }
  async function remove() {
    if (!form?.id) return;
    const hasSubs = subsOf(form.id).length > 0;
    if (!confirm(hasSubs ? 'Удалить задачу вместе с подзадачами?' : 'Удалить задачу?')) return;
    const { error } = await supabase.from('tasks').delete().eq('id', form.id);
    if (error) return onError(error.message);
    setForm(null);
    load();
  }
  async function setTaskStatus(t: Task, s: string) {
    const { error } = await supabase.from('tasks').update({ status: s }).eq('id', t.id);
    if (error) return onError(error.message);
    load();
  }

  function Row({ t, sub }: { t: Task; sub?: boolean }) {
    const late = t.deadline && t.deadline < today && t.status !== 'Готово';
    return (
      <div
        className={'post' + (canEdit ? ' click' : '')}
        style={sub ? { marginLeft: 22, background: '#FCFAF9' } : undefined}
        onClick={() => openEdit(t)}
      >
        <div className="between" style={{ alignItems: 'center', gap: 8 }}>
          <b style={{ fontSize: sub ? 14 : 16, textDecoration: t.status === 'Готово' ? 'line-through' : 'none' }}>{t.title}</b>
          {canEdit ? (
            <select
              className="field"
              style={{ width: 'auto', padding: '2px 8px', fontSize: 13, background: COLORS[t.status]?.bg, color: COLORS[t.status]?.fg }}
              value={t.status}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setTaskStatus(t, e.target.value)}
            >
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          ) : (
            <span className="badge sm" style={{ background: COLORS[t.status]?.bg, color: COLORS[t.status]?.fg }}>{t.status}</span>
          )}
        </div>
        <span className="muted" style={{ fontSize: 13 }}>
          {[nameOf(t.assignee_id) || 'без исполнителя', t.priority !== 'Обычная' ? t.priority : '']
            .filter(Boolean)
            .join(' · ')}
          {t.deadline && (
            <span style={{ color: late ? '#CF1216' : undefined, fontWeight: late ? 700 : 400 }}> · срок {fmt(t.deadline)}{late ? ' (просрочено)' : ''}</span>
          )}
        </span>
        {t.note && <span className="muted" style={{ fontSize: 13, whiteSpace: 'pre-line' }}>{t.note}</span>}
      </div>
    );
  }

  return (
    <>
      <div className="kpis" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
        <div className="card kpi"><span className="muted">Всего задач</span><b>{total}</b></div>
        <div className="card kpi"><span className="muted">Готово</span><b style={{ color: '#40AE0F' }}>{done}</b></div>
        <div className="card kpi"><span className="muted">Просрочено</span><b style={{ color: overdue ? '#CF1216' : undefined }}>{overdue}</b></div>
      </div>

      <div className="row">
        {['Все', ...STATUSES].map((s) => (
          <button key={s} className={'chip' + (status === s ? ' on' : '')} onClick={() => setStatus(s)}>{s}</button>
        ))}
        <select className="field" style={{ width: 'auto' }} value={who} onChange={(e) => setWho(e.target.value)} aria-label="Исполнитель">
          <option value="">все исполнители</option>
          {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {canEdit && <button className="btn" onClick={() => openNew()}>+ Задача</button>}
      </div>

      {roots.length === 0 && <div className="card muted">Задач пока нет{canEdit ? ' — нажми «+ Задача»' : ''}.</div>}
      {roots.map((t) => {
        const subs = subsOf(t.id);
        const doneSubs = subs.filter((s) => s.status === 'Готово').length;
        return (
          <div key={t.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Row t={t} />
            {subs.length > 0 && <span className="muted" style={{ fontSize: 12, marginLeft: 22 }}>Подзадачи: {doneSubs} из {subs.length}</span>}
            {subs.filter((s) => match(s) || match(t)).map((s) => <Row key={s.id} t={s} sub />)}
            {canEdit && (
              <button className="addpost" style={{ marginLeft: 22 }} onClick={() => openNew(t.id)}>+ подзадача</button>
            )}
          </div>
        );
      })}

      {form && (
        <div className="overlay" onClick={() => setForm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <strong style={{ fontSize: 20 }}>{form.id ? 'Задача' : form.parent_id ? 'Новая подзадача' : 'Новая задача'}</strong>
            {form.parent_id && <span className="muted" style={{ fontSize: 13 }}>Вложена в: {tasks.find((x) => x.id === form.parent_id)?.title}</span>}
            <label>Задача
              <input className="field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <label>Исполнитель
              <select className="field" value={form.assignee_id} onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}>
                <option value="">не назначен</option>
                {people.map((p) => <option key={p.id} value={p.id}>{p.name}{p.direction ? ` · ${p.direction}` : ''}</option>)}
              </select>
            </label>
            <label>Статус
              <select className="field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>Приоритет
              <select className="field" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {PRIORITIES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>Срок
              <input className="field" type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
            </label>
            <label>Комментарий
              <textarea className="field" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </label>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div className="row">
                <button className="btn" onClick={save} disabled={busy}>{busy ? 'Сохраняю…' : 'Сохранить'}</button>
                <button className="btn ghost" onClick={() => setForm(null)}>Отмена</button>
              </div>
              {form.id && <button className="btn danger" onClick={remove}>Удалить</button>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

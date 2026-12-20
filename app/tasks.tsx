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
  task_date: string;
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
  task_date: string;
};

const DIRECTIONS = ['Фото', 'Видео и рилс', 'SMM', 'Копирайт', 'Дизайн'];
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

  // Исполнители, сгруппированные по направлениям (у человека может быть несколько).
  const groups = useMemo(() => {
    const dirs = (p: Person) => (p.direction || '').split(', ').filter(Boolean);
    const g = DIRECTIONS.map((d) => ({ d, list: people.filter((p) => dirs(p).includes(d)) })).filter((x) => x.list.length);
    const none = people.filter((p) => dirs(p).length === 0);
    if (none.length) g.push({ d: 'Без направления', list: none });
    return g;
  }, [people]);
  const dirOf = (id: string | null) => people.find((p) => p.id === id)?.direction || '';
  const peopleOptions = groups.map((g) => (
    <optgroup key={g.d} label={g.d}>
      {g.list.map((p) => <option key={g.d + p.id} value={p.id}>{p.name}</option>)}
    </optgroup>
  ));

  const today = todayIso();
  const match = (t: Task) => (status === 'Все' || t.status === status) && (!who || t.assignee_id === who);
  const subsOf = (id: string) => tasks.filter((t) => t.parent_id === id);
  // Корневая задача видна, если подходит сама или любая из её подзадач.
  const roots = tasks.filter((t) => !t.parent_id && (match(t) || subsOf(t.id).some(match)));

  const total = tasks.length;
  const done = tasks.filter((t) => t.status === 'Готово').length;
  const overdue = tasks.filter((t) => t.deadline && t.deadline < today && t.status !== 'Готово').length;

  function openNew(parent = '') {
    if (canEdit) setForm({ parent_id: parent, title: '', assignee_id: '', status: 'Новая', priority: 'Обычная', deadline: '', note: '', task_date: todayIso() });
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
        task_date: t.task_date || todayIso(),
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
      task_date: form.task_date || todayIso(),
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

  function TRow({ t, sub, extra }: { t: Task; sub?: boolean; extra?: string }) {
    const late = t.deadline && t.deadline < today && t.status !== 'Готово';
    return (
      <tr className={canEdit ? 'click' : ''} onClick={() => openEdit(t)} style={sub ? { background: '#FCFAF9' } : undefined}>
        <td className="muted" style={{ whiteSpace: 'nowrap' }}>{t.task_date ? fmt(t.task_date) : ''}</td>
        <td style={{ fontWeight: sub ? 400 : 600, paddingLeft: sub ? 36 : 16 }}>
          {sub && <span className="muted">↳ </span>}
          <span style={{ textDecoration: t.status === 'Готово' ? 'line-through' : 'none' }}>{t.title}</span>
          {extra && <span className="muted" style={{ fontSize: 12, fontWeight: 400 }}> · {extra}</span>}
          {canEdit && !sub && (
            <button className="addpost" style={{ marginLeft: 8, display: 'inline' }} title="Добавить подзадачу" onClick={(e) => { e.stopPropagation(); openNew(t.id); }}>+</button>
          )}
        </td>
        <td>
          <div style={{ fontWeight: 600 }}>{nameOf(t.assignee_id)}</div>
          {dirOf(t.assignee_id) && <div className="muted" style={{ fontSize: 12 }}>{dirOf(t.assignee_id)}</div>}
        </td>
        <td style={{ fontSize: 13, color: '#4F4548', whiteSpace: 'pre-line' }}>{t.note}</td>
        <td style={{ whiteSpace: 'nowrap', color: late ? '#CF1216' : undefined, fontWeight: late ? 700 : 400 }}>{t.deadline ? fmt(t.deadline) : ''}</td>
        <td>
          {canEdit ? (
            <select
              className="field"
              style={{ width: 'auto', padding: '2px 8px', fontSize: 13, background: COLORS[t.status]?.bg, color: COLORS[t.status]?.fg }}
              value={t.status}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setTaskStatus(t, e.target.value)}
            >
              {STATUSES.map((x) => <option key={x}>{x}</option>)}
            </select>
          ) : (
            <span className="badge" style={{ background: COLORS[t.status]?.bg, color: COLORS[t.status]?.fg }}>{t.status}</span>
          )}
        </td>
      </tr>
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
          {peopleOptions}
        </select>
        {canEdit && <button className="btn" onClick={() => openNew()}>+ Задача</button>}
      </div>

      <div className="card scroll">
        <table>
          <thead>
            <tr><th>Дата</th><th>Задача</th><th>Исполнитель</th><th>Комментарий</th><th>Срок</th><th>Статус</th></tr>
          </thead>
          <tbody>
            {roots.flatMap((t) => {
              const subs = subsOf(t.id).filter((x) => match(x) || match(t));
              const all = subsOf(t.id);
              const doneSubs = all.filter((x) => x.status === 'Готово').length;
              return [
                <TRow key={t.id} t={t} extra={all.length ? `подзадачи ${doneSubs}/${all.length}` : ''} />,
                ...subs.map((x) => <TRow key={x.id} t={x} sub />),
              ];
            })}
            {roots.length === 0 && (
              <tr><td colSpan={6} className="muted" style={{ padding: 28 }}>Задач пока нет{canEdit ? ' — нажми «+ Задача»' : ''}.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {canEdit && <div className="muted">Нажми на строку, чтобы изменить задачу. «+» рядом с задачей добавляет подзадачу.</div>}

      {form && (
        <div className="overlay" onClick={() => setForm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <strong style={{ fontSize: 20 }}>{form.id ? 'Задача' : form.parent_id ? 'Новая подзадача' : 'Новая задача'}</strong>
            {form.parent_id && <span className="muted" style={{ fontSize: 13 }}>Вложена в: {tasks.find((x) => x.id === form.parent_id)?.title}</span>}
            <label>Задача
              <input className="field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <label>Дата
              <input className="field" type="date" value={form.task_date} onChange={(e) => setForm({ ...form, task_date: e.target.value })} />
            </label>
            <label>Исполнитель
              <select className="field" value={form.assignee_id} onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}>
                <option value="">не назначен</option>
                {peopleOptions}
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

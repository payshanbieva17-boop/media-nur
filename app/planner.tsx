'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { configured, supabase } from '../lib/supabase';
import { COMMITTEES } from './committees';

type Person = { id: string; name: string; direction: string | null };
type Ev = { id: string; event_date: string; title: string; shoot: boolean; note: string | null; committee: string | null; time_from: string | null; time_to: string | null };
type EvForm = { id?: string; event_date: string; title: string; shoot: boolean; note: string; committee: string; time_from: string; time_to: string };
type Post = {
  id: string;
  post_date: string;
  title: string;
  platform: string;
  format: string;
  assignee_id: string | null;
  status: string;
  link: string | null;
  note: string | null;
  committee: string | null;
  post_time: string | null;
};
type PostForm = {
  id?: string;
  post_date: string;
  title: string;
  platform: string;
  format: string;
  assignee_id: string;
  status: string;
  link: string;
  note: string;
  committee: string;
  post_time: string;
};

const PLATFORMS = ['Instagram', 'Telegram', 'VK', 'YouTube', 'MAX', 'Другое'];
const FORMATS = ['Пост', 'Карусель', 'Рилс', 'Сторис', 'Видео', 'Афиша'];
const POST_STATUSES = ['Идея', 'В работе', 'Готово', 'Вышло'];
const POST_COLORS: Record<string, { bg: string; fg: string }> = {
  'Идея': { bg: '#EFEFEF', fg: '#444444' },
  'В работе': { bg: '#FAEEDA', fg: '#633806' },
  'Готово': { bg: '#E6F1FB', fg: '#0C447C' },
  'Вышло': { bg: '#EAF3DE', fg: '#27500A' },
};
function timeRange(a: string | null, b: string | null) {
  const f = (t: string | null) => (t || '').slice(0, 5);
  if (!a) return '';
  return b ? `${f(a)}–${f(b)}` : f(a);
}
const WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

function parse(iso: string): [number, number, number] {
  const [y, m, d] = iso.split('-').map(Number);
  return [y, m, d];
}
function addDays(iso: string, n: number) {
  const [y, m, d] = parse(iso);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
function weekdayIdx(iso: string) {
  const [y, m, d] = parse(iso);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}
function mondayOf(iso: string) {
  return addDays(iso, -weekdayIdx(iso));
}
function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function daysInMonth(month: string) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
function shortDay(iso: string) {
  const [, m, d] = parse(iso);
  return `${d} ${MONTHS_GEN[m - 1]}`;
}
function monthTitle(month: string) {
  const [y, m] = month.split('-');
  return `${MONTHS[Number(m) - 1]} ${y}`;
}
function weeksOf(month: string) {
  const first = `${month}-01`;
  const last = `${month}-${String(daysInMonth(month)).padStart(2, '0')}`;
  const out: string[] = [];
  for (let s = mondayOf(first); s <= last; s = addDays(s, 7)) out.push(s);
  return out;
}
function defaultWeek(month: string) {
  const weeks = weeksOf(month);
  const t = mondayOf(todayIso());
  return weeks.includes(t) ? t : weeks[0];
}

export function CalendarPage({ month, canEdit, onError }: { month: string; canEdit: boolean; onError: (m: string) => void }) {
  const [events, setEvents] = useState<Ev[]>([]);
  const [form, setForm] = useState<EvForm | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!configured) return;
    const { data, error } = await supabase.from('events').select('*').order('event_date');
    if (error) return onError('Календарь: ' + error.message);
    setEvents((data || []) as Ev[]);
  }, [onError]);
  useEffect(() => {
    load();
  }, [load]);

  const byDay = useMemo(() => {
    const m = new Map<string, Ev[]>();
    events.forEach((e) => m.set(e.event_date, [...(m.get(e.event_date) || []), e]));
    return m;
  }, [events]);

  const monthEvents = useMemo(() => events.filter((e) => e.event_date.startsWith(month)), [events, month]);
  const blanks = weekdayIdx(`${month}-01`);
  const n = daysInMonth(month);
  const today = todayIso();

  function openNew(date: string) {
    if (canEdit) setForm({ event_date: date, title: '', shoot: false, note: '', committee: '', time_from: '', time_to: '' });
  }
  function openEdit(e: Ev) {
    if (canEdit) setForm({ id: e.id, event_date: e.event_date, title: e.title, shoot: e.shoot, note: e.note || '', committee: e.committee || '', time_from: (e.time_from || '').slice(0, 5), time_to: (e.time_to || '').slice(0, 5) });
  }
  async function save() {
    if (!form) return;
    if (!form.title.trim()) return onError('Напиши название мероприятия');
    setBusy(true);
    const payload = { event_date: form.event_date, title: form.title.trim(), shoot: form.shoot, note: form.note.trim() || null, committee: form.committee || null, time_from: form.time_from || null, time_to: form.time_to || null };
    const { error } = form.id
      ? await supabase.from('events').update(payload).eq('id', form.id)
      : await supabase.from('events').insert(payload);
    setBusy(false);
    if (error) return onError(error.message);
    setForm(null);
    onError('');
    load();
  }
  async function remove() {
    if (!form?.id || !confirm('Удалить мероприятие?')) return;
    const { error } = await supabase.from('events').delete().eq('id', form.id);
    if (error) return onError(error.message);
    setForm(null);
    load();
  }

  return (
    <>
      <div className="cal-wd">{WD.map((d) => <div key={d}>{d}</div>)}</div>
      <div className="cal-grid">
        {Array.from({ length: blanks }).map((_, i) => <div key={'b' + i} className="cal-blank" />)}
        {Array.from({ length: n }).map((_, i) => {
          const d = i + 1;
          const iso = `${month}-${String(d).padStart(2, '0')}`;
          return (
            <div key={iso} className={'cal-cell' + (iso === today ? ' today' : '') + (canEdit ? ' click' : '')} onClick={() => openNew(iso)}>
              <div className="cal-num">{d}</div>
              {(byDay.get(iso) || []).map((e) => (
                <div
                  key={e.id}
                  className={'cal-ev' + (e.shoot ? ' shoot' : '')}
                  title={[timeRange(e.time_from, e.time_to), e.title, e.committee].filter(Boolean).join(' · ')}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    openEdit(e);
                  }}
                >
                  {e.time_from ? <b>{(e.time_from || '').slice(0, 5)} </b> : null}{e.title}
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <div className="legend">
        <span><i style={{ background: '#CF1216' }} />Мероприятие НУР</span>
        <span><i style={{ background: '#40AE0F' }} />Нужна съёмка</span>
      </div>
      {canEdit && <div className="muted">Нажми на день, чтобы добавить мероприятие, или на мероприятие, чтобы изменить.</div>}

      <h2 style={{ fontSize: 20, margin: '22px 0 8px' }}>Мероприятия — {monthTitle(month)}</h2>
      {monthEvents.length === 0 ? (
        <div className="muted">В этом месяце мероприятий пока нет.</div>
      ) : (
        <div className="ev-list">
          {monthEvents.map((e) => (
            <div key={e.id} className={'ev-row' + (canEdit ? ' click' : '')} onClick={() => openEdit(e)}>
              <div className="ev-date">{shortDay(e.event_date)}</div>
              <div className="ev-title">{e.time_from ? <b style={{ color: '#CF1216' }}>{timeRange(e.time_from, e.time_to)} </b> : null}{e.title}{e.committee ? <span className="muted"> · {e.committee}</span> : null}{e.note ? <span className="muted"> · {e.note}</span> : null}</div>
              {e.shoot && <span className="ev-tag">Нужна съёмка</span>}
            </div>
          ))}
        </div>
      )}

      {form && (
        <div className="overlay" onClick={() => setForm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <strong style={{ fontSize: 20 }}>{form.id ? 'Мероприятие' : 'Новое мероприятие'}</strong>
            <label>Название
              <input className="field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <label>Комитет
              <select className="field" value={form.committee} onChange={(e) => setForm({ ...form, committee: e.target.value })}>
                <option value="">не указан</option>
                {COMMITTEES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>Дата
              <input className="field" type="date" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} />
            </label>
            <div className="row" style={{ gap: 12 }}>
              <label style={{ flex: 1 }}>Начало
                <input className="field" type="time" value={form.time_from} onChange={(e) => setForm({ ...form, time_from: e.target.value })} />
              </label>
              <label style={{ flex: 1 }}>Окончание
                <input className="field" type="time" value={form.time_to} onChange={(e) => setForm({ ...form, time_to: e.target.value })} />
              </label>
            </div>
            <label className="check">
              <input type="checkbox" checked={form.shoot} onChange={(e) => setForm({ ...form, shoot: e.target.checked })} />
              Нужна съёмка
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

export function ContentPage({ month, canEdit, people, onError }: { month: string; canEdit: boolean; people: Person[]; onError: (m: string) => void }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [events, setEvents] = useState<Ev[]>([]);
  const [week, setWeek] = useState(() => defaultWeek(month));
  const [platform, setPlatform] = useState('Все');
  const [form, setForm] = useState<PostForm | null>(null);
  const [busy, setBusy] = useState(false);

  const weeks = useMemo(() => weeksOf(month), [month]);
  useEffect(() => {
    setWeek(defaultWeek(month));
  }, [month]);

  const load = useCallback(async () => {
    if (!configured) return;
    const [p, e] = await Promise.all([
      supabase.from('content_posts').select('*').order('post_date'),
      supabase.from('events').select('*').order('event_date'),
    ]);
    if (p.error) return onError('Контент-план: ' + p.error.message);
    setPosts((p.data || []) as Post[]);
    setEvents((e.data || []) as Ev[]);
  }, [onError]);
  useEffect(() => {
    load();
  }, [load]);

  const nameOf = useMemo(() => {
    const m = new Map(people.map((p) => [p.id, p.name]));
    return (id: string | null) => (id ? m.get(id) || '' : '');
  }, [people]);

  const visible = useMemo(() => posts.filter((p) => platform === 'Все' || p.platform.split(', ').includes(platform)), [posts, platform]);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(week, i)), [week]);
  const weekPosts = useMemo(() => visible.filter((p) => p.post_date >= days[0] && p.post_date <= days[6]), [visible, days]);
  const weekEvents = events.filter((e) => e.event_date >= days[0] && e.event_date <= days[6]);
  const today = todayIso();

  function countIn(start: string) {
    const end = addDays(start, 6);
    return visible.filter((p) => p.post_date >= start && p.post_date <= end && p.post_date.startsWith(month)).length;
  }

  function openNew(date: string) {
    if (canEdit) setForm({ post_date: date, title: '', platform: PLATFORMS[0], format: FORMATS[0], assignee_id: '', status: 'Идея', link: '', note: '', committee: '', post_time: '' });
  }
  function openEdit(p: Post) {
    if (canEdit)
      setForm({
        id: p.id,
        post_date: p.post_date,
        title: p.title,
        platform: p.platform,
        format: p.format,
        assignee_id: p.assignee_id || '',
        status: p.status,
        link: p.link || '',
        note: p.note || '',
        committee: p.committee || '',
        post_time: (p.post_time || '').slice(0, 5),
      });
  }
  async function save() {
    if (!form) return;
    if (!form.title.trim()) return onError('Напиши тему публикации');
    setBusy(true);
    const payload = {
      post_date: form.post_date,
      title: form.title.trim(),
      platform: form.platform,
      format: form.format,
      assignee_id: form.assignee_id || null,
      status: form.status,
      link: form.link.trim() || null,
      note: form.note.trim() || null,
      committee: form.committee || null,
      post_time: form.post_time || null,
    };
    const { error } = form.id
      ? await supabase.from('content_posts').update(payload).eq('id', form.id)
      : await supabase.from('content_posts').insert(payload);
    setBusy(false);
    if (error) return onError(error.message);
    setForm(null);
    onError('');
    load();
  }
  async function remove() {
    if (!form?.id || !confirm('Удалить публикацию?')) return;
    const { error } = await supabase.from('content_posts').delete().eq('id', form.id);
    if (error) return onError(error.message);
    setForm(null);
    load();
  }

  const weekIdx = weeks.indexOf(week);
  const range = `${shortDay(days[0])} — ${shortDay(days[6])}`;

  return (
    <>
      <div className="weeks">
        {weeks.map((w, i) => (
          <button key={w} className={'wk' + (w === week ? ' on' : '')} onClick={() => setWeek(w)}>
            <span>{i + 1} неделя</span>
            <b>{countIn(w)}</b>
          </button>
        ))}
      </div>

      <div className="row">
        {['Все', ...PLATFORMS].map((p) => (
          <button key={p} className={'chip' + (platform === p ? ' on' : '')} onClick={() => setPlatform(p)}>{p}</button>
        ))}
      </div>

      <div className="between" style={{ alignItems: 'center' }}>
        <button className="btn ghost" disabled={weekIdx <= 0} onClick={() => setWeek(weeks[weekIdx - 1])} aria-label="Предыдущая неделя">‹</button>
        <strong style={{ fontSize: 18 }}>{range}</strong>
        <button className="btn ghost" disabled={weekIdx >= weeks.length - 1} onClick={() => setWeek(weeks[weekIdx + 1])} aria-label="Следующая неделя">›</button>
      </div>

      <div className="week">
        {days.map((iso, i) => {
          const dp = weekPosts.filter((p) => p.post_date === iso).sort((a, b) => (a.post_time || '99').localeCompare(b.post_time || '99'));
          const de = weekEvents.filter((e) => e.event_date === iso);
          return (
            <div key={iso} className={'wday' + (iso === today ? ' today' : '')}>
              <div className="wday-h">
                <span>{WD[i]}</span>
                <b>{parse(iso)[2]}</b>
              </div>
              <div className="wday-b">
                {de.map((e) => (
                  <div key={e.id} className={'cal-ev' + (e.shoot ? ' shoot' : '')} title={e.title}>{e.time_from ? `${(e.time_from || '').slice(0, 5)} ` : ''}{e.title}</div>
                ))}
                {dp.map((p) => (
                  <div key={p.id} className={'post' + (canEdit ? ' click' : '')} onClick={() => openEdit(p)}>
                    <div className="between" style={{ alignItems: 'center' }}>
                      <b style={{ fontSize: 14 }}>{p.post_time ? <span style={{ color: '#CF1216' }}>{p.post_time.slice(0, 5)} </span> : null}{p.title}</b>
                      <span className="badge sm" style={{ background: POST_COLORS[p.status]?.bg, color: POST_COLORS[p.status]?.fg }}>{p.status}</span>
                    </div>
                    <span className="muted" style={{ fontSize: 12 }}>
                      {[p.platform, p.format, p.committee, nameOf(p.assignee_id)].filter(Boolean).join(' · ')}
                    </span>
                    {p.note && <span className="muted" style={{ fontSize: 12, whiteSpace: 'pre-line' }}>{p.note}</span>}
                    {p.link && (
                      <a href={p.link} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} style={{ fontSize: 12, color: '#CF1216' }}>Открыть публикацию</a>
                    )}
                  </div>
                ))}
                {dp.length === 0 && de.length === 0 && !canEdit && <span className="free">Свободный день</span>}
                {canEdit && (
                  <button className="addpost" onClick={() => openNew(iso)}>+ добавить пост</button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="kpis" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
        <div className="card kpi"><span className="muted">Постов за неделю</span><b>{weekPosts.length}</b></div>
        <div className="card kpi"><span className="muted">Вышло</span><b style={{ color: '#40AE0F' }}>{weekPosts.filter((p) => p.status === 'Вышло').length}</b></div>
        <div className="card kpi"><span className="muted">Мероприятий</span><b>{weekEvents.length}</b></div>
      </div>

      {form && (
        <div className="overlay" onClick={() => setForm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <strong style={{ fontSize: 20 }}>{form.id ? 'Публикация' : 'Новая публикация'}</strong>
            <label>Тема
              <input className="field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <label>Дата выхода
              <input className="field" type="date" value={form.post_date} onChange={(e) => setForm({ ...form, post_date: e.target.value })} />
            </label>
            <label>Время выкладки
              <input className="field" type="time" value={form.post_time} onChange={(e) => setForm({ ...form, post_time: e.target.value })} />
            </label>
            <div>
              <span className="muted" style={{ fontSize: 14 }}>Площадки</span>
              <div className="row" style={{ marginTop: 6 }}>
                {PLATFORMS.map((p) => {
                  const cur = form.platform.split(', ').filter(Boolean);
                  const on = cur.includes(p);
                  return (
                    <button key={p} type="button" className={'chip' + (on ? ' on' : '')} onClick={() => {
                      const next = on ? cur.filter((x) => x !== p) : PLATFORMS.filter((x) => x === p || cur.includes(x));
                      setForm({ ...form, platform: next.join(', ') });
                    }}>{p}</button>
                  );
                })}
              </div>
            </div>
            <label>Формат
              <select className="field" value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })}>
                {FORMATS.map((f) => <option key={f}>{f}</option>)}
              </select>
            </label>
            <label>Комитет
              <select className="field" value={form.committee} onChange={(e) => setForm({ ...form, committee: e.target.value })}>
                <option value="">не указан</option>
                {COMMITTEES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>Ответственный
              <select className="field" value={form.assignee_id} onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}>
                <option value="">не назначен</option>
                {people.map((p) => <option key={p.id} value={p.id}>{p.name}{p.direction ? ` · ${p.direction}` : ''}</option>)}
              </select>
            </label>
            <label>Статус
              <select className="field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {POST_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>Текст и заметки
              <textarea className="field" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </label>
            <label>Ссылка на публикацию
              <input className="field" type="url" value={form.link} placeholder="https://" onChange={(e) => setForm({ ...form, link: e.target.value })} />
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

export { monthTitle };

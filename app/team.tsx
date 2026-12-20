'use client';

type Role = { name: string; sub: string; tasks: string[] };

const ADMIN: Role[] = [
  {
    name: 'Руководитель',
    sub: 'руководит медиаотделом',
    tasks: [
      'Определяет общую стратегию развития и ставит цели',
      'Принимает ключевые управленческие решения',
      'Организует работу команды и контролирует результаты',
    ],
  },
  {
    name: 'Помощник руководителя',
    sub: 'выпускающий редактор, подчиняется руководителю',
    tasks: [
      'Координирует внутренние процессы и организационные роли',
      'Контролирует сроки и качество материалов',
      'Проверяет готовность материалов к публикации',
      'Помогает руководителю решать организационные вопросы',
    ],
  },
  {
    name: 'Ответственный за оборудование',
    sub: 'подчиняется помощнику руководителя',
    tasks: [
      'Ведёт учёт техники',
      'Организует выдачу и возврат',
      'Контролирует исправность и сохранность',
      'Следит, чтобы оборудование было доступно для съёмок',
    ],
  },
  {
    name: 'Продюсер заявок',
    sub: 'подчиняется помощнику руководителя',
    tasks: [
      'Принимает и систематизирует заявки от комитетов',
      'Составляет график съёмок',
      'Передаёт заявки и пожелания в SMM',
      'Следит за организационными вопросами и сроками выполнения',
    ],
  },
  {
    name: 'HR / куратор команды',
    sub: 'подчиняется помощнику руководителя',
    tasks: [
      'Организует набор и адаптацию волонтёров',
      'Поддерживает вовлечённость и мотивацию команды',
      'Создаёт благоприятную атмосферу',
      'Отмечает заслуги участников',
    ],
  },
];

const SMM: Role[] = [
  {
    name: 'Стратегия и планирование',
    sub: 'SMM',
    tasks: [
      'Разрабатывает медиастратегию, рубрики, форматы и идеи',
      'Составляет медиаплан и календарь публикаций',
      'Поддерживает единый визуальный и коммуникационный стиль организации',
    ],
  },
  {
    name: 'Работа с заявками',
    sub: 'SMM',
    tasks: [
      'Принимает заявки от продюсера с пожеланиями комитетов',
      'Определяет концепцию, формат и способ реализации каждой заявки',
      'Готовит технические задания и распределяет задачи между направлениями',
      'Координирует производство и публикует контент по медиаплану',
    ],
  },
  {
    name: 'Аналитика и развитие',
    sub: 'SMM',
    tasks: [
      'Анализирует эффективность медиаотдела: охваты, вовлечённость, рост аудитории',
      'Готовит аналитические отчёты и выявляет проблемы',
      'Разрабатывает рекомендации по улучшению работы',
    ],
  },
];

const DIRECTIONS: Role[] = [
  { name: 'Фото', sub: 'лидер и волонтёры', tasks: ['Фотосъёмка мероприятий', 'Отбор и обработка снимков'] },
  { name: 'Видео / Reels', sub: 'лидер и волонтёры', tasks: ['Видеосъёмка и монтаж', 'Репортажи, интервью и короткие ролики'] },
  { name: 'Дизайн', sub: 'лидер и волонтёры', tasks: ['Афиши и баннеры', 'Обложки, карточки и другие визуальные материалы'] },
  { name: 'Копирайтинг', sub: 'лидер и волонтёры', tasks: ['Написание и редактура текстов', 'Сценарии, анонсы и новости'] },
];

const COMMUNICATORS = [
  'Формирует заявки на медиаосвещение мероприятий и передаёт их продюсеру',
  'Вовремя даёт информацию, материалы, идеи и пожелания своего комитета',
  'Поддерживает связь с продюсером и передаёт обратную связь от комитета',
  'Сам посещает небольшие мероприятия комитета, делает несколько кадров и передаёт материалы через продюсера',
];

const FLOW: [string, string, string][] = [
  ['1', 'Заявка', 'Коммуникатор формирует заявку, передаёт материалы и пожелания'],
  ['2', 'Приём', 'Продюсер принимает и систематизирует заявку, передаёт её в SMM'],
  ['3', 'Концепция', 'SMM выбирает формат и способ реализации, составляет техническое задание'],
  ['4', 'Производство', 'Лидеры направлений распределяют задачи, волонтёры создают материалы'],
  ['5', 'Проверка', 'Выпускающий редактор проверяет качество и готовность к публикации'],
  ['6', 'Публикация', 'SMM размещает контент в соответствии с медиапланом'],
  ['7', 'Анализ', 'SMM оценивает результаты и использует данные для дальнейшего планирования'],
];

function Card({ r }: { r: Role }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <b style={{ fontSize: 17 }}>{r.name}</b>
      <span className="muted" style={{ fontSize: 13 }}>{r.sub}</span>
      <ul style={{ margin: '4px 0 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 14 }}>
        {r.tasks.map((t) => <li key={t}>{t}</li>)}
      </ul>
    </div>
  );
}

const box = (strong?: boolean, dashed?: boolean): React.CSSProperties => ({
  border: `2px ${dashed ? 'dashed' : 'solid'} #6B2237`,
  background: strong ? '#6B2237' : dashed ? 'transparent' : '#F2D7DC',
  color: strong ? '#fff' : '#4A1626',
  borderRadius: 12,
  padding: '8px 14px',
  textAlign: 'center',
  fontWeight: 700,
  minWidth: 120,
});
const arrow = <div style={{ textAlign: 'center', color: '#6B2237', lineHeight: 1, fontSize: 18 }}>↓</div>;
const rowStyle: React.CSSProperties = { display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' };

export default function TeamPage() {
  return (
    <>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
        <strong style={{ fontSize: 18, alignSelf: 'flex-start' }}>Структура комитета</strong>
        <div style={box(true)}>Руководитель</div>
        {arrow}
        <div style={box()}>Помощник руководителя<div style={{ fontWeight: 400, fontSize: 13 }}>выпускающий редактор</div></div>
        {arrow}
        <div style={rowStyle}>
          <div style={box()}>Ответственный за оборудование<div style={{ fontWeight: 400, fontSize: 13 }}>выдача и возврат техники</div></div>
          <div style={box()}>Продюсер заявок<div style={{ fontWeight: 400, fontSize: 13 }}>заявки и график съёмок</div></div>
          <div style={box()}>HR / куратор команды<div style={{ fontWeight: 400, fontSize: 13 }}>новички и признание</div></div>
        </div>
        {arrow}
        <div style={box()}>SMM<div style={{ fontWeight: 400, fontSize: 13 }}>всё, что идёт в соцсети</div></div>
        {arrow}
        <div style={rowStyle}>
          {['Фото', 'Видео / рилс', 'Дизайн', 'Копирайт'].map((d) => (
            <div key={d} style={{ ...box(), background: '#F7EBE8' }}>{d}</div>
          ))}
        </div>
        <span className="muted" style={{ fontSize: 13 }}>В каждом направлении лидер и волонтёры</span>
        <div style={box(false, true)}>Коммуникаторы 10 комитетов<div style={{ fontWeight: 400, fontSize: 13 }}>заявки и материалы через продюсера</div></div>
      </div>

      <h2 style={{ margin: '8px 0 0', fontSize: 20 }}>Управление и роли</h2>
      <div className="kpis" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        {ADMIN.map((r) => <Card key={r.name} r={r} />)}
      </div>

      <h2 style={{ margin: '8px 0 0', fontSize: 20 }}>SMM — стратегическое ядро</h2>
      <span className="muted" style={{ fontSize: 14 }}>
        SMM отвечает не только за соцсети, но и за планирование, координацию производства и оценку эффективности всего медиаотдела.
      </span>
      <div className="kpis" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        {SMM.map((r) => <Card key={r.name} r={r} />)}
      </div>
      <div className="card" style={{ fontSize: 14 }}>
        <b>Принцип принятия решений.</b> SMM учитывает пожелания коммуникатора и потребности его комитета, но окончательное решение о концепции, формате и способе реализации заявки остаётся за SMM.
      </div>

      <h2 style={{ margin: '8px 0 0', fontSize: 20 }}>Творческие направления</h2>
      <span className="muted" style={{ fontSize: 14 }}>
        Работают под координацией SMM. В каждом направлении лидер распределяет задания между волонтёрами, контролирует качество и сроки и помогает участникам развивать навыки.
      </span>
      <div className="kpis" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        {DIRECTIONS.map((r) => <Card key={r.name} r={r} />)}
      </div>

      <h2 style={{ margin: '8px 0 0', fontSize: 20 }}>Коммуникаторы десяти комитетов</h2>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span className="muted" style={{ fontSize: 14 }}>В каждом комитете есть коммуникатор — связующее звено между комитетом и медиаотделом. Работает через продюсера заявок.</span>
        <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 14 }}>
          {COMMUNICATORS.map((t) => <li key={t}>{t}</li>)}
        </ul>
        <span className="muted" style={{ fontSize: 13 }}>
          На небольших мероприятиях отдельный фотограф не нужен: первые кадры делает коммуникатор, а SMM решает, как их использовать.
        </span>
      </div>

      <h2 style={{ margin: '8px 0 0', fontSize: 20 }}>Порядок реализации заявок</h2>
      <div className="ev-list">
        {FLOW.map(([n, a, b]) => (
          <div key={n} className="ev-row">
            <div className="ev-date" style={{ minWidth: 28 }}>{n}</div>
            <div style={{ minWidth: 110, fontWeight: 700 }}>{a}</div>
            <div className="ev-title">{b}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ fontSize: 14 }}>
        <b>Цель новой структуры.</b> Прозрачная система, где каждый знает свою роль, зону ответственности и порядок взаимодействия: меньше нагрузки на руководителя, без дублирования задач, больше самостоятельности и системная медиадеятельность вместо ситуативного освещения мероприятий.
      </div>
    </>
  );
}

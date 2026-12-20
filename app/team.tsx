'use client';

type Role = { name: string; sub: string; tasks: string[] };

const ADMIN: Role[] = [
  {
    name: 'Помощник руководителя',
    sub: 'выпускающий редактор',
    tasks: [
      'Сводит план публикаций и следит, чтобы всё выходило в срок',
      'Проверяет и согласует материалы перед публикацией',
      'Передаёт задачи руководителя команде и собирает обратную связь',
      'Держит связь между админ командой и направлениями',
    ],
  },
  {
    name: 'Продюсер заявок',
    sub: 'заявки и график съёмок',
    tasks: [
      'Принимает заявки и материалы от коммуникаторов комитетов',
      'Заносит заявки на сайт и ведёт их статусы',
      'Составляет график съёмок и ставит мероприятия в календарь',
      'Назначает исполнителей на заявки и следит за сроками',
    ],
  },
  {
    name: 'Ответственный за оборудование',
    sub: 'выдача и возврат техники',
    tasks: [
      'Выдаёт технику на съёмки и принимает её обратно',
      'Ведёт учёт: кто, что и когда взял',
      'Следит за состоянием, зарядом и комплектностью техники',
      'Согласует выдачу с графиком съёмок',
    ],
  },
  {
    name: 'HR / куратор команды',
    sub: 'новички и признание',
    tasks: [
      'Встречает новичков и помогает им влиться в команду',
      'Следит за активностью и нагрузкой участников',
      'Отмечает лучших: благодарности и признание',
      'Организует командные встречи и обратную связь',
    ],
  },
];

const LEADS: Role[] = [
  {
    name: 'SMM',
    sub: 'всё, что идёт в соцсети',
    tasks: [
      'Ведёт контент-план и держит его актуальным',
      'Собирает готовые материалы от направлений и публикует на площадках',
      'Следит за дедлайнами и статусами публикаций',
      'Смотрит статистику и подсказывает, что работает',
    ],
  },
  {
    name: 'Фото',
    sub: 'лидер направления',
    tasks: [
      'Распределяет съёмки между фотографами направления',
      'Проверяет отбор и цветокоррекцию перед сдачей',
      'Сдаёт готовые фото в срок на Диск',
      'Обучает новичков и собирает команду на мероприятия',
    ],
  },
  {
    name: 'Видео и рилс',
    sub: 'лидер направления',
    tasks: [
      'Распределяет съёмку и монтаж между участниками',
      'Контролирует сроки и качество роликов и рилс',
      'Следит, чтобы исходники попадали на Диск',
      'Обучает новичков съёмке и монтажу',
    ],
  },
  {
    name: 'Дизайн',
    sub: 'лидер направления',
    tasks: [
      'Распределяет афиши, карточки и баннеры между дизайнерами',
      'Следит за единым стилем и фирменными материалами НУР',
      'Сдаёт макеты в срок и вносит правки',
      'Обучает новичков',
    ],
  },
  {
    name: 'Копирайт',
    sub: 'лидер направления',
    tasks: [
      'Распределяет тексты и анонсы между копирайтерами',
      'Проверяет тексты: смысл, стиль, ошибки',
      'Запрашивает недостающие данные у комитетов через продюсера',
      'Обучает новичков',
    ],
  },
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

      <h2 style={{ margin: '8px 0 0', fontSize: 20 }}>Админ команда</h2>
      <div className="kpis" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        {ADMIN.map((r) => <Card key={r.name} r={r} />)}
      </div>

      <h2 style={{ margin: '8px 0 0', fontSize: 20 }}>Руководители направлений</h2>
      <div className="kpis" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        {LEADS.map((r) => <Card key={r.name} r={r} />)}
      </div>
    </>
  );
}

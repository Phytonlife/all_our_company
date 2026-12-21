import React, { useState } from 'react';
import {
  Presentation,
  Landmark,
  Users,
  Building2,
  Film,
  Plus,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import type {
  Growth6State,
  PracticumEventRecord,
  OrganizationRecord,
  ClubMemberRecord,
  CorporateAccountRecord,
  ContentFactoryItem,
} from '../types/growth6';
import {
  PRACTICUM_FORMATS_12,
  PRACTICUM_TOPICS_9,
  PRACTICUM_60MIN_AGENDA,
} from '../data/growth6Seed';
import { SectionIllustration } from './GrowthIllustrations';

interface PracticumClubViewProps {
  g6: Growth6State;
  onUpdateG6: (next: Growth6State) => void;
  onCreateDelegatedTask: (title: string, goal: string, direction: string, assigneeName: string) => Promise<void>;
}

const ORG_STATUS_LABELS: Record<OrganizationRecord['status'], string> = {
  not_contacted: 'Не связывались',
  draft_ready: 'Черновик готов',
  contacted: 'Обращение отправлено',
  in_discussion: 'Обсуждение',
  event_planned: 'Запланировано событие',
  confirmed_partner: 'Подтверждённый партнёр',
  paused: 'Пауза',
};

const CORP_STAGE_LABELS: Record<CorporateAccountRecord['stage'], string> = {
  search: 'Поиск сети',
  decision_maker: 'Поиск ЛПР',
  intro: 'Знакомство',
  discovery: 'Диагностика',
  presentation: 'Презентация',
  offer: 'Коммерческое предложение',
  pilot_one: 'Пилот на 1 филиале',
  eval: 'Оценка результата',
  terms: 'Согласование условий',
  rollout: 'Подключение филиалов',
  support: 'Сопровождение',
  renewal: 'Продление',
};

const CONTENT_STAGES: Record<ContentFactoryItem['stage'], string> = {
  idea: 'Идея',
  script: 'Сценарий',
  assigned: 'Назначено',
  shooting: 'Съёмка',
  editing: 'Монтаж',
  review: 'Проверка',
  approved: 'Утверждено',
  published: 'Опубликовано',
  analysis: 'Анализ',
  reused: 'Переиспользовано',
};

export const PracticumClubView: React.FC<PracticumClubViewProps> = ({
  g6,
  onUpdateG6,
  onCreateDelegatedTask,
}) => {
  const [subTab, setSubTab] = useState<'practicum' | 'orgs' | 'club' | 'corp' | 'content'>('practicum');
  const [notice, setNotice] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Practicum form
  const [eventForm, setEventForm] = useState({
    title: '',
    format: PRACTICUM_FORMATS_12[0],
    topic: PRACTICUM_TOPICS_9[0],
    city: 'Атырау',
    date: '',
    organizationName: '',
    ownerName: 'Основатель (CEO)',
    targetParticipants: 20,
  });

  // Organization form
  const [orgForm, setOrgForm] = useState({
    name: '',
    category: 'Бизнес-клуб',
    city: 'Атырау',
    website: '',
    publicContact: '',
    offerProposal: 'Совместный 60-минутный практикум по автоматизации заявок и записи для МСБ.',
  });

  // Club member form
  const [clubForm, setClubForm] = useState({
    fullName: '',
    businessName: '',
    niche: '',
    city: 'Атырау',
    contact: '',
    consentGiven: false,
    interestedIn6AI: false,
    interestedInPartnership: false,
  });

  // Corporate form
  const [corpForm, setCorpForm] = useState({
    companyName: '',
    segment: 'Сеть салонов / клиник',
    city: 'Атырау',
    contactPerson: '',
    potentialBranches: 3,
    nextStep: 'Найти ЛПР и предложить пилот на 1 точке',
  });

  // Content Factory form
  const [contentIdea, setContentIdea] = useState('');
  const [contentOwner, setContentOwner] = useState('Операционный директор (Супруга)');

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2800);
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      flash('Не удалось скопировать текст');
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventForm.title.trim()) return;
    const ev: PracticumEventRecord = {
      id: `ev-${Date.now().toString(36)}`,
      title: eventForm.title.trim(),
      format: eventForm.format,
      topic: eventForm.topic,
      city: eventForm.city.trim() || 'Атырау',
      date: eventForm.date,
      organizationName: eventForm.organizationName.trim() || 'Собственная площадка',
      ownerName: eventForm.ownerName,
      speakerName: eventForm.ownerName,
      targetParticipants: Math.max(1, Number(eventForm.targetParticipants) || 15),
      registeredCount: 0,
      attendedCount: 0,
      interestedCount: 0,
      demosBooked: 0,
      pilotsCount: 0,
      paidCount: 0,
      costKZT: 0,
      revenueKZT: 0,
      stage: 'prep',
      createdAt: new Date().toISOString(),
    };
    onUpdateG6({ ...g6, practicumEvents: [ev, ...g6.practicumEvents] });
    await onCreateDelegatedTask(
      `Подготовка практикума: ${ev.title}`,
      `Площадка: ${ev.organizationName}, цель ${ev.targetParticipants} участников`,
      'Мероприятия',
      ev.ownerName
    );
    setEventForm(prev => ({ ...prev, title: '', date: '', organizationName: '' }));
    flash('Практикум создан и добавлено поручение на подготовку');
  };

  const repeatEventTemplate = (src: PracticumEventRecord) => {
    const clone: PracticumEventRecord = {
      ...src,
      id: `ev-${Date.now().toString(36)}`,
      title: `${src.title} (повтор)`,
      date: '',
      registeredCount: 0,
      attendedCount: 0,
      interestedCount: 0,
      demosBooked: 0,
      pilotsCount: 0,
      paidCount: 0,
      costKZT: 0,
      revenueKZT: 0,
      stage: 'prep',
      createdAt: new Date().toISOString(),
    };
    onUpdateG6({ ...g6, practicumEvents: [clone, ...g6.practicumEvents] });
    flash('Создан новый шаблон мероприятия без старых участников');
  };

  const updateEventField = (id: string, patch: Partial<PracticumEventRecord>) => {
    onUpdateG6({
      ...g6,
      practicumEvents: g6.practicumEvents.map(ev => (ev.id === id ? { ...ev, ...patch } : ev)),
    });
  };

  const handleAddOrg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgForm.name.trim()) return;
    const rec: OrganizationRecord = {
      id: `org-${Date.now().toString(36)}`,
      name: orgForm.name.trim(),
      category: orgForm.category,
      city: orgForm.city.trim() || 'Атырау',
      website: orgForm.website.trim(),
      audienceType: 'Предприниматели МСБ',
      publicContact: orgForm.publicContact.trim() || 'Уточнить контакт',
      contactCheckedAt: new Date().toISOString().slice(0, 10),
      offerProposal: orgForm.offerProposal.trim(),
      goalFromOrg: 'Площадка и приглашение целевой аудитории',
      ownerName: 'Основатель (CEO)',
      status: 'not_contacted',
      nextContactDate: '',
      notes: 'Сотрудничество не подтверждено.',
    };
    onUpdateG6({ ...g6, organizations: [rec, ...g6.organizations] });
    setOrgForm(prev => ({ ...prev, name: '', website: '', publicContact: '' }));
    flash('Организация добавлена (статус: не связывались)');
  };

  const handleAddClubMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clubForm.fullName.trim() || !clubForm.consentGiven) return;
    const m: ClubMemberRecord = {
      id: `cm-${Date.now().toString(36)}`,
      fullName: clubForm.fullName.trim(),
      businessName: clubForm.businessName.trim(),
      niche: clubForm.niche.trim(),
      city: clubForm.city.trim() || 'Атырау',
      contact: clubForm.contact.trim(),
      interests: 'Автоматизация и рост',
      consentGiven: clubForm.consentGiven,
      interestedIn6AI: clubForm.interestedIn6AI,
      interestedInPartnership: clubForm.interestedInPartnership,
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    onUpdateG6({ ...g6, clubMembers: [m, ...g6.clubMembers] });
    setClubForm({
      fullName: '',
      businessName: '',
      niche: '',
      city: 'Атырау',
      contact: '',
      consentGiven: false,
      interestedIn6AI: false,
      interestedInPartnership: false,
    });
    flash('Участник клуба добавлен с подтверждённым согласием');
  };

  const handleAddCorp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!corpForm.companyName.trim()) return;
    const acc: CorporateAccountRecord = {
      id: `corp-${Date.now().toString(36)}`,
      companyName: corpForm.companyName.trim(),
      segment: corpForm.segment,
      city: corpForm.city.trim() || 'Атырау',
      contactPerson: corpForm.contactPerson.trim(),
      ownerName: 'Основатель (CEO)',
      potentialBranches: Math.max(2, Number(corpForm.potentialBranches) || 2),
      connectedBranches: 0,
      stage: 'search',
      nextStep: corpForm.nextStep.trim(),
      createdAt: new Date().toISOString(),
    };
    onUpdateG6({ ...g6, corporateAccounts: [acc, ...g6.corporateAccounts] });
    setCorpForm(prev => ({ ...prev, companyName: '', contactPerson: '' }));
    flash('Корпоративная сеть добавлена (0 подключённых филиалов)');
  };

  const generateContentPack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentIdea.trim()) return;
    const idea = contentIdea.trim();
    const formats: ContentFactoryItem['format'][] = [
      'Reels',
      'Stories',
      'Пост',
      'Кейс',
      'Статья',
      'Презентация',
      'Рассылка',
      'Урок',
    ];
    const items: ContentFactoryItem[] = formats.map((fmt, idx) => ({
      id: `cf-${Date.now().toString(36)}-${idx}`,
      sourceIdea: idea,
      format: fmt,
      title: `${fmt}: ${idea}`,
      stage: 'idea',
      ownerName: contentOwner,
      dueDate: '',
      briefNote: fmt === 'Reels' ? 'ТЗ для мобилографа: 30–45 сек, живой экран 6AI + проблема и решение' : `Подготовить ${fmt.toLowerCase()} на основе идеи`,
    }));
    onUpdateG6({ ...g6, contentFactory: [...items, ...g6.contentFactory] });
    setContentIdea('');
    flash('Создано 8 форматов контента из одной идеи');
  };

  return (
    <div className="space-y-6 pb-8 animate-gos-in">
      <section className="gos-card p-6 sm:p-7 bg-gradient-to-br from-[#FFF1D5] via-[#FAFBF8] to-[#DBF5E9] dark:from-[#3B3014] dark:via-[#142626] dark:to-[#123B32]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-[18px] bg-white/80 dark:bg-[#112124]/80 p-1.5 shrink-0 hidden sm:flex items-center justify-center">
              <SectionIllustration kind="academy" className="w-full h-full" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#122F33] dark:text-[#EDF6F3] tracking-tight">
                Бизнес-практикум, клуб и корпоративные продажи
              </h2>
              <p className="text-sm text-[#506864] dark:text-[#B3CCC6] mt-1 max-w-2xl">
                Мастер-классы на 60 минут, организации (Атамекен, Даму, Hub), 6AI Бизнес-клуб, сети с филиалами и контент-фабрика.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0 text-xs tabular-nums">
            <div className="rounded-[14px] bg-white/90 dark:bg-[#112124]/90 border border-[#DBE6E1] dark:border-[#203A3E] p-3">
              <div className="text-[#506864] dark:text-[#9CB7B1]">События</div>
              <div className="text-xl font-extrabold mt-0.5">{g6.practicumEvents.length}</div>
            </div>
            <div className="rounded-[14px] bg-white/90 dark:bg-[#112124]/90 border border-[#DBE6E1] dark:border-[#203A3E] p-3">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Организации</div>
              <div className="text-xl font-extrabold mt-0.5">{g6.organizations.length}</div>
            </div>
            <div className="rounded-[14px] bg-white/90 dark:bg-[#112124]/90 border border-[#DBE6E1] dark:border-[#203A3E] p-3">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Клуб</div>
              <div className="text-xl font-extrabold mt-0.5">{g6.clubMembers.length}</div>
            </div>
            <div className="rounded-[14px] bg-white/90 dark:bg-[#112124]/90 border border-[#DBE6E1] dark:border-[#203A3E] p-3">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Контент</div>
              <div className="text-xl font-extrabold mt-0.5">{g6.contentFactory.length}</div>
            </div>
          </div>
        </div>
      </section>

      {notice && (
        <div className="rounded-[14px] bg-[#007459] text-white px-4 py-3 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Sub Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'practicum', label: 'Практикум (60 мин)', icon: Presentation },
          { id: 'orgs', label: 'Организации (Атамекен, Даму, Hub)', icon: Landmark },
          { id: 'club', label: 'Бизнес-клуб 6AI', icon: Users },
          { id: 'corp', label: 'Корпоративные сети', icon: Building2 },
          { id: 'content', label: 'Контент-фабрика', icon: Film },
        ].map(t => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[12px] text-xs font-bold border transition ${
                active
                  ? 'bg-[#007459] text-white border-[#007459]'
                  : 'bg-white dark:bg-[#112124] text-[#506864] dark:text-[#9CB7B1] border-[#DBE6E1] dark:border-[#203A3E] hover:border-[#007459]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PRACTICUM */}
      {subTab === 'practicum' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="gos-card p-5 space-y-3">
              <h3 className="text-base font-extrabold text-[#122F33] dark:text-[#EDF6F3] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#007459]" />
                <span>Готовый план выступления на 60 минут</span>
              </h3>
              <div className="space-y-2">
                {PRACTICUM_60MIN_AGENDA.map(item => (
                  <div key={item.range} className="flex gap-3 rounded-[12px] bg-[#F6F9F6] dark:bg-[#0B181A] p-3 text-xs">
                    <span className="font-extrabold text-[#007459] dark:text-[#6EE7B7] tabular-nums shrink-0 w-20">
                      {item.range}
                    </span>
                    <div>
                      <div className="font-bold text-[#122F33] dark:text-[#EDF6F3]">{item.title}</div>
                      <div className="text-[#506864] dark:text-[#9CB7B1]">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateEvent} className="gos-card p-5 space-y-3 text-xs">
              <h3 className="text-base font-extrabold text-[#122F33] dark:text-[#EDF6F3]">
                Создать мероприятие (автопоручение на подготовку)
              </h3>
              <input
                required
                placeholder="Название (например: Практикум для салонов красоты)"
                value={eventForm.title}
                onChange={e => setEventForm({ ...eventForm, title: e.target.value })}
                className="w-full rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={eventForm.format}
                  onChange={e => setEventForm({ ...eventForm, format: e.target.value })}
                  className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
                >
                  {PRACTICUM_FORMATS_12.map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
                <select
                  value={eventForm.topic}
                  onChange={e => setEventForm({ ...eventForm, topic: e.target.value })}
                  className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
                >
                  {PRACTICUM_TOPICS_9.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <input
                  placeholder="Площадка / организация"
                  value={eventForm.organizationName}
                  onChange={e => setEventForm({ ...eventForm, organizationName: e.target.value })}
                  className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
                />
                <input
                  type="date"
                  value={eventForm.date}
                  onChange={e => setEventForm({ ...eventForm, date: e.target.value })}
                  className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
                />
                <input
                  type="number"
                  min={1}
                  placeholder="Цель участников"
                  value={eventForm.targetParticipants}
                  onChange={e => setEventForm({ ...eventForm, targetParticipants: Number(e.target.value) })}
                  className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2 tabular-nums"
                />
                <input
                  placeholder="Ответственный"
                  value={eventForm.ownerName}
                  onChange={e => setEventForm({ ...eventForm, ownerName: e.target.value })}
                  className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#007459] text-white px-4 py-2.5 font-bold"
              >
                <Plus className="w-4 h-4" />
                <span>Запланировать практикум</span>
              </button>
            </form>
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-extrabold text-[#122F33] dark:text-[#EDF6F3]">
              Запланированные и проведённые мероприятия ({g6.practicumEvents.length})
            </h3>
            {g6.practicumEvents.length === 0 ? (
              <div className="gos-card p-6 text-center text-xs text-[#506864] dark:text-[#9CB7B1]">
                Пока нет реальных мероприятий. Создайте первый практикум выше — вымышленные события не добавляются.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {g6.practicumEvents.map(ev => (
                  <div key={ev.id} className="gos-card p-5 space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-bold text-[#007459] dark:text-[#6EE7B7]">
                          {ev.format} · {ev.city} {ev.date ? `· ${ev.date}` : ''}
                        </div>
                        <div className="text-base font-extrabold text-[#122F33] dark:text-[#EDF6F3] mt-0.5">
                          {ev.title}
                        </div>
                        <div className="text-[#506864] dark:text-[#9CB7B1]">{ev.topic} · {ev.organizationName}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => repeatEventTemplate(ev)}
                        className="inline-flex items-center gap-1 rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] px-2.5 py-1.5 font-bold text-[#007459] dark:text-[#6EE7B7] shrink-0"
                        title="Создать копию шаблона без старых участников"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Повторить</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 tabular-nums">
                      {(
                        [
                          ['Рег.', 'registeredCount'],
                          ['Пришли', 'attendedCount'],
                          ['Интерес', 'interestedCount'],
                          ['Демо', 'demosBooked'],
                          ['Пилоты', 'pilotsCount'],
                          ['Оплаты', 'paidCount'],
                        ] as const
                      ).map(([lbl, field]) => (
                        <label key={field} className="rounded-[10px] bg-[#F6F9F6] dark:bg-[#0B181A] p-2 block">
                          <span className="text-[10px] text-[#506864] dark:text-[#9CB7B1] block">{lbl}</span>
                          <input
                            type="number"
                            min={0}
                            value={ev[field]}
                            onChange={e => updateEventField(ev.id, { [field]: Math.max(0, Number(e.target.value) || 0) })}
                            className="w-full bg-transparent font-extrabold text-sm outline-none"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ORGANIZATIONS */}
      {subTab === 'orgs' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {g6.organizations.map(org => (
              <div key={org.id} className="gos-card p-5 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-[#506864] dark:text-[#9CB7B1]">
                      {org.category} · {org.city}
                    </div>
                    <h3 className="text-base font-extrabold text-[#122F33] dark:text-[#EDF6F3] mt-0.5">{org.name}</h3>
                    <div className="text-[#506864] dark:text-[#9CB7B1] mt-0.5">{org.publicContact}</div>
                  </div>
                  <select
                    value={org.status}
                    onChange={e =>
                      onUpdateG6({
                        ...g6,
                        organizations: g6.organizations.map(o =>
                          o.id === org.id ? { ...o, status: e.target.value as OrganizationRecord['status'] } : o
                        ),
                      })
                    }
                    className={`rounded-[10px] px-2.5 py-1.5 text-[11px] font-bold border border-[#DBE6E1] dark:border-[#203A3E] ${
                      org.status === 'confirmed_partner'
                        ? 'bg-[#DBF5E9] text-[#005E48]'
                        : 'bg-[#FFF1D5] dark:bg-[#3B3014] text-[#9A5B00] dark:text-[#FDE68A]'
                    }`}
                  >
                    {(Object.keys(ORG_STATUS_LABELS) as OrganizationRecord['status'][]).map(st => (
                      <option key={st} value={st}>{ORG_STATUS_LABELS[st]}</option>
                    ))}
                  </select>
                </div>
                <div className="rounded-[12px] bg-[#F6F9F6] dark:bg-[#0B181A] p-3 space-y-1.5">
                  <div className="font-bold text-[#122F33] dark:text-[#EDF6F3]">Предложение:</div>
                  <p className="text-[#506864] dark:text-[#B3CCC6]">{org.offerProposal}</p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void copyText(org.id, `Здравствуйте! Команда 6AI (${org.city}). Предлагаем провести совместный практический разбор: ${org.offerProposal}`)}
                      className="inline-flex items-center gap-1 rounded-[8px] bg-white dark:bg-[#112124] border border-[#DBE6E1] dark:border-[#203A3E] px-2.5 py-1 font-bold text-[#007459] dark:text-[#6EE7B7]"
                    >
                      {copiedId === org.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === org.id ? 'Скопировано' : 'Черновик письма'}</span>
                    </button>
                    {org.website && (
                      <a
                        href={org.website}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-[#1D4ED8] dark:text-[#93C5FD]"
                      >
                        <span>Официальный сайт</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddOrg} className="gos-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="sm:col-span-2 lg:col-span-4 font-extrabold text-sm text-[#122F33] dark:text-[#EDF6F3]">
              Добавить организацию или бизнес-клуб
            </div>
            <input
              required
              placeholder="Название организации"
              value={orgForm.name}
              onChange={e => setOrgForm({ ...orgForm, name: e.target.value })}
              className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
            />
            <input
              placeholder="Город"
              value={orgForm.city}
              onChange={e => setOrgForm({ ...orgForm, city: e.target.value })}
              className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
            />
            <input
              placeholder="Официальный сайт"
              value={orgForm.website}
              onChange={e => setOrgForm({ ...orgForm, website: e.target.value })}
              className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
            />
            <input
              placeholder="Публичный контакт"
              value={orgForm.publicContact}
              onChange={e => setOrgForm({ ...orgForm, publicContact: e.target.value })}
              className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
            />
            <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
              <button type="submit" className="rounded-[12px] bg-[#007459] text-white px-4 py-2 font-bold">
                Добавить организацию
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: BUSINESS CLUB */}
      {subTab === 'club' && (
        <div className="space-y-4">
          <div className="gos-card p-5 space-y-3">
            <h3 className="text-base font-extrabold text-[#122F33] dark:text-[#EDF6F3]">
              Регулярный 4-недельный цикл 6AI Бизнес-клуба
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {[
                ['Неделя 1', 'Разбор потерь заявок и живых кейсов участников'],
                ['Неделя 2', 'Воркшоп по AI-администратору и скриптам продаж'],
                ['Неделя 3', 'Нетворкинг и совместные акции с партнёрами'],
                ['Неделя 4', 'Итоги месяца, замер цифр и план на следующий'],
              ].map(([w, d]) => (
                <div key={w} className="rounded-[14px] bg-[#F6F9F6] dark:bg-[#0B181A] border border-[#DBE6E1] dark:border-[#203A3E] p-3">
                  <div className="font-extrabold text-[#007459] dark:text-[#6EE7B7]">{w}</div>
                  <p className="text-[#506864] dark:text-[#9CB7B1] mt-1">{d}</p>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddClubMember} className="gos-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div className="sm:col-span-2 lg:col-span-3 font-extrabold text-sm">
              Добавить участника (только с добровольным согласием)
            </div>
            <input
              required
              placeholder="Имя и фамилия"
              value={clubForm.fullName}
              onChange={e => setClubForm({ ...clubForm, fullName: e.target.value })}
              className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
            />
            <input
              placeholder="Бизнес / компания"
              value={clubForm.businessName}
              onChange={e => setClubForm({ ...clubForm, businessName: e.target.value })}
              className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
            />
            <input
              placeholder="Контакт (WhatsApp / Telegram)"
              value={clubForm.contact}
              onChange={e => setClubForm({ ...clubForm, contact: e.target.value })}
              className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
            />
            <label className="flex items-center gap-2 font-semibold sm:col-span-2 lg:col-span-3">
              <input
                type="checkbox"
                checked={clubForm.consentGiven}
                onChange={e => setClubForm({ ...clubForm, consentGiven: e.target.checked })}
              />
              <span>Подтверждаю, что участник дал добровольное согласие на связь и участие в клубе</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={clubForm.interestedIn6AI}
                onChange={e => setClubForm({ ...clubForm, interestedIn6AI: e.target.checked })}
              />
              <span>Интересуется 6AI</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={clubForm.interestedInPartnership}
                onChange={e => setClubForm({ ...clubForm, interestedInPartnership: e.target.checked })}
              />
              <span>Интересуется партнёрством</span>
            </label>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!clubForm.consentGiven}
                className="rounded-[12px] bg-[#007459] disabled:opacity-40 text-white px-4 py-2 font-bold"
              >
                Сохранить участника
              </button>
            </div>
          </form>

          {g6.clubMembers.length === 0 ? (
            <div className="gos-card p-6 text-center text-xs text-[#506864] dark:text-[#9CB7B1]">
              Участников клуба пока нет.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {g6.clubMembers.map(m => (
                <div key={m.id} className="gos-card p-4 text-xs flex items-center justify-between gap-3">
                  <div>
                    <div className="font-extrabold text-sm text-[#122F33] dark:text-[#EDF6F3]">{m.fullName}</div>
                    <div className="text-[#506864] dark:text-[#9CB7B1]">{m.businessName} · {m.contact}</div>
                  </div>
                  <span className="rounded-[8px] bg-[#DBF5E9] dark:bg-[#123B32] text-[#005E48] dark:text-[#6EE7B7] px-2.5 py-1 font-bold shrink-0">
                    Согласие ✓
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CORPORATE ACCOUNTS */}
      {subTab === 'corp' && (
        <div className="space-y-4">
          <form onSubmit={handleAddCorp} className="gos-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="sm:col-span-2 lg:col-span-4 font-extrabold text-sm">
              Добавить сеть с несколькими филиалами (отдельно считаются потенциальные и подключённые)
            </div>
            <input
              required
              placeholder="Название сети"
              value={corpForm.companyName}
              onChange={e => setCorpForm({ ...corpForm, companyName: e.target.value })}
              className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
            />
            <input
              placeholder="Сегмент"
              value={corpForm.segment}
              onChange={e => setCorpForm({ ...corpForm, segment: e.target.value })}
              className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
            />
            <input
              type="number"
              min={2}
              placeholder="Потенц. филиалов"
              value={corpForm.potentialBranches}
              onChange={e => setCorpForm({ ...corpForm, potentialBranches: Number(e.target.value) })}
              className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2 tabular-nums"
            />
            <input
              placeholder="Контакт ЛПР"
              value={corpForm.contactPerson}
              onChange={e => setCorpForm({ ...corpForm, contactPerson: e.target.value })}
              className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2"
            />
            <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
              <button type="submit" className="rounded-[12px] bg-[#007459] text-white px-4 py-2 font-bold">
                Добавить сеть
              </button>
            </div>
          </form>

          {g6.corporateAccounts.length === 0 ? (
            <div className="gos-card p-6 text-center text-xs text-[#506864] dark:text-[#9CB7B1]">
              Корпоративных сделок пока нет.
            </div>
          ) : (
            <div className="space-y-2.5">
              {g6.corporateAccounts.map(acc => (
                <div key={acc.id} className="gos-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-extrabold text-sm text-[#122F33] dark:text-[#EDF6F3]">{acc.companyName}</div>
                    <div className="text-[#506864] dark:text-[#9CB7B1]">
                      {acc.segment} · {acc.city} · {acc.contactPerson || 'ЛПР не указан'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="px-2.5 py-1 rounded-[10px] bg-[#E2EEFF] dark:bg-[#152D46] text-[#1D4ED8] dark:text-[#93C5FD] font-bold tabular-nums">
                      Потенциал: {acc.potentialBranches} фил.
                    </span>
                    <label className="inline-flex items-center gap-1 rounded-[10px] bg-[#DBF5E9] dark:bg-[#123B32] text-[#005E48] dark:text-[#6EE7B7] px-2.5 py-1 font-bold tabular-nums">
                      <span>Подкл.:</span>
                      <input
                        type="number"
                        min={0}
                        max={acc.potentialBranches}
                        value={acc.connectedBranches}
                        onChange={e =>
                          onUpdateG6({
                            ...g6,
                            corporateAccounts: g6.corporateAccounts.map(c =>
                              c.id === acc.id
                                ? { ...c, connectedBranches: Math.max(0, Number(e.target.value) || 0) }
                                : c
                            ),
                          })
                        }
                        className="w-10 bg-transparent text-center font-extrabold outline-none"
                      />
                    </label>
                    <select
                      value={acc.stage}
                      onChange={e =>
                        onUpdateG6({
                          ...g6,
                          corporateAccounts: g6.corporateAccounts.map(c =>
                            c.id === acc.id ? { ...c, stage: e.target.value as CorporateAccountRecord['stage'] } : c
                          ),
                        })
                      }
                      className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-2.5 py-1.5 font-semibold"
                    >
                      {(Object.keys(CORP_STAGE_LABELS) as CorporateAccountRecord['stage'][]).map(st => (
                        <option key={st} value={st}>{CORP_STAGE_LABELS[st]}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: CONTENT FACTORY */}
      {subTab === 'content' && (
        <div className="space-y-4">
          <form onSubmit={generateContentPack} className="gos-card p-5 space-y-3 text-xs">
            <h3 className="text-base font-extrabold text-[#122F33] dark:text-[#EDF6F3]">
              Контент-фабрика: 1 идея → 8 форматов
            </h3>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                required
                placeholder="Например: Как салон перестал терять вечерние заявки в WhatsApp"
                value={contentIdea}
                onChange={e => setContentIdea(e.target.value)}
                className="flex-1 rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2.5"
              />
              <input
                placeholder="Ответственный"
                value={contentOwner}
                onChange={e => setContentOwner(e.target.value)}
                className="sm:w-56 rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3 py-2.5"
              />
              <button type="submit" className="rounded-[12px] bg-[#007459] text-white px-4 py-2.5 font-bold shrink-0">
                Создать 8 задач
              </button>
            </div>
          </form>

          {g6.contentFactory.length === 0 ? (
            <div className="gos-card p-6 text-center text-xs text-[#506864] dark:text-[#9CB7B1]">
              Идей в работе пока нет. Введите тему выше — система разложит её на Reels, Stories, Пост, Кейс, Статью, Презентацию, Рассылку и Урок.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              {g6.contentFactory.map(item => (
                <div key={item.id} className="gos-card p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-[8px] bg-[#E2EEFF] dark:bg-[#152D46] text-[#1D4ED8] dark:text-[#93C5FD] px-2 py-0.5 font-bold">
                      {item.format}
                    </span>
                    <select
                      value={item.stage}
                      onChange={e =>
                        onUpdateG6({
                          ...g6,
                          contentFactory: g6.contentFactory.map(c =>
                            c.id === item.id ? { ...c, stage: e.target.value as ContentFactoryItem['stage'] } : c
                          ),
                        })
                      }
                      className="rounded-[8px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-1.5 py-0.5 text-[11px] font-semibold"
                    >
                      {(Object.keys(CONTENT_STAGES) as ContentFactoryItem['stage'][]).map(st => (
                        <option key={st} value={st}>{CONTENT_STAGES[st]}</option>
                      ))}
                    </select>
                  </div>
                  <div className="font-bold text-[#122F33] dark:text-[#EDF6F3] leading-snug">{item.title}</div>
                  <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1]">{item.briefNote}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

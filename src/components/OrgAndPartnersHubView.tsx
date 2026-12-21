import React, { useState } from 'react';
import {
  Users,
  Network,
  Copy,
  Check,
  Plus,
  UserCheck,
  ArrowRight,
  Clock,
  AlertCircle,
  Search,
  CheckCircle2,
} from 'lucide-react';
import type {
  Growth6State,
  OrgRoleCard,
  MarketingPartnerRecord,
  PartnerFunnelStage,
} from '../types/growth6';
import { PARTNER_FUNNEL_LABELS } from '../types/growth6';
import {
  UNIFIED_PARTNER_CATEGORIES_36,
  MARKETING_PARTNER_FORMATS_6,
  HANDOFF_CHAIN_STAGES,
} from '../data/growth6Seed';
import { SectionIllustration } from './GrowthIllustrations';

interface OrgAndPartnersHubViewProps {
  g6: Growth6State;
  onUpdateG6: (next: Growth6State) => void;
  onCreateDelegatedTask: (title: string, goal: string, direction: string, assigneeName: string) => Promise<void>;
}

const ROLE_GROUP_LABELS: Record<OrgRoleCard['group'] | 'all', string> = {
  all: 'Все 18 ролей',
  management: 'Управление',
  sales: 'Продажи и партнёры',
  marketing: 'Маркетинг',
  delivery: 'Внедрение',
  expansion: 'Масштабирование',
  support: 'Поддержка и учёт',
};

const PARTNER_STAGES = Object.keys(PARTNER_FUNNEL_LABELS) as PartnerFunnelStage[];

export const OrgAndPartnersHubView: React.FC<OrgAndPartnersHubViewProps> = ({
  g6,
  onUpdateG6,
  onCreateDelegatedTask,
}) => {
  const [subTab, setSubTab] = useState<'org' | 'partners' | 'handoffs'>('org');
  const [roleGroup, setRoleGroup] = useState<OrgRoleCard['group'] | 'all'>('all');
  const [catQuery, setCatQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  // Add marketing partner form
  const [showAddPartner, setShowAddPartner] = useState(false);
  const [newPartner, setNewPartner] = useState({
    name: '',
    category: UNIFIED_PARTNER_CATEGORIES_36[0].category,
    city: 'Атырау',
    contact: '',
    format: MARKETING_PARTNER_FORMATS_6[0].title,
    ownerName: 'Операционный директор (Супруга)',
    nextActionDate: '',
    nextActionNote: 'Отправить предложение о сотрудничестве',
  });

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2800);
  };

  const copyScript = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      flash('Не удалось скопировать — выделите текст вручную');
    }
  };

  const assignRole = (roleId: string, assignedTo: string) => {
    const next: Growth6State = {
      ...g6,
      orgRoles: g6.orgRoles.map(r => (r.id === roleId ? { ...r, assignedTo } : r)),
    };
    onUpdateG6(next);
    flash(assignedTo ? `Роль назначена: ${assignedTo}` : 'Роль переведена в статус «Вакантно»');
  };

  const updateRoleHours = (roleId: string, field: 'availableHoursWeek' | 'busyHoursWeek', val: number) => {
    const next: Growth6State = {
      ...g6,
      orgRoles: g6.orgRoles.map(r =>
        r.id === roleId ? { ...r, [field]: Math.max(0, Number.isFinite(val) ? val : 0) } : r
      ),
    };
    onUpdateG6(next);
  };

  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartner.name.trim()) return;
    const record: MarketingPartnerRecord = {
      id: `mp-${Date.now().toString(36)}`,
      name: newPartner.name.trim(),
      category: newPartner.category,
      city: newPartner.city.trim() || 'Атырау',
      contact: newPartner.contact.trim(),
      format: newPartner.format,
      ownerName: newPartner.ownerName,
      stage: 'found',
      nextActionDate: newPartner.nextActionDate,
      nextActionNote: newPartner.nextActionNote.trim(),
      referralsCount: 0,
      paidClientsCount: 0,
      createdAt: new Date().toISOString(),
    };
    onUpdateG6({
      ...g6,
      marketingPartners: [record, ...g6.marketingPartners],
    });
    await onCreateDelegatedTask(
      `Партнёрство: ${record.name} (${record.category})`,
      'Проверить профиль, подготовить и отправить предложение',
      'Партнёры',
      record.ownerName
    );
    setNewPartner({
      name: '',
      category: UNIFIED_PARTNER_CATEGORIES_36[0].category,
      city: 'Атырау',
      contact: '',
      format: MARKETING_PARTNER_FORMATS_6[0].title,
      ownerName: 'Операционный директор (Супруга)',
      nextActionDate: '',
      nextActionNote: 'Отправить предложение о сотрудничестве',
    });
    setShowAddPartner(false);
    flash('Партнёр добавлен в воронку и создано поручение');
  };

  const updatePartner = (id: string, patch: Partial<MarketingPartnerRecord>) => {
    onUpdateG6({
      ...g6,
      marketingPartners: g6.marketingPartners.map(p => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const updateHandoff = (id: string, patch: { accepted?: boolean; completed?: boolean }) => {
    onUpdateG6({
      ...g6,
      handoffs: g6.handoffs.map(h => (h.id === id ? { ...h, ...patch } : h)),
    });
  };

  const assignedCount = g6.orgRoles.filter(r => r.assignedTo.trim()).length;
  const vacantCount = g6.orgRoles.length - assignedCount;
  const founderHours = g6.orgRoles
    .filter(r => r.assignedTo.includes('Основатель'))
    .reduce((s, r) => s + r.busyHoursWeek, 0);
  const opsHours = g6.orgRoles
    .filter(r => r.assignedTo.includes('Супруга'))
    .reduce((s, r) => s + r.busyHoursWeek, 0);

  const visibleRoles = g6.orgRoles.filter(r => roleGroup === 'all' || r.group === roleGroup);
  const visibleCats = UNIFIED_PARTNER_CATEGORIES_36.filter(c => {
    if (!catQuery.trim()) return true;
    const q = catQuery.toLowerCase();
    return c.category.toLowerCase().includes(q) || c.group.toLowerCase().includes(q) || c.why.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6 pb-8 animate-gos-in">
      {/* Header Banner */}
      <section className="gos-card p-6 sm:p-7 bg-gradient-to-br from-[#E2EEFF] via-[#F2F8F6] to-[#DBF5E9] dark:from-[#152D46] dark:via-[#11262A] dark:to-[#123B32]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-[18px] bg-white/80 dark:bg-[#112124]/80 p-1.5 shrink-0 hidden sm:flex items-center justify-center">
              <SectionIllustration kind="team" className="w-full h-full" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#122F33] dark:text-[#EDF6F3] tracking-tight">
                Оргструктура и партнёрский отдел
              </h2>
              <p className="text-sm text-[#506864] dark:text-[#B3CCC6] mt-1 max-w-2xl">
                18 ролей компании, 36 категорий маркетинговых партнёров (SMM, мобилографы, студии) и единая передача работы по цепочке.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0 text-xs">
            <div className="rounded-[14px] bg-white/90 dark:bg-[#112124]/90 border border-[#DBE6E1] dark:border-[#203A3E] p-3">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Закрыто ролей</div>
              <div className="text-xl font-extrabold tabular-nums mt-0.5 text-[#007459] dark:text-[#6EE7B7]">
                {assignedCount}/{g6.orgRoles.length}
              </div>
            </div>
            <div className="rounded-[14px] bg-white/90 dark:bg-[#112124]/90 border border-[#DBE6E1] dark:border-[#203A3E] p-3">
              <div className="text-[#C83D47]">Вакантно</div>
              <div className="text-xl font-extrabold tabular-nums mt-0.5 text-[#C83D47]">{vacantCount}</div>
            </div>
            <div className="rounded-[14px] bg-white/90 dark:bg-[#112124]/90 border border-[#DBE6E1] dark:border-[#203A3E] p-3">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Партнёры</div>
              <div className="text-xl font-extrabold tabular-nums mt-0.5">{g6.marketingPartners.length}</div>
            </div>
            <div className="rounded-[14px] bg-white/90 dark:bg-[#112124]/90 border border-[#DBE6E1] dark:border-[#203A3E] p-3">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Часы/нед</div>
              <div className="text-sm font-extrabold tabular-nums mt-1">Я: {founderHours}ч · С: {opsHours}ч</div>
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

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'org', label: 'Оргструктура (18 ролей)', icon: Users },
          { id: 'partners', label: 'SMM, мобилографы и студии (36)', icon: UserCheck },
          { id: 'handoffs', label: `Передача работы (${g6.handoffs.length})`, icon: Network },
        ].map(t => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as 'org' | 'partners' | 'handoffs')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] text-xs font-bold border transition ${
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

      {/* TAB 1: ORG STRUCTURE */}
      {subTab === 'org' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(Object.keys(ROLE_GROUP_LABELS) as Array<OrgRoleCard['group'] | 'all'>).map(key => (
              <button
                key={key}
                type="button"
                onClick={() => setRoleGroup(key)}
                className={`px-3 py-1.5 rounded-[10px] text-xs font-bold whitespace-nowrap border ${
                  roleGroup === key
                    ? 'bg-[#122F33] dark:bg-[#DBF5E9] text-white dark:text-[#122F33] border-transparent'
                    : 'bg-white dark:bg-[#112124] text-[#506864] dark:text-[#9CB7B1] border-[#DBE6E1] dark:border-[#203A3E]'
                }`}
              >
                {ROLE_GROUP_LABELS[key]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleRoles.map(role => {
              const isVacant = !role.assignedTo.trim();
              const pct = role.availableHoursWeek > 0 ? Math.min(100, Math.round((role.busyHoursWeek / role.availableHoursWeek) * 100)) : 0;
              const overloaded = role.busyHoursWeek > role.availableHoursWeek;
              return (
                <div key={role.id} className="gos-card p-5 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                        <span className="text-[#506864] dark:text-[#9CB7B1]">{ROLE_GROUP_LABELS[role.group]}</span>
                        <span>·</span>
                        <span
                          className={`px-2 py-0.5 rounded-[8px] ${
                            isVacant
                              ? 'bg-[#FFF1D5] dark:bg-[#3B3014] text-[#9A5B00] dark:text-[#FDE68A]'
                              : 'bg-[#DBF5E9] dark:bg-[#123B32] text-[#005E48] dark:text-[#6EE7B7]'
                          }`}
                        >
                          {isVacant ? 'Не закрыто' : role.assignedTo}
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-[#122F33] dark:text-[#EDF6F3] mt-1">{role.title}</h3>
                      <p className="text-xs text-[#506864] dark:text-[#9CB7B1] mt-0.5">{role.purpose}</p>
                    </div>
                  </div>

                  {/* Duties */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                    <div className="rounded-[12px] bg-[#F6F9F6] dark:bg-[#0B181A] p-2.5">
                      <div className="font-bold text-[#007459] dark:text-[#6EE7B7] mb-1">Каждый день</div>
                      <ul className="space-y-0.5 text-[#506864] dark:text-[#B3CCC6]">
                        {role.dailyDuties.map(d => (
                          <li key={d}>• {d}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-[12px] bg-[#F6F9F6] dark:bg-[#0B181A] p-2.5">
                      <div className="font-bold text-[#1D4ED8] dark:text-[#93C5FD] mb-1">Каждую неделю</div>
                      <ul className="space-y-0.5 text-[#506864] dark:text-[#B3CCC6]">
                        {role.weeklyDuties.map(d => (
                          <li key={d}>• {d}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-[12px] bg-[#F6F9F6] dark:bg-[#0B181A] p-2.5">
                      <div className="font-bold text-[#9A5B00] dark:text-[#FDE68A] mb-1">Каждый месяц</div>
                      <ul className="space-y-0.5 text-[#506864] dark:text-[#B3CCC6]">
                        {role.monthlyDuties.map(d => (
                          <li key={d}>• {d}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Hours & Load */}
                  <div className="space-y-1.5 text-xs pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[#506864] dark:text-[#9CB7B1] font-semibold">
                        <Clock className="w-3.5 h-3.5" />
                        Загрузка/нед:
                      </span>
                      <div className="flex items-center gap-1.5 tabular-nums">
                        <input
                          type="number"
                          min={0}
                          value={role.busyHoursWeek}
                          onChange={e => updateRoleHours(role.id, 'busyHoursWeek', Number(e.target.value))}
                          className="w-12 rounded-[8px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#0B181A] px-1.5 py-0.5 text-center font-bold"
                          aria-label="Занято часов"
                        />
                        <span className="text-[#506864]">из</span>
                        <input
                          type="number"
                          min={1}
                          value={role.availableHoursWeek}
                          onChange={e => updateRoleHours(role.id, 'availableHoursWeek', Number(e.target.value))}
                          className="w-12 rounded-[8px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#0B181A] px-1.5 py-0.5 text-center font-bold"
                          aria-label="Доступно часов"
                        />
                        <span className="text-[#506864]">ч</span>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F0F5F1] dark:bg-[#162B2E] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${overloaded ? 'bg-[#C83D47]' : 'bg-[#007459]'}`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>

                  <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1] flex flex-wrap gap-x-3 gap-y-1 border-t border-[#DBE6E1] dark:border-[#203A3E] pt-2.5">
                    <span><strong>Вход:</strong> {role.receivesFrom}</span>
                    <span><strong>Выход:</strong> {role.handsOffTo}</span>
                    <span><strong>KPI:</strong> {role.kpiCheck}</span>
                  </div>

                  {/* Quick Assignment Buttons */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => assignRole(role.id, 'Основатель (Founder)')}
                      className="rounded-[10px] bg-[#007459] text-white px-2.5 py-1.5 text-[11px] font-bold hover:bg-[#005E48]"
                    >
                      Основатель
                    </button>
                    <button
                      type="button"
                      onClick={() => assignRole(role.id, 'Операционный директор (Супруга)')}
                      className="rounded-[10px] bg-[#DBF5E9] dark:bg-[#123B32] text-[#005E48] dark:text-[#6EE7B7] px-2.5 py-1.5 text-[11px] font-bold"
                    >
                      Супруга
                    </button>
                    <button
                      type="button"
                      onClick={() => assignRole(role.id, '')}
                      className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] text-[#506864] dark:text-[#9CB7B1] px-2.5 py-1.5 text-[11px] font-bold"
                    >
                      Вакантно
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: MARKETING PARTNERS (SMM, MOBILOGRAPHS, STUDIOS) */}
      {subTab === 'partners' && (
        <div className="space-y-6">
          {/* 6 Formats */}
          <div className="space-y-3">
            <h3 className="text-lg font-extrabold text-[#122F33] dark:text-[#EDF6F3]">
              6 форматов «6AI для маркетинговых партнёров»
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {MARKETING_PARTNER_FORMATS_6.map(f => (
                <div key={f.num} className="gos-card p-4 space-y-1.5">
                  <div className="text-[11px] font-bold text-[#007459] dark:text-[#6EE7B7]">
                    Формат {f.num} · Риск: {f.risk}
                  </div>
                  <div className="text-sm font-extrabold text-[#122F33] dark:text-[#EDF6F3]">{f.title}</div>
                  <p className="text-xs text-[#506864] dark:text-[#9CB7B1]">{f.desc}</p>
                  <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1] pt-1">Усилия: {f.effort}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 14-Stage Partner Funnel CRM */}
          <div className="gos-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#122F33] dark:text-[#EDF6F3]">
                  Воронка маркетинговых партнёров (14 этапов)
                </h3>
                <p className="text-xs text-[#506864] dark:text-[#9CB7B1]">
                  Реальные переговоры без вымышленных контактов. У каждого партнёра — ответственный и следующий шаг.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPartner(v => !v)}
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#007459] text-white px-4 py-2.5 text-xs font-bold shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Добавить партнёра</span>
              </button>
            </div>

            {showAddPartner && (
              <form
                onSubmit={handleAddPartner}
                className="rounded-[16px] bg-[#F6F9F6] dark:bg-[#0B181A] border border-[#DBE6E1] dark:border-[#203A3E] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs"
              >
                <input
                  required
                  placeholder="Название агентства / имя"
                  value={newPartner.name}
                  onChange={e => setNewPartner({ ...newPartner, name: e.target.value })}
                  className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2"
                />
                <select
                  value={newPartner.category}
                  onChange={e => setNewPartner({ ...newPartner, category: e.target.value })}
                  className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2"
                >
                  {UNIFIED_PARTNER_CATEGORIES_36.map(c => (
                    <option key={c.category} value={c.category}>{c.category}</option>
                  ))}
                </select>
                <input
                  placeholder="Город"
                  value={newPartner.city}
                  onChange={e => setNewPartner({ ...newPartner, city: e.target.value })}
                  className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2"
                />
                <input
                  placeholder="Instagram / телефон / Telegram"
                  value={newPartner.contact}
                  onChange={e => setNewPartner({ ...newPartner, contact: e.target.value })}
                  className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2"
                />
                <select
                  value={newPartner.format}
                  onChange={e => setNewPartner({ ...newPartner, format: e.target.value })}
                  className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2"
                >
                  {MARKETING_PARTNER_FORMATS_6.map(f => (
                    <option key={f.num} value={f.title}>{f.title}</option>
                  ))}
                </select>
                <input
                  type="date"
                  value={newPartner.nextActionDate}
                  onChange={e => setNewPartner({ ...newPartner, nextActionDate: e.target.value })}
                  className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2"
                />
                <input
                  placeholder="Ответственный"
                  value={newPartner.ownerName}
                  onChange={e => setNewPartner({ ...newPartner, ownerName: e.target.value })}
                  className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2"
                />
                <input
                  placeholder="Следующее действие"
                  value={newPartner.nextActionNote}
                  onChange={e => setNewPartner({ ...newPartner, nextActionNote: e.target.value })}
                  className="sm:col-span-2 rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2"
                />
                <div className="sm:col-span-2 lg:col-span-3 flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowAddPartner(false)}
                    className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] px-4 py-2 font-bold"
                  >
                    Отмена
                  </button>
                  <button type="submit" className="rounded-[10px] bg-[#007459] text-white px-4 py-2 font-bold">
                    Сохранить партнёра
                  </button>
                </div>
              </form>
            )}

            {g6.marketingPartners.length === 0 ? (
              <div className="rounded-[16px] bg-[#F6F9F6] dark:bg-[#0B181A] border border-dashed border-[#DBE6E1] dark:border-[#203A3E] p-6 text-center text-xs text-[#506864] dark:text-[#9CB7B1]">
                Список партнёров пуст — вы ещё не вносили реальные агентства или мобилографов. Выберите категорию ниже и добавьте первый контакт.
              </div>
            ) : (
              <div className="space-y-2.5">
                {g6.marketingPartners.map(p => (
                  <div
                    key={p.id}
                    className="rounded-[16px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="font-extrabold text-sm text-[#122F33] dark:text-[#EDF6F3]">{p.name}</div>
                      <div className="text-[#506864] dark:text-[#9CB7B1]">
                        {p.category} · {p.city} · {p.format}
                      </div>
                      {p.contact && <div className="font-semibold text-[#007459] dark:text-[#6EE7B7]">{p.contact}</div>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={p.stage}
                        onChange={e => updatePartner(p.id, { stage: e.target.value as PartnerFunnelStage })}
                        className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-2.5 py-1.5 font-semibold"
                      >
                        {PARTNER_STAGES.map(st => (
                          <option key={st} value={st}>{PARTNER_FUNNEL_LABELS[st]}</option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={p.nextActionDate}
                        onChange={e => updatePartner(p.id, { nextActionDate: e.target.value })}
                        className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-2 py-1.5"
                      />
                      <span className="px-2.5 py-1.5 rounded-[10px] bg-[#DBF5E9] dark:bg-[#123B32] text-[#005E48] dark:text-[#6EE7B7] font-bold tabular-nums">
                        Реф: {p.referralsCount} · Опл: {p.paidClientsCount}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 36 Unified Partner Categories + Copyable Scripts */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold text-[#122F33] dark:text-[#EDF6F3]">
                Единый справочник: 36 категорий партнёров и готовые тексты
              </h3>
              <div className="relative">
                <Search className="w-4 h-4 text-[#506864] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={catQuery}
                  onChange={e => setCatQuery(e.target.value)}
                  placeholder="Поиск категории..."
                  className="pl-9 pr-3 py-2 rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] text-xs w-56"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {visibleCats.map((cat, idx) => {
                const key = `cat-${idx}`;
                return (
                  <div key={cat.category} className="gos-card p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold text-[#007459] dark:text-[#6EE7B7]">{cat.group}</div>
                      <div className="text-sm font-extrabold text-[#122F33] dark:text-[#EDF6F3]">{cat.category}</div>
                      <p className="text-xs text-[#506864] dark:text-[#9CB7B1]">{cat.why}</p>
                    </div>
                    <div className="rounded-[12px] bg-[#F6F9F6] dark:bg-[#0B181A] p-2.5 text-[11px] text-[#122F33] dark:text-[#EDF6F3] space-y-2">
                      <p className="italic">«{cat.script}»</p>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => void copyScript(key, cat.script)}
                          className="inline-flex items-center gap-1 rounded-[8px] bg-white dark:bg-[#112124] border border-[#DBE6E1] dark:border-[#203A3E] px-2.5 py-1 font-bold text-[#007459] dark:text-[#6EE7B7]"
                        >
                          {copiedKey === key ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedKey === key ? 'Скопировано' : 'Копировать текст'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setNewPartner(prev => ({ ...prev, category: cat.category }));
                            setShowAddPartner(true);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="text-[11px] font-bold text-[#122F33] dark:text-[#EDF6F3] hover:text-[#007459]"
                        >
                          + В воронку
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: UNIFIED HANDOFF CHAIN */}
      {subTab === 'handoffs' && (
        <div className="space-y-5">
          <div className="gos-card p-5 space-y-4">
            <div>
              <h3 className="text-lg font-extrabold text-[#122F33] dark:text-[#EDF6F3]">
                Единая передача работы по цепочке (10 этапов)
              </h3>
              <p className="text-xs text-[#506864] dark:text-[#9CB7B1]">
                Заявка, партнёр или клиент передаются без потерь, с дедупликацией по ключу события.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {HANDOFF_CHAIN_STAGES.map(s => (
                <div
                  key={s.step}
                  className="rounded-[14px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] p-3 space-y-1 relative"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#007459] dark:text-[#6EE7B7]">
                    <span className="tabular-nums">Шаг {s.step}</span>
                    {s.step < 10 && <ArrowRight className="w-3.5 h-3.5 opacity-60" />}
                  </div>
                  <div className="text-xs font-extrabold text-[#122F33] dark:text-[#EDF6F3]">{s.title}</div>
                  <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1]">{s.role}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="gos-card p-5 space-y-3">
            <h3 className="text-base font-extrabold text-[#122F33] dark:text-[#EDF6F3]">
              Журнал передач ({g6.handoffs.length})
            </h3>
            {g6.handoffs.length === 0 ? (
              <div className="rounded-[14px] bg-[#F6F9F6] dark:bg-[#0B181A] p-5 text-center text-xs text-[#506864] dark:text-[#9CB7B1] flex flex-col items-center gap-1.5">
                <AlertCircle className="w-5 h-5 opacity-70" />
                <span>Пока нет переданных задач. Назначьте владельца в «Машине продвижения» или добавьте партнёра — передача появится автоматически.</span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {g6.handoffs.map(h => (
                  <div
                    key={h.id}
                    className="rounded-[14px] border border-[#DBE6E1] dark:border-[#203A3E] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="font-extrabold text-[#122F33] dark:text-[#EDF6F3]">{h.title}</div>
                      <div className="text-[#506864] dark:text-[#9CB7B1]">
                        {h.fromPerson} → <strong>{h.toPerson}</strong> · {h.payloadSummary}
                      </div>
                      <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1]">
                        Ожидаемый итог: {h.expectedResult} · Срок: {h.dueDate}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!h.accepted && (
                        <button
                          type="button"
                          onClick={() => updateHandoff(h.id, { accepted: true })}
                          className="rounded-[10px] bg-[#E2EEFF] dark:bg-[#152D46] text-[#1D4ED8] dark:text-[#93C5FD] px-3 py-1.5 font-bold"
                        >
                          Принять
                        </button>
                      )}
                      {!h.completed ? (
                        <button
                          type="button"
                          onClick={() => updateHandoff(h.id, { accepted: true, completed: true })}
                          className="rounded-[10px] bg-[#007459] text-white px-3 py-1.5 font-bold"
                        >
                          Выполнено
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-[10px] bg-[#DBF5E9] dark:bg-[#123B32] text-[#005E48] dark:text-[#6EE7B7] px-3 py-1.5 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Завершено
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

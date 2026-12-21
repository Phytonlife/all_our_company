import React, { useEffect, useState } from 'react';
import { UserPlus, Shield, LogOut, Database, Copy, Download, CheckCircle2, AlertCircle } from 'lucide-react';
import type { ActiveSessionInfo, AuthUser, Growth4DataBundle, SystemRole } from '../types/growth4';
import { ROLE_LABELS } from '../types/growth4';
import { api } from '../services/api';

interface TeamAccessViewProps {
  user: AuthUser;
  data: Growth4DataBundle;
  onRefresh: () => Promise<void>;
  onImportLocalToServer: () => Promise<{ added: Record<string, number> }>;
}

export const TeamAccessView: React.FC<TeamAccessViewProps> = ({ user, data, onRefresh, onImportLocalToServer }) => {
  const [sessions, setSessions] = useState<ActiveSessionInfo[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<SystemRole>('sales_rep');
  const [inviteCity, setInviteCity] = useState('city-atyrau');
  const [lastInviteCode, setLastInviteCode] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const isLeader = user.role === 'founder' || user.role === 'operations';

  const loadSessions = async () => {
    try {
      const res = await api.getSessions();
      setSessions(res.sessions);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadSessions();
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await api.inviteUser({ email: inviteEmail, fullName: inviteName, role: inviteRole, cityId: inviteCity });
      setLastInviteCode(res.invite.code);
      setInviteEmail('');
      setInviteName('');
      setMsg(`Приглашение создано: код ${res.invite.code}`);
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Ошибка создания приглашения.');
    }
  };

  const handleSyncLegacy = async () => {
    setErr('');
    setMsg('');
    try {
      const res = await onImportLocalToServer();
      setMsg(`Локальные данные перенесены на сервер (с резервной копией): задач +${res.added.tasks || 0}, сделок +${res.added.deals || 0}, событий +${res.added.events || 0}, расходов +${res.added.expenses || 0}.`);
    } catch (e: any) {
      setErr(e?.message || 'Ошибка миграции локальных данных.');
    }
  };

  const handleExportServerBackup = async () => {
    try {
      const json = await api.exportServerBackup();
      const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `growth-os-4-server-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg('Резервная копия сервера скачана.');
    } catch (e: any) {
      setErr(e?.message || 'Экспорт доступен только основателю.');
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Команда, права и безопасность</h2>
        <p className="text-xs text-slate-500">Управление приглашениями, ролями, активными сессиями и переносом локальных данных v3 на сервер.</p>
      </div>

      {msg && <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs text-emerald-700 dark:text-emerald-200"><CheckCircle2 className="w-4 h-4 shrink-0" />{msg}</div>}
      {err && <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-200"><AlertCircle className="w-4 h-4 shrink-0" />{err}</div>}

      {/* Data residency & migration notice */}
      {isLeader && (
        <div className="rounded-2xl border border-sky-400/40 bg-sky-50 dark:bg-sky-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5 text-sky-900 dark:text-sky-200">
            <Database className="w-5 h-5 shrink-0 text-sky-500 mt-0.5" />
            <div>
              <strong>Миграция локальных данных v3 на общий сервер.</strong> Сохраняет ваши задачи (237), CRM, события и расходы в защищённом серверном хранилище с предварительным бэкапом.
              <div className="text-[11px] opacity-80 mt-0.5">Для реальных персональных данных клиентов в РК подключите PostgreSQL в ЦОД Казахстана (ст. 12 Закона РК).</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button type="button" onClick={handleSyncLegacy} className="rounded-xl bg-sky-600 text-white px-3.5 py-2 font-semibold">Перенести v3 на сервер</button>
            {user.role === 'founder' && (
              <button type="button" onClick={handleExportServerBackup} className="inline-flex items-center gap-1 rounded-xl border border-sky-500/50 px-3 py-2 font-medium text-sky-700 dark:text-sky-300">
                <Download className="w-3.5 h-3.5" /> Бэкап
              </button>
            )}
          </div>
        </div>
      )}

      {/* Invite User */}
      {isLeader && (
        <form onSubmit={handleInvite} className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <UserPlus className="w-4 h-4 text-emerald-500" />
            <span>Создать приглашение участнику команды</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <input value={inviteName} onChange={e => setInviteName(e.target.value)} placeholder="Имя" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
            <input value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="Email (опционально)" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
            <select value={inviteRole} onChange={e => setInviteRole(e.target.value as SystemRole)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm">
              {Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select value={inviteCity} onChange={e => setInviteCity(e.target.value)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm">
              {data.cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <button type="submit" className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">Сгенерировать одноразовый код</button>
          {lastInviteCode && (
            <div className="flex items-center justify-between rounded-xl bg-emerald-950/20 border border-emerald-500/40 p-3 text-xs">
              <span>Код приглашения (действует 7 дней): <strong className="font-mono text-emerald-500">{lastInviteCode}</strong></span>
              <button type="button" onClick={() => navigator.clipboard?.writeText(lastInviteCode)} className="inline-flex items-center gap-1 text-emerald-600 font-semibold"><Copy className="w-3.5 h-3.5" /> Копировать</button>
            </div>
          )}
        </form>
      )}

      {/* Users */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5"><Shield className="w-4 h-4 text-emerald-500" /> Пользователи ({data.users.length})</h3>
        {data.users.map(u => (
          <div key={u.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <div className="font-bold text-sm text-slate-900 dark:text-white">{u.fullName} {u.id === user.id ? '(Вы)' : ''}</div>
              <div className="text-slate-500">{u.email} · {ROLE_LABELS[u.role]} · Код: {u.referralCode || '—'}</div>
            </div>
            {isLeader && u.id !== user.id && u.role !== 'founder' && (
              <button
                type="button"
                onClick={async () => {
                  await api.updateUser(u.id, { active: !u.active });
                  await onRefresh();
                  await loadSessions();
                }}
                className={`rounded-xl px-3 py-1.5 font-semibold border ${u.active ? 'border-rose-400 text-rose-600' : 'bg-emerald-600 border-emerald-600 text-white'}`}
              >
                {u.active ? 'Отключить доступ' : 'Включить снова'}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Sessions */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Активные сессии ({sessions.length})</h3>
        {sessions.map(s => (
          <div key={s.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <div className="font-semibold text-slate-900 dark:text-white">{s.userName} {s.isCurrent ? '(текущая)' : ''}</div>
              <div className="text-[11px] text-slate-500">{s.userAgent.slice(0, 70)} · вход {s.createdAt.slice(0, 16).replace('T', ' ')}</div>
            </div>
            {!s.isCurrent && (
              <button
                type="button"
                onClick={async () => {
                  await api.revokeSession(s.id);
                  await loadSessions();
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-400/60 text-rose-500 px-3 py-1.5"
              >
                <LogOut className="w-3 h-3" /> Завершить
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Audit Logs */}
      {isLeader && data.auditLogs.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
          <div className="text-xs font-bold text-slate-900 dark:text-white">Журнал действий ({data.auditLogs.length})</div>
          <div className="max-h-60 overflow-y-auto space-y-1 text-[11px]">
            {data.auditLogs.slice(0, 40).map(l => (
              <div key={l.id} className="flex flex-wrap justify-between gap-2 border-b border-slate-100 dark:border-slate-800 py-1">
                <span><strong>{l.actorName}</strong> · <span className="font-mono text-emerald-600">{l.action}</span> — {l.details}</span>
                <span className="text-slate-400">{l.timestamp.slice(0, 16).replace('T', ' ')}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

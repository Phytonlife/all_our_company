import React, { useState } from 'react';
import { ShieldCheck, Lock, UserPlus, ArrowRight, ExternalLink, AlertCircle } from 'lucide-react';
import { api, setApiToken } from '../services/api';
import type { AuthUser } from '../types/growth4';

interface AuthGateViewProps {
  needsSetup: boolean;
  hasEnvPasscode: boolean;
  onAuthenticated: (user: AuthUser) => void;
  onOpenPublicPartners: () => void;
  onOpenPublicDemo: () => void;
}

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  needsSetup,
  hasEnvPasscode,
  onAuthenticated,
  onOpenPublicPartners,
  onOpenPublicDemo,
}) => {
  const [mode, setMode] = useState<'setup' | 'login' | 'invite'>(needsSetup ? 'setup' : 'login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'setup') {
        const res = await api.setupFounder({ fullName, email, password });
        setApiToken(res.token);
        onAuthenticated(res.user);
      } else if (mode === 'login') {
        const res = await api.login({ email, password });
        setApiToken(res.token);
        onAuthenticated(res.user);
      } else {
        const res = await api.registerInvite({ code: inviteCode, fullName, email, password });
        setApiToken(res.token);
        onAuthenticated(res.user);
      }
    } catch (err: any) {
      setError(err?.message || 'Не удалось выполнить вход.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F9F6] dark:bg-[#091416] text-[#122F33] dark:text-[#EDF6F3] flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-md w-full mx-auto my-auto space-y-6">
        <div className="text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-950/50">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#122F33] dark:text-white">Growth OS 4.0</h1>
            <p className="text-sm text-[#506864] dark:text-[#9CB7B1] mt-1">
              6AI Business Growth System · Закрытая операционная система
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-[#DBE6E1] dark:border-[#203A3E] bg-white/90 dark:bg-[#112124]/90 p-5 sm:p-6 shadow-2xl space-y-5">
          {/* Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 rounded-xl bg-[#F6F9F6] dark:bg-[#091416] p-1">
            {needsSetup && (
              <button
                type="button"
                onClick={() => { setMode('setup'); setError(''); }}
                className={`px-3 py-2 rounded-lg text-xs font-medium transition ${mode === 'setup' ? 'bg-emerald-600 text-white' : 'text-[#506864] dark:text-[#9CB7B1] hover:text-white'}`}
              >
                Первый запуск
              </button>
            )}
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition ${mode === 'login' ? 'bg-emerald-600 text-white' : 'text-[#506864] dark:text-[#9CB7B1] hover:text-white'}`}
            >
              Вход
            </button>
            <button
              type="button"
              onClick={() => { setMode('invite'); setError(''); }}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition ${mode === 'invite' ? 'bg-emerald-600 text-white' : 'text-[#506864] dark:text-[#9CB7B1] hover:text-white'}`}
            >
              По коду
            </button>
          </div>

          {mode === 'setup' && (
            <div className="rounded-xl border border-emerald-700/40 bg-[#DBF5E9]/80 dark:bg-[#123B32]/50 p-3 text-xs text-emerald-200 leading-relaxed">
              Создайте главный аккаунт основателя. После сохранения первичная настройка автоматически заблокируется.
            </div>
          )}

          {mode === 'login' && hasEnvPasscode && (
            <div className="rounded-xl border border-sky-700/40 bg-sky-950/30 p-3 text-xs text-sky-200 leading-relaxed">
              На сервере задан ключ входа основателя — можно войти по нему или по email и паролю.
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-700/50 bg-[#FDECEC] dark:bg-[#3A191D]/60 p-3 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'invite' && (
              <div>
                <label className="block text-xs font-medium text-[#3B5553] dark:text-[#CBD9D5] mb-1.5">Код приглашения</label>
                <input
                  type="text"
                  required
                  value={inviteCode}
                  onChange={e => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="Например: A1B2C3D4"
                  className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3.5 py-2.5 text-sm text-[#122F33] dark:text-white placeholder-[#6B8581] dark:placeholder-[#7A9892] focus:border-emerald-500 focus:outline-none uppercase"
                />
              </div>
            )}

            {(mode === 'setup' || mode === 'invite') && (
              <div>
                <label className="block text-xs font-medium text-[#3B5553] dark:text-[#CBD9D5] mb-1.5">Имя и фамилия</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Например: Асет Нурлан"
                  className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3.5 py-2.5 text-sm text-[#122F33] dark:text-white placeholder-[#6B8581] dark:placeholder-[#7A9892] focus:border-emerald-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#3B5553] dark:text-[#CBD9D5] mb-1.5">
                Email {mode === 'login' && hasEnvPasscode ? '(необязательно для ключа)' : ''}
              </label>
              <input
                type={mode === 'login' && hasEnvPasscode ? 'text' : 'email'}
                required={!(mode === 'login' && hasEnvPasscode)}
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="name@company.kz"
                autoComplete="email"
                className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3.5 py-2.5 text-sm text-[#122F33] dark:text-white placeholder-[#6B8581] dark:placeholder-[#7A9892] focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B5553] dark:text-[#CBD9D5] mb-1.5">Пароль</label>
              <input
                type="password"
                required
                minLength={mode === 'login' ? 1 : 8}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={mode === 'login' ? 'Введите пароль' : 'Минимум 8 символов'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3.5 py-2.5 text-sm text-[#122F33] dark:text-white placeholder-[#6B8581] dark:placeholder-[#7A9892] focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-3 text-sm font-semibold text-white transition"
            >
              {mode === 'setup' ? <ShieldCheck className="w-4 h-4" /> : mode === 'invite' ? <UserPlus className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>
                {loading
                  ? 'Проверка...'
                  : mode === 'setup'
                  ? 'Создать аккаунт основателя'
                  : mode === 'invite'
                  ? 'Зарегистрироваться по коду'
                  : 'Войти в Growth OS'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-[11px] text-slate-500 text-center leading-relaxed">
            Токен сессии хранится только в оперативной памяти вкладки. Пароли защищены стойким хэшированием на сервере.
          </p>
        </div>

        {/* Public entry points */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onOpenPublicPartners}
            className="flex items-center justify-between rounded-2xl border border-[#DBE6E1] dark:border-[#203A3E] bg-white/90 dark:bg-[#112124]/75 hover:bg-slate-900 px-4 py-3 text-left transition"
          >
            <div>
              <div className="text-xs font-semibold text-[#122F33] dark:text-white">Стать партнёром 6AI</div>
              <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1]">Публичная страница /partners</div>
            </div>
            <ExternalLink className="w-4 h-4 text-emerald-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenPublicDemo}
            className="flex items-center justify-between rounded-2xl border border-[#DBE6E1] dark:border-[#203A3E] bg-white/90 dark:bg-[#112124]/75 hover:bg-slate-900 px-4 py-3 text-left transition"
          >
            <div>
              <div className="text-xs font-semibold text-[#122F33] dark:text-white">Демо-презентация</div>
              <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1]">Предпросмотр /demo/massage</div>
            </div>
            <ExternalLink className="w-4 h-4 text-sky-400 shrink-0" />
          </button>
        </div>
      </div>

      <footer className="text-center text-[11px] text-slate-500 pt-6">
        Для хранения реальных персональных данных клиентов в Казахстане предусмотрена миграция на PostgreSQL в ЦОД РК (ст. 12 Закона РК).
      </footer>
    </div>
  );
};

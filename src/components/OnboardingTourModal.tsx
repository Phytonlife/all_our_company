import React, { useState } from 'react';
import { X, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { SectionIllustration } from './GrowthIllustrations';

interface OnboardingTourModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate?: (tab: string) => void;
}

const TOUR_STEPS: Array<{
  step: number;
  title: string;
  desc: string;
  result: string;
  kind: 'globe' | 'route' | 'team' | 'chat' | 'done' | 'income' | 'grants' | 'marketing' | 'roadmap' | 'automation';
  tab?: string;
  actionLabel?: string;
}> = [
  {
    step: 1,
    title: 'Выбираем город',
    desc: 'Начинаем с Атырау, затем по единому шаблону добавляем Актау, Актобе, Алматы, Астану и новые страны.',
    result: 'Понятная карта городов и приоритетов.',
    kind: 'globe',
    tab: 'scaling',
    actionLabel: 'Открыть города',
  },
  {
    step: 2,
    title: 'Находим потенциальные бизнесы',
    desc: 'Собираем список салонов, магазинов, клиник и сервисов вручную или через CSV без дубликатов.',
    result: 'Готовая база точек для визитов.',
    kind: 'route',
    tab: 'sales-field',
    actionLabel: 'Открыть точки',
  },
  {
    step: 3,
    title: 'Назначаем торгового представителя',
    desc: 'Торговый получает закреплённый район и простой мобильный маршрут на день.',
    result: 'Личное участие основателя в обходе не требуется.',
    kind: 'team',
    tab: 'delegation',
    actionLabel: 'Открыть команду',
  },
  {
    step: 4,
    title: 'Показываем клиенту 6AI',
    desc: 'На встрече открывается чистая демонстрация: владелец сам нажимает время и видит подтверждённую запись.',
    result: 'Продукт понятен за 60 секунд.',
    kind: 'chat',
  },
  {
    step: 5,
    title: 'Запускаем пилот',
    desc: 'Специалист по внедрению подключает услуги, цены, график и проверяет первый полезный результат.',
    result: 'Контроль пилотов без результата 48 часов.',
    kind: 'automation',
    tab: 'onboarding',
    actionLabel: 'Открыть внедрения',
  },
  {
    step: 6,
    title: 'Получаем оплату подписки',
    desc: 'Подтверждённая оплата фиксируется в системе отдельно от учебных примеров.',
    result: 'Честная выручка и история продлений.',
    kind: 'done',
    tab: 'commissions',
    actionLabel: 'Открыть финансы',
  },
  {
    step: 7,
    title: 'Начисляем комиссию',
    desc: 'Автоматический расчёт в целых тенге: торговый 20%, город 5% (или 3% + 2% страна), с учётом возвратов.',
    result: 'Прозрачный баланс для каждого участника.',
    kind: 'income',
    tab: 'commissions',
    actionLabel: 'Рассчитать доход',
  },
  {
    step: 8,
    title: 'Контролируем продление',
    desc: 'Система напоминает проверить результат клиента и вовремя продлить подписку.',
    result: 'Стабильный ежемесячный доход компании.',
    kind: 'roadmap',
    tab: 'crm',
    actionLabel: 'Открыть CRM',
  },
  {
    step: 9,
    title: 'Подключаем партнёров и гранты',
    desc: 'Новые партнёры приходят через публичную страницу, а программы поддержки проверяются по официальным источникам.',
    result: 'Рост без лишней нагрузки на бюджет.',
    kind: 'grants',
    tab: 'opportunities',
    actionLabel: 'Открыть гранты',
  },
  {
    step: 10,
    title: 'Масштабируем продвижение',
    desc: 'Запускаем рекламу, контент, мероприятия и открываем следующие города по понятным критериям.',
    result: 'Компания растёт системно и самостоятельно.',
    kind: 'marketing',
    tab: 'marketing',
    actionLabel: 'Открыть продвижение',
  },
];

export const OnboardingTourModal: React.FC<OnboardingTourModalProps> = ({ open, onClose, onNavigate }) => {
  const [idx, setIdx] = useState(0);
  if (!open) return null;

  const current = TOUR_STEPS[idx];
  const progressPct = ((idx + 1) / TOUR_STEPS.length) * 100;

  return (
    <div className="fixed inset-0 z-50 bg-[#122F33]/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-[26px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] text-[#122F33] dark:text-[#EDF6F3] shadow-2xl p-6 sm:p-8 space-y-5 animate-gos-in">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-[#007459] dark:text-[#6EE7B7]">
            Учебный пример · Шаг {current.step} из {TOUR_STEPS.length}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-[10px] hover:bg-[#F0F5F1] dark:hover:bg-[#162B2E] text-[#506864] dark:text-[#9CB7B1]"
            aria-label="Закрыть обучение"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-2 rounded-full bg-[#DBF5E9] dark:bg-[#123B32] overflow-hidden">
          <div
            className="h-full bg-[#007459] dark:bg-[#149A78] rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-5 py-2">
          <div className="w-36 h-28 rounded-[20px] bg-[#F6F9F6] dark:bg-[#0B181A] flex items-center justify-center shrink-0 p-2">
            <SectionIllustration kind={current.kind} className="w-full h-full" />
          </div>
          <div className="space-y-2 text-center sm:text-left">
            <h3 className="text-xl sm:text-2xl font-extrabold">{current.title}</h3>
            <p className="text-sm text-[#506864] dark:text-[#9CB7B1] leading-relaxed">{current.desc}</p>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#007459] dark:text-[#6EE7B7] pt-1">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{current.result}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#DBE6E1] dark:border-[#203A3E]">
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => setIdx(i => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] px-4 py-2.5 text-xs font-bold disabled:opacity-40 min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Назад</span>
          </button>

          <div className="flex items-center gap-2">
            {current.tab && onNavigate && (
              <button
                type="button"
                onClick={() => {
                  onNavigate(current.tab!);
                  onClose();
                }}
                className="rounded-[12px] bg-[#DBF5E9] dark:bg-[#123B32] text-[#005E48] dark:text-[#6EE7B7] px-3.5 py-2.5 text-xs font-bold min-h-[44px]"
              >
                {current.actionLabel || 'Открыть'}
              </button>
            )}
            {idx < TOUR_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setIdx(i => Math.min(TOUR_STEPS.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#007459] hover:bg-[#005E48] text-white px-5 py-2.5 text-xs font-bold min-h-[44px]"
              >
                <span>Дальше</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-[12px] bg-[#007459] hover:bg-[#005E48] text-white px-5 py-2.5 text-xs font-bold min-h-[44px]"
              >
                Начать работу
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { EventItem } from '../types';
import { StorageService } from '../services/storage';
import { 
  Calendar, MapPin, Users, CheckSquare, Plus, ExternalLink, 
  Clock, CheckCircle2, ChevronRight, FileText, QrCode
} from 'lucide-react';

interface EventsViewProps {
  events: EventItem[];
  onEventsUpdated: (updated: EventItem[]) => void;
}

const STEP_LABELS = [
  "1. Идея и аудитория",
  "2. Контакт с организатором",
  "3. Согласование даты/зала",
  "4. Подготовка презентации",
  "5. Форма регистрации opt-in",
  "6. Анонс и приглашения",
  "7. Чек-лист оборудования",
  "8. Репетиция и тест демо",
  "9. Проведение события",
  "10. Follow-up и аналитика"
];

export const EventsView: React.FC<EventsViewProps> = ({
  events,
  onEventsUpdated
}) => {
  const [activeEvent, setActiveEvent] = useState<EventItem | null>(events[0] || null);

  const handleToggleStep = (event: EventItem, stepIndex: number) => {
    const updatedSteps = [...event.stepsCompleted];
    updatedSteps[stepIndex] = !updatedSteps[stepIndex];
    const newCurrentStep = updatedSteps.filter(Boolean).length;
    
    const updated = StorageService.updateEvent(event.id, {
      stepsCompleted: updatedSteps,
      currentStep: newCurrentStep
    });
    onEventsUpdated(updated);
    if (activeEvent && activeEvent.id === event.id) {
      setActiveEvent({ ...activeEvent, stepsCompleted: updatedSteps, currentStep: newCurrentStep });
    }
  };

  return (
    <div className="space-y-5 pb-16">
      
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-[#EFF8F5] dark:from-[#112124] via-white dark:via-[#112124] to-[#E2EEFF]/60 dark:to-[#152D46]/60 border border-[#DBE6E1] dark:border-[#203A3E] p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-400">
              <Calendar className="w-3.5 h-3.5" />
              <span>Организации и деловые мероприятия в Атырау</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#122F33] dark:text-white mt-1">
              Atyrau Hub, Atameken, Damu и площадки
            </h1>
            <p className="text-xs sm:text-sm text-[#506864] dark:text-[#9CB7B1] mt-0.5">
              10-шаговый визард подготовки мероприятий: от первого письма до follow-up и подтвержденных оплат.
            </p>
          </div>
        </div>
      </div>

      {/* Events Grid & Wizard */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Left: Events List */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#506864] dark:text-[#9CB7B1] px-1">
            Запланированные события ({events.length})
          </h3>
          {events.map(evt => (
            <div
              key={evt.id}
              onClick={() => setActiveEvent(evt)}
              className={`p-4 rounded-2xl border cursor-pointer transition ${
                activeEvent?.id === evt.id
                  ? 'bg-[#E2EEFF] dark:bg-[#152D46]/60 border-indigo-500/60 shadow-sm'
                  : 'bg-white dark:bg-[#112124] border-[#DBE6E1] dark:border-[#203A3E] hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] text-indigo-400 font-semibold">
                <span>{evt.organization}</span>
                <span className="px-2 py-0.5 rounded bg-[#F0F5F1] dark:bg-[#162B2E] text-[#3B5553] dark:text-[#CBD9D5]">
                  Шаг {evt.currentStep}/10
                </span>
              </div>
              <h4 className="text-sm font-bold text-[#122F33] dark:text-white mt-1 line-clamp-2">
                {evt.title}
              </h4>
              <div className="flex items-center gap-2 text-xs text-[#506864] dark:text-[#9CB7B1] mt-2">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{evt.venue}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#506864] dark:text-[#9CB7B1] mt-2 pt-2 border-t border-[#DBE6E1] dark:border-[#203A3E]/80">
                <span>Спикер: {evt.speaker}</span>
                <span className="text-indigo-400 font-medium">Открыть →</span>
              </div>
            </div>
          ))}
        </div>

        {/* Right: 10-Step Interactive Wizard */}
        {activeEvent && (
          <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#112124] border border-[#DBE6E1] dark:border-[#203A3E] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#DBE6E1] dark:border-[#203A3E]">
              <div>
                <span className="text-xs font-semibold text-indigo-400">{activeEvent.organization}</span>
                <h3 className="text-base sm:text-lg font-bold text-[#122F33] dark:text-white mt-0.5">{activeEvent.title}</h3>
                <p className="text-xs text-[#506864] dark:text-[#9CB7B1] mt-0.5">
                  Контакт: <strong>{activeEvent.contactPerson}</strong> ({activeEvent.contactChannel})
                </p>
              </div>

              {activeEvent.sourceUrl && (
                <a
                  href={activeEvent.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg border border-[#DBE6E1] dark:border-[#28484D] bg-[#F0F5F1] dark:bg-[#162B2E] hover:bg-slate-700 text-xs text-[#3B5553] dark:text-[#CBD9D5] flex items-center gap-1.5 self-start transition"
                >
                  <span>Ссылка</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Metrics Checklist */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-[#F0F5F1] dark:bg-[#162B2E]/60 border border-[#DBE6E1] dark:border-[#28484D]/70">
                <span className="text-[#506864] dark:text-[#9CB7B1]">Ожидаемо гостей:</span>
                <div className="font-bold text-[#122F33] dark:text-white font-mono mt-0.5">{activeEvent.expectedAudience} чел</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F0F5F1] dark:bg-[#162B2E]/60 border border-[#DBE6E1] dark:border-[#28484D]/70">
                <span className="text-[#506864] dark:text-[#9CB7B1]">Записей на демо:</span>
                <div className="font-bold text-indigo-400 font-mono mt-0.5">{activeEvent.demoBookings}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F0F5F1] dark:bg-[#162B2E]/60 border border-[#DBE6E1] dark:border-[#28484D]/70">
                <span className="text-[#506864] dark:text-[#9CB7B1]">Оплат за 30 дней:</span>
                <div className="font-bold text-emerald-400 font-mono mt-0.5">{activeEvent.paidClients30d} (Факт)</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F0F5F1] dark:bg-[#162B2E]/60 border border-[#DBE6E1] dark:border-[#28484D]/70">
                <span className="text-[#506864] dark:text-[#9CB7B1]">Расходы на запуск:</span>
                <div className="font-bold text-[#3B5553] dark:text-[#CBD9D5] font-mono mt-0.5">{activeEvent.costKZT.toLocaleString('ru-RU')} ₸</div>
              </div>
            </div>

            {/* 10-Step Wizard Checklist */}
            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#3B5553] dark:text-[#CBD9D5]">
                10 этапов подготовки мероприятия:
              </h4>

              <div className="space-y-1.5">
                {STEP_LABELS.map((label, idx) => {
                  const isChecked = activeEvent.stepsCompleted[idx] || false;
                  return (
                    <div
                      key={idx}
                      onClick={() => handleToggleStep(activeEvent, idx)}
                      className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                        isChecked 
                          ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-300' 
                          : 'bg-[#F0F5F1]/80 dark:bg-[#162B2E]/50 border-[#DBE6E1] dark:border-[#203A3E] text-[#3B5553] dark:text-[#CBD9D5] hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="w-4 h-4 rounded text-emerald-500 bg-[#F0F5F1] dark:bg-[#162B2E] border-[#DBE6E1] dark:border-[#28484D]"
                        />
                        <span className={isChecked ? 'font-medium' : ''}>{label}</span>
                      </div>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {isChecked ? 'Выполнено' : 'В ожидании'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#F0F5F1]/80 dark:bg-[#162B2E]/50 border border-[#DBE6E1] dark:border-[#28484D] text-xs text-[#3B5553] dark:text-[#CBD9D5]">
              <strong>Заметки координации:</strong> {activeEvent.notes}
            </div>
          </div>
        )}

      </div>

    </div>
  );
};

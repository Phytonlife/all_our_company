import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  Calendar,
  Clock,
  ArrowRight,
  RotateCcw,
  Scissors,
  Sparkles,
  ShoppingBag,
  Stethoscope,
  GraduationCap,
  Car,
  UtensilsCrossed,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { GrowthLogoMark, SalonLotusIcon } from './GrowthIllustrations';

interface InteractiveClientDemoModalProps {
  open: boolean;
  onClose: () => void;
  initialNiche?: string;
  initialTime?: string;
  onOutcomeSelected?: (outcome: string, nicheLabel: string) => void;
}

type NicheScenario = {
  id: string;
  label: string;
  businessName: string;
  serviceName: string;
  duration: string;
  price: string;
  icon: React.ComponentType<{ className?: string }>;
  tint: string;
  customerMsg1: string;
  aiMsg1: string;
  customerMsg2: string;
  aiMsg2: string;
  slots: [string, string];
  problemLine: string;
};

const SCENARIOS: NicheScenario[] = [
  {
    id: 'massage',
    label: 'Массажный салон',
    businessName: 'Салон «Аяла»',
    serviceName: 'Классический массаж',
    duration: '60 минут',
    price: '12 000 ₸',
    icon: Sparkles,
    tint: 'bg-[#FFF1D5] text-[#B45309]',
    customerMsg1: 'Здравствуйте! Сколько стоит массаж?',
    aiMsg1: 'Здравствуйте! Час массажа стоит 12 000 ₸. Подобрать удобное время?',
    customerMsg2: 'Да, есть время сегодня?',
    aiMsg2: 'Да! Сегодня свободно два времени. Какое вам удобно?',
    slots: ['16:00', '18:30'],
    problemLine: 'Пока мастер работает, клиенты ждут ответа в WhatsApp.',
  },
  {
    id: 'beauty',
    label: 'Салон красоты',
    businessName: 'Студия «Aru»',
    serviceName: 'Укладка + макияж',
    duration: '90 минут',
    price: '18 000 ₸',
    icon: Scissors,
    tint: 'bg-[#FFE8DC] text-[#C2410C]',
    customerMsg1: 'Добрый день! Хочу записаться на укладку.',
    aiMsg1: 'Добрый день! Укладка стоит 10 000 ₸, с макияжем — 18 000 ₸. Показать свободные окна?',
    customerMsg2: 'Да, на сегодня вечером.',
    aiMsg2: 'Сегодня вечером свободно два окна. Выберите подходящее:',
    slots: ['17:00', '19:00'],
    problemLine: 'Администратор занят на ресепшене — заявки уходят к конкурентам.',
  },
  {
    id: 'shop',
    label: 'Магазин одежды',
    businessName: 'Бутик «Dala»',
    serviceName: 'Подбор размера и бронь',
    duration: 'Ответ за 5 сек',
    price: '24 500 ₸',
    icon: ShoppingBag,
    tint: 'bg-[#E2EEFF] text-[#1D4ED8]',
    customerMsg1: 'Есть льняной пиджак в размере M?',
    aiMsg1: 'Да, в наличии бежевый и оливковый (24 500 ₸). Отложить на примерку?',
    customerMsg2: 'Да, бежевый на сегодня!',
    aiMsg2: 'Отложим в магазине до закрытия. Когда вам удобнее заехать?',
    slots: ['15:30', '18:00'],
    problemLine: 'Вечером и в выходные сообщения остаются без ответа до утра.',
  },
  {
    id: 'medical',
    label: 'Медицинский центр',
    businessName: 'Клиника «Salamat»',
    serviceName: 'Первичная консультация',
    duration: '30 минут',
    price: '10 000 ₸',
    icon: Stethoscope,
    tint: 'bg-[#DBF5E9] text-[#007459]',
    customerMsg1: 'Можно записаться к терапевту?',
    aiMsg1: 'Конечно! Приём терапевта — 10 000 ₸. Записать на сегодня?',
    customerMsg2: 'Да, после обеда.',
    aiMsg2: 'Есть два свободных слота у врача. Выберите удобный:',
    slots: ['14:30', '17:15'],
    problemLine: 'Телефон занят — пациенты не дозваниваются и выбирают другую клинику.',
  },
  {
    id: 'edu',
    label: 'Образовательный центр',
    businessName: 'Академия «Bilim»',
    serviceName: 'Пробный урок английского',
    duration: '45 минут',
    price: 'Бесплатно',
    icon: GraduationCap,
    tint: 'bg-[#EDE9FE] text-[#6D28D9]',
    customerMsg1: 'Здравствуйте, есть группы для подростка?',
    aiMsg1: 'Да! Группы по уровню A1–B2. Записать на бесплатный пробный урок?',
    customerMsg2: 'Да, хотим прийти сегодня.',
    aiMsg2: 'Свободны две группы сегодня. Какое время выбрать?',
    slots: ['16:00', '18:00'],
    problemLine: 'Родители пишут в разное время — важно ответить сразу и записать.',
  },
  {
    id: 'auto',
    label: 'Автосервис',
    businessName: 'Сервис «Tulpar»',
    serviceName: 'Замена масла и фильтров',
    duration: '40 минут',
    price: '15 000 ₸',
    icon: Car,
    tint: 'bg-[#F0F5F1] text-[#122F33]',
    customerMsg1: 'Сколько стоит замена масла?',
    aiMsg1: 'Работа + фильтр — от 15 000 ₸ (зависит от авто). Забронировать бокс?',
    customerMsg2: 'Да, могу подъехать сегодня.',
    aiMsg2: 'Свободен бокс №2. Во сколько вас ждать?',
    slots: ['14:00', '16:30'],
    problemLine: 'Мастера в цехе не успевают отвечать в мессенджере.',
  },
  {
    id: 'restaurant',
    label: 'Ресторан / кафе',
    businessName: 'Ресторан «Dastarkhan»',
    serviceName: 'Бронь столика на 4 персоны',
    duration: '2 часа',
    price: 'Без предоплаты',
    icon: UtensilsCrossed,
    tint: 'bg-[#FFF1D5] text-[#B45309]',
    customerMsg1: 'Можно забронировать столик на сегодня?',
    aiMsg1: 'Конечно! На сколько человек и в какое время?',
    customerMsg2: 'На четверых, ближе к вечеру.',
    aiMsg2: 'Свободны столы у окна. Какое время закрепить?',
    slots: ['19:00', '20:30'],
    problemLine: 'В часы пик администратор не успевает отвечать на брони.',
  },
];

export const InteractiveClientDemoModal: React.FC<InteractiveClientDemoModalProps> = ({
  open,
  onClose,
  initialNiche = 'massage',
  initialTime,
  onOutcomeSelected,
}) => {
  const [selectedNicheId, setSelectedNicheId] = useState<string>(initialNiche);
  const [step, setStep] = useState<'pick' | 'chat' | 'confirmed' | 'outcome'>('pick');
  const [pickedSlot, setPickedSlot] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedNicheId(initialNiche || 'massage');
      if (initialTime) {
        setPickedSlot(initialTime);
        setStep('confirmed');
      } else {
        setPickedSlot(null);
        setStep('chat');
      }
    }
  }, [open, initialNiche, initialTime]);

  if (!open) return null;

  const scenario = SCENARIOS.find(s => s.id === selectedNicheId) || SCENARIOS[0];
  const NicheIcon = scenario.icon;

  const handleChooseSlot = (slot: string) => {
    setPickedSlot(slot);
    setStep('confirmed');
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#F6F9F6] dark:bg-[#091416] text-[#122F33] dark:text-[#EDF6F3] overflow-y-auto flex flex-col">
      {/* Clean Client-Facing Top Bar (no internal navigation or finances) */}
      <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#112124]/95 backdrop-blur border-b border-[#DBE6E1] dark:border-[#203A3E] px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <GrowthLogoMark className="w-9 h-9" />
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-extrabold truncate">Демонстрация работы 6AI</div>
            <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1] truncate">
              Учебный пример · Без внутренних данных компании
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#162B2E] px-3.5 py-2 text-xs font-bold text-[#122F33] dark:text-[#EDF6F3] hover:bg-[#F0F5F1] dark:hover:bg-[#1E3A3E] min-h-[42px] whitespace-nowrap shrink-0"
        >
          <X className="w-4 h-4" />
          <span>Закрыть</span>
        </button>
      </div>

      <div className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        {/* Niche Picker Strip */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
          {SCENARIOS.map(item => {
            const active = item.id === scenario.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedNicheId(item.id);
                  setPickedSlot(null);
                  setStep('chat');
                }}
                className={`px-3.5 py-2 rounded-[12px] text-xs font-bold whitespace-nowrap shrink-0 transition border min-h-[40px] ${
                  active
                    ? 'bg-[#007459] text-white border-[#007459]'
                    : 'bg-white dark:bg-[#112124] text-[#506864] dark:text-[#9CB7B1] border-[#DBE6E1] dark:border-[#203A3E] hover:border-[#007459]/50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Main Interactive Phone / Presentation Card */}
        <div className="gos-card p-5 sm:p-8 animate-gos-in">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Left Context */}
            <div className="md:col-span-5 space-y-4">
              <div className="flex items-center gap-3">
                {scenario.id === 'massage' ? (
                  <SalonLotusIcon className="w-12 h-12 shrink-0" />
                ) : (
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${scenario.tint}`}>
                    <NicheIcon className="w-6 h-6" />
                  </div>
                )}
                <div>
                  <div className="text-xs font-semibold text-[#007459] dark:text-[#6EE7B7]">
                    {scenario.label}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold">{scenario.businessName}</h2>
                </div>
              </div>

              <p className="text-sm text-[#506864] dark:text-[#9CB7B1] leading-relaxed">
                {scenario.problemLine} 6AI отвечает мгновенно, консультирует по прайсу и записывает в календарь.
              </p>

              <div className="space-y-2 text-xs text-[#506864] dark:text-[#9CB7B1] pt-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#007459] dark:text-[#6EE7B7] shrink-0" />
                  <span>Ответ за несколько секунд 24/7</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#007459] dark:text-[#6EE7B7] shrink-0" />
                  <span>Проверка свободного времени и запись</span>
                </div>
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-[#007459] dark:text-[#6EE7B7] shrink-0" />
                  <span>Передача диалога живому администратору</span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPickedSlot(null);
                    setStep('chat');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] px-3.5 py-2.5 text-xs font-bold hover:bg-[#F0F5F1] dark:hover:bg-[#162B2E]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Начать заново</span>
                </button>
                {onOutcomeSelected && (
                  <button
                    type="button"
                    onClick={() => setStep('outcome')}
                    className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#007459] hover:bg-[#005E48] text-white px-4 py-2.5 text-xs font-bold"
                  >
                    <span>Итог встречи</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Right Live Chat Mockup */}
            <div className="md:col-span-7">
              <div className="rounded-[24px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-[#DBE6E1] dark:border-[#203A3E] pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#007459] text-white text-xs font-extrabold flex items-center justify-center">
                      6AI
                    </div>
                    <div>
                      <div className="text-xs font-extrabold">{scenario.businessName} · Помощник</div>
                      <div className="text-[11px] text-[#007459] dark:text-[#6EE7B7]">Учебный диалог</div>
                    </div>
                  </div>
                </div>

                {step === 'outcome' ? (
                  <div className="py-4 space-y-3">
                    <h3 className="text-base font-extrabold">Выберите результат встречи</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {[
                        'Заинтересован',
                        'Согласовали пилот',
                        'Связаться позже',
                        'Отказался',
                        'Нужна помощь руководителя',
                      ].map(label => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => {
                            onOutcomeSelected?.(label, scenario.label);
                            onClose();
                          }}
                          className="min-h-[46px] rounded-[14px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-4 py-3 text-left text-xs font-bold hover:border-[#007459] hover:bg-[#DBF5E9]/40 transition"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Customer 1 */}
                    <div className="flex justify-start">
                      <div className="max-w-[85%] rounded-[16px] rounded-tl-[4px] bg-[#E2EEFF] dark:bg-[#152D46] px-4 py-2.5 text-sm font-medium text-[#122F33] dark:text-[#EDF6F3]">
                        {scenario.customerMsg1}
                      </div>
                    </div>
                    {/* AI 1 */}
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-[16px] rounded-tr-[4px] bg-[#DBF5E9] dark:bg-[#123B32] px-4 py-2.5 text-sm font-medium text-[#122F33] dark:text-[#EDF6F3]">
                        {scenario.aiMsg1}
                      </div>
                    </div>
                    {/* Customer 2 */}
                    <div className="flex justify-start">
                      <div className="max-w-[85%] rounded-[16px] rounded-tl-[4px] bg-[#E2EEFF] dark:bg-[#152D46] px-4 py-2.5 text-sm font-medium text-[#122F33] dark:text-[#EDF6F3]">
                        {scenario.customerMsg2}
                      </div>
                    </div>
                    {/* AI 2 */}
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-[16px] rounded-tr-[4px] bg-[#DBF5E9] dark:bg-[#123B32] px-4 py-2.5 text-sm font-medium text-[#122F33] dark:text-[#EDF6F3]">
                        {scenario.aiMsg2}
                      </div>
                    </div>

                    {/* Interactive Slot Buttons */}
                    {step === 'chat' && (
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        {scenario.slots.map(slot => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => handleChooseSlot(slot)}
                            className="min-h-[48px] rounded-[14px] border-2 border-[#007459] bg-white dark:bg-[#112124] text-[#007459] dark:text-[#6EE7B7] text-base font-extrabold tabular-nums hover:bg-[#007459] hover:text-white transition"
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Confirmed Booking Card */}
                    {step === 'confirmed' && pickedSlot && (
                      <div className="space-y-3 animate-gos-in pt-1">
                        <div className="flex justify-start">
                          <div className="rounded-[16px] rounded-tl-[4px] bg-[#E2EEFF] dark:bg-[#152D46] px-4 py-2 text-sm font-bold tabular-nums">
                            {pickedSlot}
                          </div>
                        </div>
                        <div className="rounded-[18px] border border-[#007459]/30 bg-white dark:bg-[#112124] p-4 shadow-sm space-y-2">
                          <div className="flex items-center gap-2 text-[#007459] dark:text-[#6EE7B7] text-sm font-extrabold">
                            <CheckCircle2 className="w-5 h-5" />
                            <span>Запись подтверждена</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                            <div>
                              <div className="text-[#506864] dark:text-[#9CB7B1]">Услуга</div>
                              <div className="font-bold mt-0.5">{scenario.serviceName}</div>
                            </div>
                            <div>
                              <div className="text-[#506864] dark:text-[#9CB7B1]">Время</div>
                              <div className="font-bold mt-0.5 tabular-nums flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-[#007459]" />
                                Сегодня, {pickedSlot}
                              </div>
                            </div>
                            <div>
                              <div className="text-[#506864] dark:text-[#9CB7B1]">Длительность</div>
                              <div className="font-bold mt-0.5">{scenario.duration}</div>
                            </div>
                            <div>
                              <div className="text-[#506864] dark:text-[#9CB7B1]">Стоимость</div>
                              <div className="font-bold mt-0.5 tabular-nums">{scenario.price}</div>
                            </div>
                          </div>
                          <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1] pt-2 border-t border-[#DBE6E1] dark:border-[#203A3E]">
                            Владелец сразу видит новую запись в учебном календаре и карточке клиента CRM.
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

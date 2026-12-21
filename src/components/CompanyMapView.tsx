import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { Growth4DataBundle } from '../types/growth4';
import { GrowthLogoMark, SectionIllustration } from './GrowthIllustrations';

interface CompanyMapViewProps {
  data: Growth4DataBundle;
  legacyDealsCount: number;
  legacyTasksCount: number;
  onNavigate: (tab: string) => void;
  onOpenDemo: () => void;
}

export const CompanyMapView: React.FC<CompanyMapViewProps> = ({
  data,
  legacyDealsCount,
  legacyTasksCount,
  onNavigate,
  onOpenDemo,
}) => {
  const realBusinesses = data.businesses.filter(b => !b.isDemo).length;
  const realPayments = data.payments.filter(p => !p.isDemo).length;
  const realOnboarding = data.onboardingProjects.filter(p => !p.isDemo).length;
  const activePartners = data.users.filter(u => u.active && u.role !== 'founder' && u.role !== 'operations').length;
  const allowedFeatures = data.productFeatures.filter(f => f.allowedToSell).length;

  const nodes: Array<{
    id: string;
    tab: string;
    title: string;
    desc: string;
    stat: string;
    tone: string;
    kind: 'chat' | 'marketing' | 'route' | 'team' | 'income' | 'globe' | 'grants' | 'automation' | 'legal' | 'roadmap' | 'academy' | 'ai';
    isDemoAction?: boolean;
  }> = [
    {
      id: 'product',
      tab: 'onboarding',
      title: 'Продукт 6AI',
      desc: 'Готовность функций к продаже',
      stat: `${allowedFeatures} из ${data.productFeatures.length} готово`,
      tone: 'bg-[#DBF5E9] dark:bg-[#123B32]',
      kind: 'chat',
    },
    {
      id: 'marketing',
      tab: 'marketing',
      title: 'Продвижение',
      desc: 'Реклама, контент, автоматизации',
      stat: `${data.adCampaigns.length} кампаний · ${data.contentItems.length} материалов`,
      tone: 'bg-[#FFF1D5] dark:bg-[#3B3014]',
      kind: 'marketing',
    },
    {
      id: 'sales',
      tab: 'sales-field',
      title: 'Торговые и маршруты',
      desc: 'Обход точек и демонстрации',
      stat: `${realBusinesses} бизнесов · ${data.visits.filter(v => !v.isDemo).length} визитов`,
      tone: 'bg-[#E2EEFF] dark:bg-[#152D46]',
      kind: 'route',
    },
    {
      id: 'demo',
      tab: 'demo',
      title: 'Показать клиенту',
      desc: 'Интерактивный сценарий для встречи',
      stat: 'Готово к показу',
      tone: 'bg-[#FFE8DC] dark:bg-[#3A2218]',
      kind: 'chat',
      isDemoAction: true,
    },
    {
      id: 'crm',
      tab: 'crm',
      title: 'CRM и клиенты',
      desc: 'Воронка сделок и контакты',
      stat: `${legacyDealsCount} сделок`,
      tone: 'bg-[#DBF5E9] dark:bg-[#123B32]',
      kind: 'roadmap',
    },
    {
      id: 'onboarding',
      tab: 'onboarding',
      title: 'Внедрение и запуск',
      desc: 'Путь клиента до полезного результата',
      stat: `${realOnboarding} запусков`,
      tone: 'bg-[#E2EEFF] dark:bg-[#152D46]',
      kind: 'automation',
    },
    {
      id: 'finance',
      tab: 'commissions',
      title: 'Деньги и комиссии',
      desc: 'Выручка, выплаты, возвраты',
      stat: `${realPayments} подтв. оплат`,
      tone: 'bg-[#FFF1D5] dark:bg-[#3B3014]',
      kind: 'income',
    },
    {
      id: 'partners',
      tab: 'partners-academy',
      title: 'Партнёры и академия',
      desc: 'Заявки, обучение и допуск',
      stat: `${activePartners} актив. · ${data.partnerApplications.length} заявок`,
      tone: 'bg-[#EDE9FE] dark:bg-[#2A2246]',
      kind: 'academy',
    },
    {
      id: 'scaling',
      tab: 'scaling',
      title: 'Города и страны',
      desc: 'От Атырау к новым рынкам',
      stat: `${data.cities.length} городов · ${data.countries.length} стран`,
      tone: 'bg-[#E2EEFF] dark:bg-[#152D46]',
      kind: 'globe',
    },
    {
      id: 'grants',
      tab: 'opportunities',
      title: 'Гранты и конкурсы',
      desc: 'Господдержка и субсидии',
      stat: `${data.opportunities.length} программ`,
      tone: 'bg-[#DBF5E9] dark:bg-[#123B32]',
      kind: 'grants',
    },
    {
      id: 'team',
      tab: 'delegation',
      title: 'Команда и поручения',
      desc: 'Делегирование и контроль сроков',
      stat: `${data.delegatedTasks.length} поручений`,
      tone: 'bg-[#FFF1D5] dark:bg-[#3B3014]',
      kind: 'team',
    },
    {
      id: 'legal',
      tab: 'company_ops',
      title: 'Юридическое и риски',
      desc: 'Договоры и защита данных',
      stat: `${legacyTasksCount} задач в плане`,
      tone: 'bg-[#E2EEFF] dark:bg-[#152D46]',
      kind: 'legal',
    },
  ];

  return (
    <div className="space-y-6 pb-8 animate-gos-in">
      <div className="gos-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-br from-[#DBF5E9] via-[#EAF8F2] to-[#E2EEFF] dark:from-[#123B32] dark:via-[#112B2D] dark:to-[#152D46]">
        <div className="flex items-center gap-4">
          <GrowthLogoMark className="w-12 h-12" />
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Как работает моя компания</h2>
            <p className="text-sm text-[#506864] dark:text-[#9CB7B1] mt-1">
              Продвижение → Встречи → Показ 6AI → Внедрение → Оплата → Комиссии → Новые города.
            </p>
          </div>
        </div>
      </div>

      {/* Connected Flow Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {nodes.map((node, index) => (
          <button
            key={node.id}
            type="button"
            onClick={() => (node.isDemoAction ? onOpenDemo() : onNavigate(node.tab))}
            className="gos-card gos-card-interactive p-5 text-left flex flex-col justify-between gap-4 group"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-bold text-[#007459] dark:text-[#6EE7B7]">
                  {String(index + 1).padStart(2, '0')} · {node.stat}
                </div>
                <h3 className="text-lg font-extrabold leading-snug">{node.title}</h3>
                <p className="text-xs text-[#506864] dark:text-[#9CB7B1]">{node.desc}</p>
              </div>
              <div className={`w-16 h-16 rounded-[16px] ${node.tone} p-1.5 flex items-center justify-center shrink-0`}>
                <SectionIllustration kind={node.kind} className="w-full h-full" />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-bold text-[#007459] dark:text-[#6EE7B7] pt-2 border-t border-[#DBE6E1] dark:border-[#203A3E]">
              <span>Открыть раздел</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

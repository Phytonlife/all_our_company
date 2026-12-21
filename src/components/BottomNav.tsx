import React from 'react';
import { Home, Megaphone, Users, Wallet, Menu, MapPin, Presentation, Briefcase } from 'lucide-react';
import type { SystemRole } from '../types/growth4';

interface BottomNavProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
  onOpenClientDemo?: () => void;
  todayCount: number;
  userRole?: SystemRole;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onNavigate,
  onOpenClientDemo,
  todayCount,
  userRole,
}) => {
  const isFieldRole = userRole === 'sales_rep' || userRole === 'referral_partner';

  const tabs = isFieldRole
    ? [
        { id: 'hq', label: 'Мой день', icon: Home, badge: null },
        { id: 'sales-field', label: 'Карта', icon: MapPin, badge: null },
        { id: 'demo-action', label: 'Показ', icon: Presentation, badge: null },
        { id: 'crm', label: 'Сделки', icon: Briefcase, badge: null },
        { id: 'commissions', label: 'Доход', icon: Wallet, badge: null },
      ]
    : [
        { id: 'hq', label: 'Главная', icon: Home, badge: todayCount > 0 ? todayCount : null },
        { id: 'promotion-machine', label: 'Продвиж.', icon: Megaphone, badge: null },
        { id: 'sales-field', label: 'Продажи', icon: MapPin, badge: null },
        { id: 'org-partners', label: 'Команда', icon: Users, badge: null },
        { id: 'menu', label: 'Ещё', icon: Menu, badge: null },
      ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white/95 dark:bg-[#112124]/95 backdrop-blur-md border-t border-[#DBE6E1] dark:border-[#203A3E] pb-safe">
      <div className="grid grid-cols-5 items-center h-16 max-w-lg mx-auto px-1">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => (tab.id === 'demo-action' && onOpenClientDemo ? onOpenClientDemo() : onNavigate(tab.id))}
              className={`flex flex-col items-center justify-center h-full relative py-1 transition-colors active:scale-95 min-h-[44px] ${
                isActive
                  ? 'text-[#007459] dark:text-[#6EE7B7] font-extrabold'
                  : 'text-[#506864] dark:text-[#9CB7B1] hover:text-[#122F33] dark:hover:text-white font-semibold'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-105' : ''}`} />
                {tab.badge && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-[#007459] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-1 tracking-tight leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

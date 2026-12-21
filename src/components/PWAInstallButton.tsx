import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Download, Smartphone, X, CheckCircle2, Share } from 'lucide-react';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // If already running in standalone mode, hide button
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop flow
  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={`flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium shadow-sm transition active:scale-95 ${
          compact ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-2 text-sm'
        }`}
        title="Установить приложение на устройство"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Установить PWA</span>
      </button>
    );
  }

  // iOS Safari flow
  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center gap-1.5 rounded-lg border border-[#DBE6E1] dark:border-[#28484D] bg-[#F0F5F1] dark:bg-[#162B2E]/85 hover:bg-slate-700 text-[#122F33] dark:text-[#E2F0EC] font-medium transition active:scale-95 ${
            compact ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-2 text-sm'
          }`}
          title="Инструкция по установке на iPhone / iPad"
        >
          <Smartphone className="w-3.5 h-3.5 text-indigo-400" />
          <span>На экран iPhone</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#112124] border border-[#DBE6E1] dark:border-[#28484D] p-6 shadow-2xl text-[#122F33] dark:text-[#EDF6F3]">
              <div className="flex items-center justify-between pb-3 border-b border-[#DBE6E1] dark:border-[#203A3E]">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-indigo-400" />
                  <h3 className="font-semibold text-base">Установка на iPhone / iPad</h3>
                </div>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg text-[#506864] dark:text-[#9CB7B1] hover:text-white hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-4 space-y-3.5 text-sm text-[#3B5553] dark:text-[#CBD9D5]">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center shrink-0 text-xs font-bold mt-0.5">
                    1
                  </div>
                  <div>
                    В нижней панели браузера Safari нажмите кнопку <strong className="text-[#122F33] dark:text-white flex items-center gap-1 inline-flex"><Share className="w-3.5 h-3.5" /> Поделиться</strong>.
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center shrink-0 text-xs font-bold mt-0.5">
                    2
                  </div>
                  <div>
                    Прокрутите меню вниз и выберите <strong className="text-[#122F33] dark:text-white">«На экран "Домой"»</strong> (Add to Home Screen).
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center shrink-0 text-xs font-bold mt-0.5">
                    3
                  </div>
                  <div>
                    Нажмите <strong className="text-[#122F33] dark:text-white">«Добавить»</strong> в правом верхнем углу. Growth OS появится среди приложений на телефоне.
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-[#DBE6E1] dark:border-[#203A3E] flex items-center gap-2 text-xs text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Приложение будет открываться без адресной строки Safari!</span>
              </div>

              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full py-2.5 rounded-xl bg-[#F0F5F1] dark:bg-[#162B2E] hover:bg-slate-700 text-[#122F33] dark:text-[#E2F0EC] text-sm font-medium transition"
              >
                Понятно
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  // Fallback for desktop Chrome when prompt isn't fired yet
  return (
    <button
      onClick={() => setShowIOSGuide(true)}
      className={`flex items-center gap-1.5 rounded-lg border border-[#DBE6E1] dark:border-[#28484D] bg-[#F0F5F1] dark:bg-[#162B2E]/85 hover:bg-slate-700 text-[#3B5553] dark:text-[#CBD9D5] font-medium transition ${
        compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs'
      }`}
    >
      <Download className="w-3.5 h-3.5 text-[#506864] dark:text-[#9CB7B1]" />
      <span>PWA</span>
    </button>
  );
};

import React from 'react';
import { useApp } from '../context/AppContext';
import type { Language } from '../types/eco';

export const Footer: React.FC = () => {
  const { setView, language, setLanguage, t, openAuthModal, user } = useApp();

  const languages: Array<{ code: Language; label: string }> = [
    { code: 'en', label: 'English' },
    { code: 'kn', label: 'ಕನ್ನಡ' },
    { code: 'hi', label: 'हिन्दी' },
  ];

  return (
    <footer className="mt-20 border-t border-[#DCE4D9] bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-8">
          <div className="max-w-md space-y-2">
            <div className="font-display text-lg font-bold text-[#132217]">{t.brand}</div>
            <p className="text-sm text-[#4B5D50] leading-relaxed">{t.footer.note}</p>
          </div>

          <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-[#4B5D50]">
            <button type="button" onClick={() => setView('scanner')} className="hover:text-[#132217] transition-colors cursor-pointer">
              {t.nav.scanner}
            </button>
            <button type="button" onClick={() => setView('assistant')} className="hover:text-[#132217] transition-colors cursor-pointer">
              {t.nav.assistant}
            </button>
            <button type="button" onClick={() => setView('centres')} className="hover:text-[#132217] transition-colors cursor-pointer">
              {t.nav.centres}
            </button>
            <button type="button" onClick={() => setView('report')} className="hover:text-[#132217] transition-colors cursor-pointer">
              {t.nav.report}
            </button>
            <button type="button" onClick={() => setView('dashboard')} className="hover:text-[#132217] transition-colors cursor-pointer">
              {t.nav.dashboard}
            </button>
            {user?.role === 'admin' ? (
              <button type="button" onClick={() => setView('admin')} className="hover:text-[#132217] transition-colors cursor-pointer">
                {t.nav.admin}
              </button>
            ) : (
              <button type="button" onClick={() => openAuthModal('admin')} className="hover:text-[#132217] transition-colors cursor-pointer">
                {t.nav.admin}
              </button>
            )}
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#DCE4D9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-xs text-[#4B5D50]">{t.footer.copyright}</p>

          <div className="flex items-center gap-1 p-1 bg-[#F6F8F5] rounded-lg self-start sm:self-auto" role="group" aria-label="Language selector">
            {languages.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  language === lang.code ? 'bg-white text-[#132217] shadow-sm' : 'text-[#4B5D50] hover:text-[#132217]'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useApp, type AppView } from '../context/AppContext';
import type { Language } from '../types/eco';

export const Header: React.FC = () => {
  const { view, setView, t, user, logout, openAuthModal, language, setLanguage } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'scanner', label: t.nav.scanner },
    { id: 'assistant', label: t.nav.assistant },
    { id: 'centres', label: t.nav.centres },
    { id: 'report', label: t.nav.report },
    { id: 'dashboard', label: t.nav.dashboard },
  ];

  const handleNav = (id: AppView) => {
    setView(id);
    setMenuOpen(false);
  };

  const languages: Array<{ code: Language; label: string }> = [
    { code: 'en', label: 'English' },
    { code: 'kn', label: 'ಕನ್ನಡ' },
    { code: 'hi', label: 'हिन्दी' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#F6F8F5]/95 backdrop-blur-md border-b border-[#DCE4D9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-xl font-bold tracking-tight text-[#132217] hover:text-[#1B6B46] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t.brand}
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5D50]" aria-label="Primary navigation">
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-[#132217] font-semibold' : 'hover:text-[#132217]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#1B6B46]" />
                )}
              </button>
            );
          })}
          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'admin' ? 'text-[#132217] font-semibold' : 'hover:text-[#132217]'
              }`}
            >
              {t.nav.admin}
              {view === 'admin' && (
                <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#1B6B46]" />
              )}
            </button>
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 text-sm font-medium text-[#132217] bg-white border border-[#DCE4D9] rounded-lg hover:bg-[#EDF2EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={user.email}
            >
              {t.nav.signOut}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.signIn}
            </button>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="md:hidden p-2 -mr-2 text-[#132217] hover:bg-[#EDF2EC] rounded-lg transition-colors cursor-pointer"
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile navigation panel */}
      {menuOpen && (
        <div className="md:hidden border-t border-[#DCE4D9] bg-white px-4 py-4 space-y-4">
          <nav className="flex flex-col space-y-1">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                view === 'home' ? 'bg-[#E8F2EC] text-[#1B6B46]' : 'text-[#132217] hover:bg-[#F6F8F5]'
              }`}
            >
              {t.nav.home}
            </button>
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  view === item.id ? 'bg-[#E8F2EC] text-[#1B6B46]' : 'text-[#132217] hover:bg-[#F6F8F5]'
                }`}
              >
                {item.label}
              </button>
            ))}
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => handleNav('admin')}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  view === 'admin' ? 'bg-[#E8F2EC] text-[#1B6B46]' : 'text-[#132217] hover:bg-[#F6F8F5]'
                }`}
              >
                {t.nav.admin}
              </button>
            )}
          </nav>

          <div className="pt-3 border-t border-[#DCE4D9] flex items-center justify-between gap-2">
            <span className="text-xs text-[#4B5D50]">Language</span>
            <div className="flex items-center gap-1 p-1 bg-[#F6F8F5] rounded-lg">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    language === lang.code ? 'bg-white text-[#132217] shadow-sm' : 'text-[#4B5D50]'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-1">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMenuOpen(false);
                }}
                className="w-full py-2.5 text-sm font-medium text-[#132217] border border-[#DCE4D9] rounded-lg hover:bg-[#F6F8F5] cursor-pointer"
              >
                {t.nav.signOut} ({user.name})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openAuthModal('signin');
                }}
                className="w-full py-2.5 text-sm font-medium text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] cursor-pointer"
              >
                {t.nav.signIn}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

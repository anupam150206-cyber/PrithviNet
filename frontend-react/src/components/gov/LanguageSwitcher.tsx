// frontend-react/src/components/gov/LanguageSwitcher.tsx
import React from 'react';
import { useTranslation } from 'react-i18next';

const KEY = 'prithvinet_lang';

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();

  const setLang = (lng: 'en' | 'hi') => {
    i18n.changeLanguage(lng);
    localStorage.setItem(KEY, lng);
    document.documentElement.lang = lng;
  };

  return (
    <div aria-label="Language switcher" className="flex items-center gap-2 text-sm font-semibold">
      <button
        aria-label="Switch to English"
        onClick={() => setLang('en')}
        className="gov-btn"
        style={{ color: '#fff', opacity: i18n.language === 'en' ? 1 : 0.6, background: 'transparent' }}
      >
        EN
      </button>
      <span style={{ color: 'rgba(255,255,255,0.7)' }}>|</span>
      <button
        aria-label="Switch to Hindi"
        onClick={() => setLang('hi')}
        className="gov-btn gov-hi"
        style={{ color: '#fff', opacity: i18n.language === 'hi' ? 1 : 0.6, background: 'transparent' }}
      >
        हिंदी
      </button>
    </div>
  );
}

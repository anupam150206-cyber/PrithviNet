// frontend-react/src/i18n/index.ts
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import hi from './locales/hi.json';

const STORAGE_KEY = 'prithvinet_lang';

type Lang = 'en' | 'hi';

const getUrlLang = (): Lang | null => {
  const lang = new URLSearchParams(window.location.search).get('lang');
  if (lang === 'en' || lang === 'hi') return lang;
  return null;
};

const detectLang = (): Lang => {
  const urlLang = getUrlLang();
  if (urlLang) return urlLang;
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'en' || saved === 'hi') return saved;
  return 'en';
};

export const formatIndian = (value: number): string =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value);

const lng = detectLang();

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    hi: { translation: hi },
  },
  lng,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

document.documentElement.lang = lng;
localStorage.setItem(STORAGE_KEY, lng);

i18n.on('languageChanged', (next) => {
  if (next === 'en' || next === 'hi') {
    localStorage.setItem(STORAGE_KEY, next);
    document.documentElement.lang = next;
  }
});

export default i18n;

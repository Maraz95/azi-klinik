import tr from './tr.json';
import en from './en.json';

export type Dil = 'tr' | 'en';
export type Sayfa = 'home' | 'aligners' | 'smart' | 'contact';

export const metin = { tr, en };

/** Her sayfanın iki dildeki adresi. Menü ve dil düğmesi buradan okur. */
export const yollar: Record<Sayfa, Record<Dil, string>> = {
  home: { tr: '/', en: '/en' },
  aligners: { tr: '/tedaviler/seffaf-plak', en: '/en/treatments/clear-aligners' },
  smart: { tr: '/akilli-klinik', en: '/en/smart-clinic' },
  contact: { tr: '/iletisim', en: '/en/contact' },
};
export const sayfalar = Object.keys(yollar) as Sayfa[];
export const tedaviler = ['plak', 'implant', 'kanal', 'dolgu'] as const;

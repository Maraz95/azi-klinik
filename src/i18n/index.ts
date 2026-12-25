import tr from './tr.json';
import en from './en.json';

export type Dil = 'tr' | 'en';
export type Sayfa = 'home' | 'aligners' | 'implant' | 'kanal' | 'dolgu' | 'smart' | 'contact';

export const metin = { tr, en };

/** Her sayfanın iki dildeki adresi. Menü ve dil düğmesi buradan okur. */
export const yollar: Record<Sayfa, Record<Dil, string>> = {
  home: { tr: '/', en: '/en' },
  aligners: { tr: '/tedaviler/seffaf-plak', en: '/en/treatments/clear-aligners' },
  implant: { tr: '/tedaviler/implant', en: '/en/treatments/dental-implant' },
  kanal: { tr: '/tedaviler/kanal-tedavisi', en: '/en/treatments/root-canal' },
  dolgu: { tr: '/tedaviler/estetik-dolgu', en: '/en/treatments/tooth-coloured-filling' },
  smart: { tr: '/akilli-klinik', en: '/en/smart-clinic' },
  contact: { tr: '/iletisim', en: '/en/contact' },
};
export const tedaviler = ['plak', 'implant', 'kanal', 'dolgu'] as const;
export const tedaviSayfa = { plak: 'aligners', implant: 'implant', kanal: 'kanal', dolgu: 'dolgu' } as const;
/** Tedaviler dışındaki sayfalar. Tedaviler menüde ve altlıkta kendi listesindedir. */
export const sayfalar = ['home', 'smart', 'contact'] as const;

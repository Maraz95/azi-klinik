# Azı Akıllı Diş Kliniği

Diş tedavisini hastaya tablet üzerinden, başlamadan önce gösteren kurgusal bir akıllı klinik için hazırlanmış Türkçe ve İngilizce web sitesi. Web Tasarımı dersi final projesidir. Azı gerçek bir klinik değildir.

**Canlı site:** https://azi-klinik.vercel.app

## Teknolojiler

- [Astro](https://astro.build) (statik çıktı), sade CSS, az miktarda TypeScript
- Bricolage Grotesque ve Figtree (Fontsource, OFL lisansı)
- Test: Playwright, axe-core, Lighthouse
- Yayın: Vercel

## Kurulum

Node 22.12 veya üstü gerekir.

```bash
npm install
npm run dev      # geliştirme sunucusu: http://localhost:4321
npm run build    # dist/ klasörüne derler
npm test         # derlenen siteyi denetler (Google Chrome kurulu olmalı)
```

## Klasör yapısı

| Yer | İçerik |
|---|---|
| `src/styles/tokens.css` | Stil rehberi: renk, yazı, boşluk ve köşe değerlerinin tek yeri |
| `src/components/` | Header, Footer, Button, Slider, FormField ve diğer ortak parçalar |
| `src/lib/disler.ts` | 16 dişin yerini hesaplar; diş haritası ve plak çizimi buradan okur |
| `src/lib/kesit.ts` | Diş kesiti çizimleri; ana sayfa ve tedavi aşamaları buradan okur |
| `src/i18n/` | Türkçe ve İngilizce metinler, sayfa adresleri |
| `src/views/` | Sayfaların kendisi; iki dil aynı dosyayı kullanır |
| `src/pages/` | Adresler |
| `scripts/denetle.mjs` | Taşma, dokunma alanı, erişilebilirlik, dil, menü ve form denetimi |

İki dil dosyasından birinde eksik anahtar varsa derleme durur.

## Fotoğraflar

Hepsi Unsplash lisansıyla kullanıldı.

| Dosya | Fotoğrafçı | Kaynak |
|---|---|---|
| `tablet-plan.jpg` | Quang Tri NGUYEN | https://unsplash.com/photos/T-iifFLk3KU |
| `tablet-goruntu.jpg` | Quang Tri NGUYEN | https://unsplash.com/photos/VckdJzo7ig0 |
| `tarayici.jpg` | Quang Tri NGUYEN | https://unsplash.com/photos/ER1vKAWRqns |
| `seffaf-plak.jpg` | TDG Philippines | https://unsplash.com/photos/uTUsnv_UCSQ |
| `plak-eldiven.jpg` | Katarzyna Zygnerska | https://unsplash.com/photos/Mv7xZmOgrQk |
| `klinik-konusma.jpg` | TDG Philippines | https://unsplash.com/photos/Bg81yWKZlMg |
| `klinik-odasi.jpg` | Kari Bjorn Photography | https://unsplash.com/photos/Fdku_oMrDvk |

## Yapay zekâ kullanımı

Kod ve metinler Claude Code ile hazırlandı. Kullanılan skill: `impeccable`.

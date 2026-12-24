import React from 'react';
import { ArrowRight, Camera, MapPin, ShieldAlert, Recycle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_WASTE_CATEGORIES, WASTE_CATEGORY_META, type Language } from '../types/eco';

const HERO_IMAGE = '/src/assets/images/hero_waste_sorting_1798090474592.jpg';
const COMPOST_IMAGE = '/src/assets/images/eco_compost_studio_1798090472669.jpg';
const EWASTE_IMAGE = '/src/assets/images/eco_ewaste_sorting_1798090478173.jpg';
const PAPER_IMAGE = '/src/assets/images/eco_cardboard_paper_1798090473373.jpg';

export const LandingView: React.FC = () => {
  const { setView, setPendingGuideCategory, setPendingAssistantTab, t, language, setLanguage } = useApp();

  const openCategoryGuide = (cat: (typeof ALL_WASTE_CATEGORIES)[number]) => {
    setPendingGuideCategory(cat);
    setPendingAssistantTab('guides');
    setView('assistant');
  };

  const languages: Array<{ code: Language; label: string }> = [
    { code: 'en', label: 'English' },
    { code: 'kn', label: 'ಕನ್ನಡ' },
    { code: 'hi', label: 'हिन्दी' },
  ];

  return (
    <div className="animate-settle">
      {/* Hero section — balanced 2-column split + full-width 4-column proof strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-14 pb-12">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <p className="text-sm font-medium text-[#1B6B46]">{t.hero.kicker}</p>
                <div className="flex items-center gap-1 p-1 bg-white border border-[#DCE4D9] rounded-lg" role="group" aria-label="Choose language">
                  {languages.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => setLanguage(lang.code)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        language === lang.code
                          ? 'bg-[#E8F2EC] text-[#1B6B46]'
                          : 'text-[#4B5D50] hover:text-[#132217]'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-[#132217] leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', textWrap: 'balance' }}
              >
                {t.hero.title}
              </h1>
              <p className="mt-6 text-base sm:text-lg text-[#4B5D50] leading-relaxed max-w-xl">
                {t.hero.subtitle}
              </p>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setView('scanner')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#1B6B46] rounded-xl hover:bg-[#145336] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                {t.hero.primaryCta}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingAssistantTab('guides');
                  setView('assistant');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#132217] bg-white border border-[#DCE4D9] rounded-xl hover:bg-[#EDF2EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.hero.secondaryCta}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] lg:min-h-[420px] rounded-2xl overflow-hidden bg-[#E8F2EC] border border-[#DCE4D9]">
              <img
                src={HERO_IMAGE}
                alt="Sunlit home recycling station with clearly separated paper, glass, metal, and organics bins"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* 4-column summary strip spanning full width below the hero split */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border-y border-[#DCE4D9] divide-y lg:divide-y-0 lg:divide-x divide-[#DCE4D9]">
          <div className="py-5 pr-4 lg:pr-6">
            <div className="font-mono text-2xl font-medium text-[#132217] tabular-nums">{t.hero.metric1Value}</div>
            <div className="mt-1 text-xs sm:text-sm text-[#4B5D50]">{t.hero.metric1Label}</div>
          </div>
          <div className="py-5 pl-4 lg:px-6">
            <div className="font-mono text-2xl font-medium text-[#132217] tabular-nums">{t.hero.metric2Value}</div>
            <div className="mt-1 text-xs sm:text-sm text-[#4B5D50]">{t.hero.metric2Label}</div>
          </div>
          <div className="py-5 pr-4 lg:px-6">
            <div className="font-display text-xl sm:text-2xl font-semibold text-[#132217]">{t.hero.metric3Value}</div>
            <div className="mt-1 text-xs sm:text-sm text-[#4B5D50]">{t.hero.metric3Label}</div>
          </div>
          <div className="py-5 pl-4 lg:pl-6">
            <div className="font-display text-xl sm:text-2xl font-semibold text-[#132217]">{t.hero.metric4Value}</div>
            <div className="mt-1 text-xs sm:text-sm text-[#4B5D50]">{t.hero.metric4Label}</div>
          </div>
        </div>
      </section>

      {/* Core capabilities — asymmetric editorial bento layout */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#132217]" style={{ textWrap: 'balance' }}>
            {t.landing.featuresTitle}
          </h2>
          <p className="mt-3 text-base text-[#4B5D50] leading-relaxed">{t.landing.featuresSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Card 1 — wide photo card */}
          <div className="lg:col-span-7 bg-white border border-[#DCE4D9] rounded-2xl overflow-hidden flex flex-col">
            <div className="p-7 flex-1">
              <h3 className="font-display text-xl font-semibold text-[#132217]">{t.landing.feat1Title}</h3>
              <p className="mt-2.5 text-sm sm:text-base text-[#4B5D50] leading-relaxed max-w-xl">{t.landing.feat1Desc}</p>
              <button
                type="button"
                onClick={() => setView('scanner')}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B6B46] hover:text-[#145336] cursor-pointer"
              >
                {t.landing.startScanCta}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="h-56 sm:h-64 bg-[#EDF2EC] border-t border-[#DCE4D9]">
              <img
                src={PAPER_IMAGE}
                alt="Flattened cardboard boxes and bundled paper arranged inside a sunlit community recycling station"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Card 2 — composting */}
          <div className="lg:col-span-5 bg-white border border-[#DCE4D9] rounded-2xl overflow-hidden flex flex-col">
            <div className="p-7 flex-1">
              <h3 className="font-display text-xl font-semibold text-[#132217]">{t.landing.feat2Title}</h3>
              <p className="mt-2.5 text-sm text-[#4B5D50] leading-relaxed">{t.landing.feat2Desc}</p>
              <button
                type="button"
                onClick={() => {
                  setPendingGuideCategory('food_waste');
                  setPendingAssistantTab('guides');
                  setView('assistant');
                }}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B6B46] hover:text-[#145336] cursor-pointer"
              >
                {t.landing.openGuideCta}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="h-56 sm:h-64 bg-[#EDF2EC] border-t border-[#DCE4D9]">
              <img
                src={COMPOST_IMAGE}
                alt="Ceramic countertop compost bin with fresh vegetable peels, coffee grounds, dry leaves, and rich compost soil"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Card 3 — e-waste / map */}
          <div className="lg:col-span-5 bg-white border border-[#DCE4D9] rounded-2xl overflow-hidden flex flex-col">
            <div className="p-7 flex-1">
              <h3 className="font-display text-xl font-semibold text-[#132217]">{t.landing.feat3Title}</h3>
              <p className="mt-2.5 text-sm text-[#4B5D50] leading-relaxed">{t.landing.feat3Desc}</p>
              <button
                type="button"
                onClick={() => setView('centres')}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B6B46] hover:text-[#145336] cursor-pointer"
              >
                <MapPin className="w-4 h-4" />
                {t.landing.openMapCta}
              </button>
            </div>
            <div className="h-52 bg-[#EDF2EC] border-t border-[#DCE4D9]">
              <img
                src={EWASTE_IMAGE}
                alt="Neatly separated electronic waste items including cables, rechargeable batteries, and circuit boards"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Card 4 — reports & safety */}
          <div className="lg:col-span-7 bg-white border border-[#DCE4D9] rounded-2xl p-7 flex flex-col justify-between">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#132217]">{t.landing.feat4Title}</h3>
              <p className="mt-2.5 text-sm sm:text-base text-[#4B5D50] leading-relaxed max-w-xl">{t.landing.feat4Desc}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setView('report')}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] transition-colors cursor-pointer"
                >
                  {t.report.title}
                </button>
                <button
                  type="button"
                  onClick={() => setView('dashboard')}
                  className="px-4 py-2 text-sm font-medium text-[#132217] bg-[#F6F8F5] border border-[#DCE4D9] rounded-lg hover:bg-[#EDF2EC] transition-colors cursor-pointer"
                >
                  {t.nav.dashboard}
                </button>
              </div>
            </div>

            <div className="mt-8 p-5 rounded-xl bg-[#FDF6F6] border border-[#F1D5D5] flex items-start gap-3.5">
              <ShieldAlert className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-sm text-[#7F1D1D]">{t.landing.safetyNoteTitle}</h4>
                <p className="mt-1 text-xs sm:text-sm text-[#7F1D1D]/90 leading-relaxed">{t.landing.safetyNoteDesc}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Supported 11 waste categories interactive directory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-2xl mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#132217]">
            {t.landing.categoriesTitle}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#4B5D50]">{t.landing.categoriesSubtitle}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {ALL_WASTE_CATEGORIES.map((cat) => {
            const meta = WASTE_CATEGORY_META[cat];
            const isHazard = cat === 'batteries' || cat === 'medical_waste' || cat === 'hazardous_waste';
            return (
              <button
                key={cat}
                type="button"
                onClick={() => openCategoryGuide(cat)}
                className="group text-left p-4 bg-white border border-[#DCE4D9] rounded-xl hover:border-[#1B6B46] hover:bg-[#FBFDFA] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#4B5D50]">
                    {isHazard ? 'Special handling' : cat === 'food_waste' ? 'Organic' : 'Guide'}
                  </span>
                  <Recycle className="w-3.5 h-3.5 text-[#4B5D50] group-hover:text-[#1B6B46] transition-colors" />
                </div>
                <div className="mt-2 font-display text-base font-semibold text-[#132217]">{meta.label}</div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

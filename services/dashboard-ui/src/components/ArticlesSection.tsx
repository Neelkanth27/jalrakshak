import React, { useEffect, useState, useCallback } from 'react';
import { Newspaper, RefreshCw, ExternalLink, BookOpen, Droplets, CheckCircle2, X } from 'lucide-react';

interface NewsArticle {
  title: string;
  url: string;
  source: string;
  published_at: string;
  summary: string;
  tag: string;
}

interface HabitGuide {
  id: string;
  category: string;
  readTime: string;
  title: string;
  excerpt: string;
  points: string[];
}

const WATER_HABITS: HabitGuide[] = [
  {
    id: 'tds-vs-turbidity',
    category: 'Water Science',
    readTime: '2 min read',
    title: 'Why Crystal-Clear Water Can Still Be Unsafe',
    excerpt:
      'Visual clarity only catches suspended silt—dissolved heavy salts and chemical runoff remain invisible unless measured by conductivity.',
    points: [
      'Turbidity measures optical light scattering (NTU) from clay, rust, algae, or sewage.',
      'TDS (ppm) captures dissolved salts, hardness minerals, and ionic chemicals invisible to the eye.',
      'True everyday safety checks BOTH turbidity (< 1–5 NTU) and TDS (< 300–500 ppm) side by side.',
    ],
  },
  {
    id: 'daily-habits',
    category: 'Healthy Habits',
    readTime: '3 min read',
    title: 'Five Daily Drinking Water Habits for Every Household',
    excerpt:
      'Simple storage, flushing, and filter hygiene habits eliminate 80% of avoidable domestic water quality drops.',
    points: [
      'Flush stagnant tap lines for 10 seconds every morning before filling drinking vessels.',
      'Wash storage vessels and steel dispensers every 48 hours—biofilm builds fastest on warm surfaces.',
      'Avoid keeping open drinking containers near direct sunlight to curb algae bloom.',
      'Never test TDS in stainless steel or copper cups; always sample in clean glass or food-grade plastic.',
      'Check TDS and optical clarity monthly and after every monsoon pipe repair.',
    ],
  },
  {
    id: 'ro-mineral-balance',
    category: 'Filtration',
    readTime: '2 min read',
    title: 'RO Purifiers vs Tap Water: Finding the Mineral Sweet Spot',
    excerpt:
      'Ultra-low TDS (< 30 ppm) can strip healthy calcium and magnesium; aim for balanced mineralization.',
    points: [
      'Desirable BIS IS 10500 potable mineral window typically sits cleanly between 80 and 300 ppm.',
      'Values above 500 ppm impart salty taste and strain appliances; values above 1000 ppm demand RO filtration.',
      'If RO output drops below 40 ppm, a mineralizer cartridge helps restore taste and neutral pH.',
    ],
  },
  {
    id: 'monsoon-turbidity',
    category: 'Seasonal Care',
    readTime: '2 min read',
    title: 'Monsoon Water Safety: Watching Out for Turbidity Spikes',
    excerpt:
      'Heavy rain causes groundwater pressure shifts and pipeline seepage, driving sudden turbidity surges above 5 NTU.',
    points: [
      'First sign of seepage is cloudy tap water (5–30+ NTU) coupled with rising TDS.',
      'If AquaSure signals WARNING or ALARM, flush upstream filters and boil water for 1–3 minutes before drinking.',
      'Install a 5-micron sediment pre-filter ahead of carbon/RO stages during rainy months.',
    ],
  },
];

interface ArticlesSectionProps {
  getApiUrl: (path: string) => string;
}

export const ArticlesSection: React.FC<ArticlesSectionProps> = ({ getApiUrl }) => {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [updatedAt, setUpdatedAt] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedGuide, setSelectedGuide] = useState<HabitGuide | null>(null);

  const loadNews = useCallback(
    (force = false) => {
      setLoading(true);
      fetch(getApiUrl(`/water-news${force ? '?refresh=true' : ''}`))
        .then((res) => (res.ok ? res.json() : Promise.reject('News fetch failed')))
        .then((data) => {
          if (data && Array.isArray(data.articles)) {
            setArticles(data.articles);
            setUpdatedAt(data.updated_at || '');
          }
        })
        .catch(() => {
          setArticles([
            {
              title: 'WHO & BIS Potable Standards: Monitoring Turbidity and Dissolved Solids at the Edge',
              url: 'https://www.who.int/news-room/fact-sheets/drinking-water',
              source: 'World Health Organization',
              published_at: new Date().toUTCString(),
              summary:
                'Safe and readily available water is essential for public health, making continuous physical and chemical screening vital.',
              tag: 'Reference',
            },
          ]);
        })
        .finally(() => setLoading(false));
    },
    [getApiUrl]
  );

  useEffect(() => {
    loadNews(false);
    const interval = setInterval(() => loadNews(false), 1800000); // Auto-refresh every 30 mins
    return () => clearInterval(interval);
  }, [loadNews]);

  return (
    <section id="journal" className="space-y-8 scroll-mt-20">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200/80 dark:border-neutral-800 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-cyan-400">
            <Newspaper className="h-3.5 w-3.5" />
            AquaSure Water Journal
          </span>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#111111] dark:text-white mt-1">
            Live Water News & Safe Drinking Habits
          </h2>
          <p className="text-xs sm:text-sm text-[#7b7b7b] dark:text-slate-400 mt-1 max-w-2xl">
            Auto-updating headlines on global drinking water safety, contamination alerts, and practical habits to keep your water healthy.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {updatedAt && (
            <span className="text-[11px] text-neutral-400 dark:text-slate-500">
              Auto-synced {new Date(updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          <button
            onClick={() => loadNews(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium text-[#111111] dark:text-slate-200 transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Feed
          </button>
        </div>
      </div>

      {/* Live Auto-Updated News Wire */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
            Live Water Quality Dispatch (Auto-Updated)
          </h3>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Feed Active
          </span>
        </div>

        {loading && articles.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-40 rounded-2xl bg-white dark:bg-[#11141c] border border-neutral-200 dark:border-neutral-800 animate-pulse p-5"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {articles.slice(0, 6).map((item, idx) => (
              <a
                key={idx}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm hover:border-neutral-400 dark:hover:border-neutral-600 transition-all duration-200 hover:-translate-y-0.5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#f7f7f5] dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 font-medium text-neutral-600 dark:text-slate-300 truncate max-w-[160px]">
                      {item.source}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 text-neutral-400 group-hover:text-[#111111] dark:group-hover:text-white shrink-0 transition" />
                  </div>
                  <h4 className="text-sm font-semibold text-[#111111] dark:text-white leading-snug line-clamp-2 group-hover:underline">
                    {item.title}
                  </h4>
                  <p className="text-xs text-[#7b7b7b] dark:text-slate-400 line-clamp-3 leading-relaxed">
                    {item.summary}
                  </p>
                </div>
                <div className="pt-3 mt-3 border-t border-neutral-100 dark:border-neutral-800/70 text-[10px] text-neutral-400 dark:text-slate-500">
                  {item.published_at ? new Date(item.published_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent'}
                </div>
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Healthy Water Habits & Field Guides */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#111111] dark:text-cyan-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
            Healthy Water Habits & Knowledge Base
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {WATER_HABITS.map((guide) => (
            <div
              key={guide.id}
              onClick={() => setSelectedGuide(guide)}
              className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 shadow-sm hover:border-neutral-400 dark:hover:border-neutral-600 transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-700/40 font-medium">
                    {guide.category}
                  </span>
                  <span className="text-neutral-400">{guide.readTime}</span>
                </div>
                <h4 className="text-base font-semibold text-[#111111] dark:text-white tracking-tight">
                  {guide.title}
                </h4>
                <p className="text-xs text-[#7b7b7b] dark:text-slate-400 leading-relaxed">
                  {guide.excerpt}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800/70 flex items-center justify-between text-xs font-medium text-[#111111] dark:text-cyan-400">
                <span>Read practical checklist</span>
                <span>→</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Expandable Article Reader Modal */}
      {selectedGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-up">
          <div className="bg-white dark:bg-[#11141c] border border-neutral-200 dark:border-neutral-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 dark:border-neutral-800 pb-3">
              <div>
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#f7f7f5] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-slate-300">
                  {selectedGuide.category} · {selectedGuide.readTime}
                </span>
                <h3 className="text-lg font-semibold text-[#111111] dark:text-white mt-2">
                  {selectedGuide.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedGuide(null)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-[#111111] dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-[#555555] dark:text-slate-300 leading-relaxed">
              {selectedGuide.excerpt}
            </p>

            <div className="space-y-2.5 pt-1">
              {selectedGuide.points.map((pt, i) => (
                <div key={i} className="flex items-start gap-2.5 text-xs text-[#3a3a3a] dark:text-slate-300 leading-relaxed">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex justify-between items-center text-[11px] text-neutral-400">
              <span className="inline-flex items-center gap-1">
                <Droplets className="h-3.5 w-3.5 text-sky-500" /> AquaSure Knowledge Series
              </span>
              <button
                onClick={() => setSelectedGuide(null)}
                className="px-4 py-1.5 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] font-medium cursor-pointer"
              >
                Close Reader
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

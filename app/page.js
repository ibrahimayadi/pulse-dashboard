'use client';

import { useState, useEffect, useCallback } from 'react';

// ─── Utility helpers ────────────────────────────────
function formatNum(n) {
  if (n >= 1e12) return (n / 1e12).toFixed(2) + 'T';
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return n?.toLocaleString() ?? '—';
}

function timeAgo(ts) {
  const diff = Date.now() / 1000 - ts;
  if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
  if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
  return Math.floor(diff / 86400) + 'd ago';
}

const WEATHER_ICONS = {
  0: { icon: '☀', label: 'Clear' },
  1: { icon: '🌤', label: 'Mostly Clear' },
  2: { icon: '⛅', label: 'Partly Cloudy' },
  3: { icon: '☁', label: 'Overcast' },
  45: { icon: '🌫', label: 'Foggy' },
  48: { icon: '🌫', label: 'Icy Fog' },
  51: { icon: '🌦', label: 'Light Drizzle' },
  53: { icon: '🌦', label: 'Drizzle' },
  55: { icon: '🌧', label: 'Heavy Drizzle' },
  61: { icon: '🌧', label: 'Light Rain' },
  63: { icon: '🌧', label: 'Rain' },
  65: { icon: '🌧', label: 'Heavy Rain' },
  71: { icon: '❄', label: 'Light Snow' },
  73: { icon: '❄', label: 'Snow' },
  75: { icon: '❄', label: 'Heavy Snow' },
  80: { icon: '🌦', label: 'Rain Showers' },
  81: { icon: '🌧', label: 'Moderate Showers' },
  82: { icon: '⛈', label: 'Heavy Showers' },
  95: { icon: '⛈', label: 'Thunderstorm' },
};

function getWeatherInfo(code) {
  return WEATHER_ICONS[code] || { icon: '🌡', label: 'Unknown' };
}

const CITIES = [
  { name: 'Sfax', lat: 34.7406, lon: 10.7603 },
  { name: 'London', lat: 51.5074, lon: -0.1278 },
  { name: 'New York', lat: 40.7128, lon: -74.006 },
  { name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
];

// ─── Skeleton loaders ───────────────────────────────
function SkeletonCard({ h = 'h-32' }) {
  return <div className={`skeleton ${h} w-full`} />;
}

// ─── Sparkline SVG ──────────────────────────────────
function Sparkline({ data, color, width = 100, height = 32 }) {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 4) - 2;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id={`grad-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon
        points={`0,${height} ${points} ${width},${height}`}
        fill={`url(#grad-${color.replace('#','')})`}
      />
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ─── Change badge ───────────────────────────────────
function ChangeBadge({ value }) {
  if (value == null) return null;
  const positive = value >= 0;
  return (
    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-xs font-medium mono"
      style={{
        background: positive ? 'var(--glow-green)' : 'var(--glow-red)',
        color: positive ? 'var(--accent-green)' : 'var(--accent-red)',
      }}>
      {positive ? '↑' : '↓'} {Math.abs(value).toFixed(2)}%
    </span>
  );
}

// ─── Header ─────────────────────────────────────────
function Header({ lastUpdated, onRefresh, loading }) {
  const [time, setTime] = useState('');

  useEffect(() => {
    const tick = () => {
      setTime(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
      <div>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
               style={{ background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-purple))' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
            </svg>
          </div>
          <h1 className="text-xl font-bold">Pulse</h1>
          <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
            v1.0
          </span>
        </div>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Real-time data from 4 APIs — Weather, Crypto, GitHub, Hacker News
        </p>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg" style={{ background: 'var(--bg-elevated)' }}>
          <div className="w-1.5 h-1.5 rounded-full animate-pulse-soft" style={{ background: 'var(--accent-green)' }} />
          <span className="text-xs mono" style={{ color: 'var(--text-secondary)' }}>{time}</span>
        </div>
        <button onClick={onRefresh} disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
               className={loading ? 'animate-spin' : ''}>
            <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0118.8-4.3M22 12.5a10 10 0 01-18.8 4.3" />
          </svg>
          Refresh
        </button>
      </div>
    </header>
  );
}

// ─── Weather Widget ─────────────────────────────────
function WeatherWidget({ data, loading }) {
  const [city, setCity] = useState(0);

  if (loading || !data) {
    return (
      <div className="card p-5">
        <div className="skeleton h-4 w-20 mb-4" />
        <div className="skeleton h-12 w-32 mb-3" />
        <div className="skeleton h-4 w-40" />
      </div>
    );
  }

  const current = data.current;
  const weather = getWeatherInfo(current?.weather_code);
  const daily = data.daily;

  return (
    <div className="card p-5 animate-in">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="2">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" />
          </svg>
          <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Weather</span>
        </div>
        <div className="flex gap-1">
          {CITIES.map((c, i) => (
            <button key={c.name} onClick={() => setCity(i)}
              className="px-2 py-0.5 rounded text-xs transition-all"
              style={{
                background: i === city ? 'var(--accent-blue)' : 'var(--bg-elevated)',
                color: i === city ? 'white' : 'var(--text-muted)',
              }}>
              {c.name}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-4 mb-3">
        <span className="text-4xl">{weather.icon}</span>
        <div>
          <div className="text-3xl font-bold mono">{Math.round(current?.temperature_2m)}°C</div>
          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>{weather.label}</div>
        </div>
      </div>
      <div className="flex gap-4 text-xs" style={{ color: 'var(--text-muted)' }}>
        <span>💧 {current?.relative_humidity_2m}%</span>
        <span>💨 {current?.wind_speed_10m} km/h</span>
      </div>
      {daily && (
        <div className="flex gap-2 mt-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
          {daily.time?.slice(1, 5).map((day, i) => {
            const w = getWeatherInfo(daily.weather_code?.[i + 1]);
            return (
              <div key={day} className="flex-1 text-center">
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {new Date(day).toLocaleDateString('en', { weekday: 'short' })}
                </div>
                <div className="text-lg my-1">{w.icon}</div>
                <div className="text-xs mono">
                  <span style={{ color: 'var(--text-primary)' }}>{Math.round(daily.temperature_2m_max?.[i + 1])}°</span>
                  <span style={{ color: 'var(--text-muted)' }}> / {Math.round(daily.temperature_2m_min?.[i + 1])}°</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Crypto Widget ──────────────────────────────────
function CryptoWidget({ data, loading }) {
  if (loading || !data) {
    return (
      <div className="card p-5">
        <div className="skeleton h-4 w-24 mb-4" />
        {[1,2,3,4].map(i => <div key={i} className="skeleton h-14 w-full mb-2" />)}
      </div>
    );
  }

  return (
    <div className="card p-5 animate-in" style={{ animationDelay: '0.1s' }}>
      <div className="flex items-center gap-2 mb-4">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-amber)" strokeWidth="2">
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
        </svg>
        <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Crypto Markets</span>
        <span className="text-xs px-1.5 py-0.5 rounded ml-auto mono" style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
          LIVE
        </span>
      </div>
      <div className="space-y-1">
        {data.slice(0, 6).map((coin) => (
          <div key={coin.id} className="flex items-center gap-3 py-2.5 px-2 rounded-lg transition-colors"
               style={{ cursor: 'default' }}
               onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
               onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
            <img src={coin.image} alt="" width={24} height={24} className="rounded-full" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{coin.symbol?.toUpperCase()}</span>
                <span className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{coin.name}</span>
              </div>
            </div>
            <Sparkline
              data={coin.sparkline_in_7d?.price?.slice(-24)}
              color={coin.price_change_percentage_24h >= 0 ? 'var(--accent-green)' : 'var(--accent-red)'}
              width={60}
              height={24}
            />
            <div className="text-right" style={{ minWidth: '90px' }}>
              <div className="text-sm font-medium mono">
                ${coin.current_price?.toLocaleString(undefined, { minimumFractionDigits: coin.current_price < 1 ? 4 : 2, maximumFractionDigits: coin.current_price < 1 ? 4 : 2 })}
              </div>
              <ChangeBadge value={coin.price_change_percentage_24h} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── GitHub Trending Widget ─────────────────────────
function GitHubWidget({ data, loading }) {
  if (loading || !data) {
    return (
      <div className="card p-5">
        <div className="skeleton h-4 w-28 mb-4" />
        {[1,2,3].map(i => <div key={i} className="skeleton h-20 w-full mb-2" />)}
      </div>
    );
  }

  const repos = data.items?.slice(0, 6) || [];
  const LANG_COLORS = {
    JavaScript: '#f7df1e', TypeScript: '#3178c6', Python: '#3776ab', Rust: '#dea584',
    Go: '#00add8', Java: '#b07219', 'C++': '#f34b7d', C: '#555555', Ruby: '#701516',
    Swift: '#f05138', Kotlin: '#A97BFF', Dart: '#00b4ab', Vue: '#42b883',
  };

  return (
    <div className="card p-5 animate-in" style={{ animationDelay: '0.2s' }}>
      <div className="flex items-center gap-2 mb-4">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-purple)" strokeWidth="2">
          <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22" />
        </svg>
        <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Trending on GitHub</span>
        <span className="text-xs px-1.5 py-0.5 rounded ml-auto" style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
          This week
        </span>
      </div>
      <div className="space-y-2">
        {repos.map((repo) => (
          <a key={repo.id} href={repo.html_url} target="_blank" rel="noopener noreferrer"
             className="block p-3 rounded-lg transition-colors"
             style={{ background: 'var(--bg-base)', border: '1px solid transparent', textDecoration: 'none' }}
             onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border)'}
             onMouseLeave={e => e.currentTarget.style.borderColor = 'transparent'}>
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <span className="text-sm font-medium truncate" style={{ color: 'var(--accent-blue)' }}>
                {repo.full_name}
              </span>
              <span className="text-xs mono flex-shrink-0" style={{ color: 'var(--accent-amber)' }}>
                ★ {formatNum(repo.stargazers_count)}
              </span>
            </div>
            <p className="text-xs mb-2 line-clamp-1" style={{ color: 'var(--text-muted)' }}>
              {repo.description || 'No description'}
            </p>
            <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
              {repo.language && (
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full inline-block"
                        style={{ background: LANG_COLORS[repo.language] || '#888' }} />
                  {repo.language}
                </span>
              )}
              <span>🍴 {formatNum(repo.forks_count)}</span>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

// ─── News Widget ────────────────────────────────────
function NewsWidget({ data, loading }) {
  if (loading || !data) {
    return (
      <div className="card p-5">
        <div className="skeleton h-4 w-24 mb-4" />
        {[1,2,3,4].map(i => <div key={i} className="skeleton h-12 w-full mb-2" />)}
      </div>
    );
  }

  return (
    <div className="card p-5 animate-in" style={{ animationDelay: '0.15s' }}>
      <div className="flex items-center gap-2 mb-4">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-green)" strokeWidth="2">
          <path d="M4 22h16a2 2 0 002-2V4a2 2 0 00-2-2H8a2 2 0 00-2 2v16a2 2 0 01-2 2zm0 0a2 2 0 01-2-2v-9c0-1.1.9-2 2-2h2" />
        </svg>
        <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Hacker News — Top Stories</span>
      </div>
      <div className="space-y-1">
        {data.slice(0, 8).map((story, i) => (
          <a key={story.id} href={story.url || `https://news.ycombinator.com/item?id=${story.id}`}
             target="_blank" rel="noopener noreferrer"
             className="flex items-start gap-3 py-2.5 px-2 rounded-lg transition-colors"
             style={{ textDecoration: 'none' }}
             onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
             onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
            <span className="text-xs mono flex-shrink-0 w-5 text-right pt-0.5" style={{ color: 'var(--text-muted)' }}>
              {i + 1}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm leading-snug mb-1 truncate" style={{ color: 'var(--text-primary)' }}>
                {story.title}
              </p>
              <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                <span>▲ {story.score}</span>
                <span>{story.descendants || 0} comments</span>
                <span>{story.time ? timeAgo(story.time) : ''}</span>
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

// ─── API Status Widget ──────────────────────────────
function ApiStatusWidget({ statuses }) {
  const apis = [
    { name: 'Open-Meteo', desc: 'Weather data', color: 'var(--accent-cyan)', key: 'weather' },
    { name: 'CoinGecko', desc: 'Crypto prices', color: 'var(--accent-amber)', key: 'crypto' },
    { name: 'GitHub API', desc: 'Trending repos', color: 'var(--accent-purple)', key: 'github' },
    { name: 'Hacker News', desc: 'Top stories', color: 'var(--accent-green)', key: 'news' },
  ];

  return (
    <div className="card p-5 animate-in" style={{ animationDelay: '0.25s' }}>
      <div className="flex items-center gap-2 mb-4">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-blue)" strokeWidth="2">
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>
        <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>API Status</span>
      </div>
      <div className="space-y-2">
        {apis.map(api => {
          const status = statuses[api.key];
          const isOk = status === 'ok';
          const isLoading = status === 'loading';
          return (
            <div key={api.key} className="flex items-center gap-3 p-2.5 rounded-lg" style={{ background: 'var(--bg-base)' }}>
              <div className="w-2 h-2 rounded-full flex-shrink-0"
                   style={{
                     background: isLoading ? 'var(--accent-amber)' : isOk ? 'var(--accent-green)' : 'var(--accent-red)',
                     boxShadow: isOk ? '0 0 6px var(--accent-green)' : 'none',
                   }} />
              <div className="flex-1">
                <span className="text-xs font-medium">{api.name}</span>
                <span className="text-xs ml-2" style={{ color: 'var(--text-muted)' }}>{api.desc}</span>
              </div>
              <span className="text-xs mono" style={{ color: isLoading ? 'var(--accent-amber)' : isOk ? 'var(--accent-green)' : 'var(--accent-red)' }}>
                {isLoading ? 'fetching...' : isOk ? 'connected' : 'error'}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-4 pt-3 text-center" style={{ borderTop: '1px solid var(--border)' }}>
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
          All data fetched server-side via Next.js API routes
        </span>
      </div>
    </div>
  );
}

// ─── Tech Stack Badge ───────────────────────────────
function TechStack() {
  const techs = ['React 18', 'Next.js 14', 'Tailwind CSS', 'REST APIs', 'Server Components', 'Vercel'];
  return (
    <div className="flex flex-wrap gap-1.5 mt-6 justify-center">
      {techs.map(t => (
        <span key={t} className="px-2.5 py-1 rounded-md text-xs"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
          {t}
        </span>
      ))}
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────
export default function Dashboard() {
  const [weather, setWeather] = useState(null);
  const [crypto, setCrypto] = useState(null);
  const [github, setGithub] = useState(null);
  const [news, setNews] = useState(null);
  const [statuses, setStatuses] = useState({ weather: 'loading', crypto: 'loading', github: 'loading', news: 'loading' });
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setStatuses({ weather: 'loading', crypto: 'loading', github: 'loading', news: 'loading' });

    const fetchOne = async (url, key, setter) => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        if (data.error) throw new Error(data.error);
        setter(data);
        setStatuses(prev => ({ ...prev, [key]: 'ok' }));
      } catch (err) {
        console.error(`${key} error:`, err);
        setStatuses(prev => ({ ...prev, [key]: 'error' }));
      }
    };

    await Promise.allSettled([
      fetchOne('/api/weather?lat=34.74&lon=10.76', 'weather', setWeather),
      fetchOne('/api/crypto', 'crypto', setCrypto),
      fetchOne('/api/github', 'github', setGithub),
      fetchOne('/api/news', 'news', setNews),
    ]);

    setLoading(false);
    setLastUpdated(new Date());
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto">
      <Header lastUpdated={lastUpdated} onRefresh={fetchAll} loading={loading} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left column */}
        <div className="space-y-4">
          <WeatherWidget data={weather} loading={!weather && loading} />
          <ApiStatusWidget statuses={statuses} />
        </div>

        {/* Center column */}
        <div className="space-y-4">
          <CryptoWidget data={crypto} loading={!crypto && loading} />
        </div>

        {/* Right column */}
        <div className="space-y-4">
          <NewsWidget data={news} loading={!news && loading} />
        </div>
      </div>

      {/* GitHub full width */}
      <div className="mt-4">
        <GitHubWidget data={github} loading={!github && loading} />
      </div>

      <TechStack />
      <p className="text-center text-xs mt-3 mb-6" style={{ color: 'var(--text-muted)' }}>
        Built by Ibrahim Ayadi — Portfolio Demo Project •{' '}
        <a href="https://github.com/ibrahimayadi" target="_blank" rel="noopener noreferrer"
           style={{ color: 'var(--accent-blue)', textDecoration: 'none' }}>
          View on GitHub →
        </a>
      </p>
    </div>
  );
}

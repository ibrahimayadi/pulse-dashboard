# Pulse Dashboard — Real-Time Multi-API Data Hub

A production-grade real-time dashboard that aggregates live data from **4 different APIs** into a sleek, responsive interface. Built with **React**, **Next.js**, and **Tailwind CSS**.

## Live Demo

🔗 [View Live Dashboard](https://pulse-dashboard.vercel.app)

## Features

- **Real-time Weather** — Current conditions + 5-day forecast via Open-Meteo API, with multi-city switching
- **Crypto Markets** — Live prices, 24h changes, and 7-day sparkline charts via CoinGecko API
- **GitHub Trending** — This week's hottest repositories via GitHub Search API
- **Hacker News Feed** — Top stories with scores and comment counts via HN Firebase API
- **API Status Monitor** — Real-time connection status for all 4 data sources
- **Auto-refresh** — One-click data refresh across all widgets
- **Responsive Design** — Adapts from mobile to ultrawide displays
- **Loading Skeletons** — Polished shimmer animations during data fetches

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Next.js 14 (App Router) |
| Styling | Tailwind CSS + Custom CSS Variables |
| Data | 4 REST APIs (Open-Meteo, CoinGecko, GitHub, Hacker News) |
| Backend | Next.js API Routes (server-side fetching with caching) |
| Charts | Custom SVG sparkline components |
| Deploy | Vercel |

## APIs Used

| API | Purpose | Auth Required |
|-----|---------|---------------|
| [Open-Meteo](https://open-meteo.com/) | Weather data | No |
| [CoinGecko](https://www.coingecko.com/api) | Cryptocurrency prices | No |
| [GitHub API](https://docs.github.com/rest) | Trending repositories | No |
| [Hacker News](https://github.com/HackerNews/API) | Tech news stories | No |

All APIs are free and require no API keys — the dashboard works immediately after deployment.

## Quick Start

```bash
git clone https://github.com/ibrahimayadi/pulse-dashboard.git
cd pulse-dashboard
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Architecture

```
app/
├── api/
│   ├── weather/route.js    # Proxies Open-Meteo (10min cache)
│   ├── crypto/route.js     # Proxies CoinGecko (2min cache)
│   ├── github/route.js     # Proxies GitHub Search (1hr cache)
│   └── news/route.js       # Proxies Hacker News (10min cache)
├── globals.css              # Theme + animations
├── layout.js                # Root layout + metadata
└── page.js                  # Dashboard with all widget components
```

Server-side API routes act as a proxy layer, providing caching, error handling, and CORS resolution. Client components fetch from these internal routes and render with loading states, error boundaries, and staggered animations.

## Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

Push to GitHub → Import on Vercel → Deploy. No environment variables needed.

## License

MIT

/**
 * GivenGain Embeddable Web Components (Widgets)
 *
 * Includes:
 * 1. Mock Data Engine (Fully compliant with the partner-openapi spec)
 * 2. <givengain-event> - Highly responsive Event Widget with Leaderboard and Charity Carousel
 * 3. <givengain-project> - Highly responsive Project/Fundraiser Widget with interactive Donation flow
 *
 * Powered by Shadow DOM & CSS Container Queries.
 */

// --- SHARED DESIGN SYSTEM (CSS TEMPLATE STRING) ---
// Loaded directly into the Shadow Root of each widget to avoid style leakage and external dependencies.
const WIDGETS_COMMON_CSS = `
  /* Shared Font & Base Rules */
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&display=swap');

  :host {
    --font-sans: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    --theme-hue: 220; /* Sapphire Base */
    --theme-accent-hue: 174; /* Teal Accent Base */

    --brand-primary: hsl(var(--theme-hue), 85%, 45%);
    --brand-primary-light: hsl(var(--theme-hue), 85%, 65%);
    --brand-accent: hsl(var(--theme-accent-hue), 90%, 42%);
    --brand-accent-glow: hsla(var(--theme-accent-hue), 90%, 42%, 0.4);

    --radius-sm: 8px;
    --radius-md: 16px;
    --radius-lg: 24px;
    --radius-full: 9999px;

    --transition-fast: 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    --transition-normal: 0.35s cubic-bezier(0.4, 0, 0.2, 1);
    --transition-slow: 0.5s cubic-bezier(0.4, 0, 0.2, 1);

    /* Default Dark Mode */
    --bg-color: hsl(var(--theme-hue), 22%, 10%);
    --bg-gradient: radial-gradient(circle at top left, hsl(var(--theme-hue), 25%, 15%), hsl(var(--theme-hue), 25%, 8%));
    --card-bg: hsla(var(--theme-hue), 22%, 14%, 0.75);
    --card-bg-hover: hsla(var(--theme-hue), 22%, 18%, 0.85);
    --text-primary: hsl(0, 0%, 100%);
    --text-secondary: hsl(var(--theme-hue), 10%, 75%);
    --text-muted: hsl(var(--theme-hue), 8%, 55%);
    --border-color: hsla(var(--theme-hue), 20%, 30%, 0.35);
    --border-color-hover: hsla(var(--theme-hue), 20%, 45%, 0.5);
    --shadow-sm: 0 4px 12px rgba(0, 0, 0, 0.15);
    --shadow-lg: 0 16px 40px rgba(0, 0, 0, 0.4);
    --glass-blur: blur(16px);
    --glass-border: 1px solid hsla(0, 0%, 100%, 0.08);
    --glass-shine: linear-gradient(135deg, hsla(0, 0%, 100%, 0.1) 0%, hsla(0, 0%, 100%, 0) 100%);
    --scrollbar-thumb: hsla(var(--theme-hue), 15%, 35%, 0.6);
    --scrollbar-track: hsla(var(--theme-hue), 15%, 15%, 0.3);
  }

  /* Light Theme Override */
  :host([theme="light"]), :host(.theme-light) {
    --bg-color: hsl(var(--theme-hue), 15%, 97%);
    --bg-gradient: radial-gradient(circle at top left, hsl(var(--theme-hue), 15%, 98%), hsl(var(--theme-hue), 15%, 93%));
    --card-bg: hsla(var(--theme-hue), 15%, 100%, 0.85);
    --card-bg-hover: hsla(var(--theme-hue), 15%, 100%, 1);
    --text-primary: hsl(var(--theme-hue), 30%, 12%);
    --text-secondary: hsl(var(--theme-hue), 15%, 38%);
    --text-muted: hsl(var(--theme-hue), 10%, 55%);
    --border-color: hsla(var(--theme-hue), 15%, 82%, 0.6);
    --border-color-hover: hsla(var(--theme-hue), 15%, 70%, 0.85);
    --shadow-sm: 0 4px 12px rgba(0, 0, 0, 0.04);
    --shadow-lg: 0 16px 40px rgba(var(--theme-hue), 30%, 20%, 0.08);
    --glass-blur: blur(8px);
    --glass-border: 1px solid hsla(var(--theme-hue), 15%, 100%, 0.6);
    --glass-shine: linear-gradient(135deg, hsla(0, 0%, 100%, 0.6) 0%, hsla(0, 0%, 100%, 0) 100%);
    --scrollbar-thumb: hsla(var(--theme-hue), 15%, 75%, 0.6);
    --scrollbar-track: hsla(var(--theme-hue), 15%, 95%, 0.3);
  }

  /* Color Presets */
  :host([color-theme="emerald"]) {
    --theme-hue: 150;
    --theme-accent-hue: 42;
  }
  :host([color-theme="sunset"]) {
    --theme-hue: 15;
    --theme-accent-hue: 195;
  }
  :host([color-theme="lavender"]) {
    --theme-hue: 265;
    --theme-accent-hue: 335;
  }

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  :host {
    display: block;
    font-family: var(--font-sans);
    color: var(--text-primary);
    width: 100%;
    max-width: 100%;
    overflow: hidden;
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    background: var(--bg-gradient);
    border: var(--border-color) 1px solid;
    transition: all var(--transition-normal);
    container-type: inline-size; /* Enable Container Queries */
  }

  /* --- Widget Structural Card --- */
  .widget-card {
    display: flex;
    flex-direction: column;
    height: 100%;
    position: relative;
    background: transparent;
  }

  .widget-banner {
    position: relative;
    width: 100%;
    height: 160px;
    overflow: hidden;
    background-color: hsl(var(--theme-hue), 20%, 15%);
  }

  .widget-banner img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform var(--transition-slow);
  }

  .widget-card:hover .widget-banner img {
    transform: scale(1.05);
  }

  .widget-banner-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(to bottom, rgba(0,0,0,0) 20%, rgba(0,0,0,0.7) 100%);
  }

  .widget-category-badge {
    position: absolute;
    top: 16px;
    left: 16px;
    background: var(--brand-accent);
    color: #fff;
    padding: 4px 12px;
    border-radius: var(--radius-full);
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    box-shadow: 0 4px 12px var(--brand-accent-glow);
  }

  .widget-content {
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    flex-grow: 1;
  }

  .widget-title {
    font-size: 1.35rem;
    font-weight: 800;
    line-height: 1.25;
    color: var(--text-primary);
    letter-spacing: -0.01em;
  }

  .widget-description {
    font-size: 0.88rem;
    line-height: 1.55;
    color: var(--text-secondary);
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .widget-info-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
    border-top: 1px solid var(--border-color);
    border-bottom: 1px solid var(--border-color);
    padding: 14px 0;
  }

  .widget-info-item {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.8rem;
    color: var(--text-secondary);
  }

  .widget-info-item svg {
    width: 16px;
    height: 16px;
    color: var(--brand-accent);
    flex-shrink: 0;
  }

  /* Progress Indicators */
  .widget-progress-container {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .widget-progress-labels {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 0.82rem;
  }

  .widget-progress-raised {
    font-weight: 800;
    font-size: 1.15rem;
    color: var(--text-primary);
  }

  .widget-progress-target {
    color: var(--text-muted);
  }

  .widget-progress-track {
    width: 100%;
    height: 8px;
    background-color: var(--border-color);
    border-radius: var(--radius-full);
    overflow: hidden;
    position: relative;
  }

  .widget-progress-bar {
    height: 100%;
    border-radius: var(--radius-full);
    background: linear-gradient(90deg, var(--brand-primary), var(--brand-accent));
    width: 0%; /* Interactive */
    transition: width var(--transition-slow);
    position: relative;
  }

  .widget-progress-bar::after {
    content: '';
    position: absolute;
    top: 0; left: 0; bottom: 0; right: 0;
    background: linear-gradient(
      90deg,
      rgba(255, 255, 255, 0) 0%,
      rgba(255, 255, 255, 0.2) 50%,
      rgba(255, 255, 255, 0) 100%
    );
    animation: progress-shimmer 2.5s infinite linear;
  }

  @keyframes progress-shimmer {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }

  /* Statistics */
  .widget-stat-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    text-align: center;
  }

  .widget-stat-card {
    background: var(--card-bg);
    border: var(--glass-border);
    border-radius: var(--radius-md);
    padding: 10px 4px;
    box-shadow: var(--shadow-sm);
    transition: transform var(--transition-fast), background-color var(--transition-fast);
  }

  .widget-stat-card:hover {
    transform: translateY(-2px);
    background-color: var(--card-bg-hover);
  }

  .widget-stat-value {
    font-weight: 800;
    font-size: 1.05rem;
    color: var(--text-primary);
  }

  .widget-stat-label {
    font-size: 0.65rem;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-top: 2px;
  }

  /* Carousel */
  .widget-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .widget-section-title {
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-muted);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .widget-charities-list {
    display: flex;
    gap: 10px;
    overflow-x: auto;
    padding-bottom: 6px;
    scrollbar-width: thin;
    scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
  }

  .widget-charities-list::-webkit-scrollbar {
    height: 4px;
  }

  .widget-charities-list::-webkit-scrollbar-track {
    background: var(--scrollbar-track);
    border-radius: var(--radius-full);
  }

  .widget-charities-list::-webkit-scrollbar-thumb {
    background-color: var(--scrollbar-thumb);
    border-radius: var(--radius-full);
  }

  .widget-charity-item {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    background: var(--card-bg);
    border: var(--glass-border);
    border-radius: var(--radius-full);
    padding: 4px 10px 4px 4px;
    font-size: 0.75rem;
    font-weight: 600;
    transition: all var(--transition-fast);
  }

  .widget-charity-item:hover {
    background: var(--card-bg-hover);
    border-color: var(--border-color-hover);
    transform: scale(1.02);
  }

  .widget-charity-logo {
    width: 24px;
    height: 24px;
    border-radius: var(--radius-full);
    object-fit: cover;
    background-color: #fff;
    border: 1px solid var(--border-color);
  }

  /* Leaderboard */
  .widget-leaderboard {
    display: flex;
    flex-direction: column;
    gap: 6px;
    max-height: 180px;
    overflow-y: auto;
    padding-right: 4px;
    scrollbar-width: thin;
    scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
  }

  .widget-leaderboard::-webkit-scrollbar {
    width: 4px;
  }

  .widget-leaderboard::-webkit-scrollbar-track {
    background: var(--scrollbar-track);
    border-radius: var(--radius-full);
  }

  .widget-leaderboard::-webkit-scrollbar-thumb {
    background-color: var(--scrollbar-thumb);
    border-radius: var(--radius-full);
  }

  .widget-leaderboard-item {
    display: flex;
    align-items: center;
    gap: 10px;
    background: var(--card-bg);
    border: var(--glass-border);
    border-radius: var(--radius-md);
    padding: 8px 10px;
    transition: all var(--transition-fast);
  }

  .widget-leaderboard-item:hover {
    background-color: var(--card-bg-hover);
    border-color: var(--border-color-hover);
  }

  .widget-leader-rank {
    font-weight: 800;
    font-size: 0.8rem;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-full);
    background: hsla(var(--theme-hue), 10%, 50%, 0.15);
    color: var(--text-secondary);
  }

  .widget-leaderboard-item:nth-child(1) .widget-leader-rank {
    background: linear-gradient(135deg, #ffd700, #ffa500);
    color: #000;
    font-size: 0.75rem;
  }

  .widget-leaderboard-item:nth-child(2) .widget-leader-rank {
    background: linear-gradient(135deg, #c0c0c0, #808080);
    color: #000;
    font-size: 0.75rem;
  }

  .widget-leaderboard-item:nth-child(3) .widget-leader-rank {
    background: linear-gradient(135deg, #cd7f32, #a0522d);
    color: #fff;
    font-size: 0.75rem;
  }

  .widget-leader-img {
    width: 28px;
    height: 28px;
    border-radius: var(--radius-full);
    object-fit: cover;
    border: 1px solid var(--border-color);
  }

  .widget-leader-info {
    flex-grow: 1;
    min-width: 0;
  }

  .widget-leader-name {
    font-weight: 700;
    font-size: 0.78rem;
    line-height: 1.2;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .widget-leader-title {
    font-size: 0.65rem;
    color: var(--text-muted);
    margin-top: 1px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .widget-leader-raised {
    text-align: right;
    flex-shrink: 0;
  }

  .widget-leader-amount {
    font-weight: 800;
    font-size: 0.78rem;
    color: var(--brand-accent);
  }

  /* --- Project Widget Styles --- */
  .widget-project-cover {
    width: 100%;
    height: 120px;
    object-fit: cover;
    background-color: hsl(var(--theme-hue), 20%, 15%);
  }

  .widget-project-header {
    position: relative;
    width: 100%;
  }

  .widget-project-avatar-wrap {
    position: absolute;
    bottom: -24px;
    left: 20px;
    width: 56px;
    height: 56px;
    border-radius: var(--radius-full);
    padding: 3px;
    background: var(--bg-color);
    border: var(--border-color) 1px solid;
    z-index: 2;
  }

  .widget-project-avatar {
    width: 100%;
    height: 100%;
    border-radius: var(--radius-full);
    object-fit: cover;
    background-color: #eee;
  }

  .widget-project-meta {
    margin-top: 24px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .widget-project-author {
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--brand-accent);
    display: flex;
    align-items: center;
    gap: 4px;
  }

  /* Splits display */
  .widget-split-bar {
    display: flex;
    height: 8px;
    border-radius: var(--radius-full);
    overflow: hidden;
    width: 100%;
    background-color: var(--border-color);
  }

  .widget-split-segment {
    height: 100%;
    transition: width var(--transition-slow);
  }

  .widget-split-segment:nth-child(3n+1) { background-color: var(--brand-primary); }
  .widget-split-segment:nth-child(3n+2) { background-color: var(--brand-accent); }
  .widget-split-segment:nth-child(3n+3) { background-color: hsl(var(--theme-accent-hue), 50%, 65%); }

  .widget-split-labels {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .widget-split-label-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .widget-split-left {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .widget-split-bullet {
    width: 6px;
    height: 8px;
    border-radius: var(--radius-full);
    flex-shrink: 0;
  }

  .widget-split-label-item:nth-child(3n+1) .widget-split-bullet { background-color: var(--brand-primary); }
  .widget-split-label-item:nth-child(3n+2) .widget-split-bullet { background-color: var(--brand-accent); }
  .widget-split-label-item:nth-child(3n+3) .widget-split-bullet { background-color: hsl(var(--theme-accent-hue), 50%, 65%); }

  /* Buttons */
  .widget-actions {
    display: flex;
    gap: 10px;
    margin-top: auto;
  }

  .widget-btn {
    flex-grow: 1;
    font-family: var(--font-sans);
    font-size: 0.8rem;
    font-weight: 700;
    padding: 10px 14px;
    border-radius: var(--radius-md);
    border: none;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    transition: all var(--transition-fast);
    text-decoration: none;
  }

  .widget-btn-primary {
    background: linear-gradient(135deg, var(--brand-primary), var(--brand-accent));
    color: #ffffff;
    box-shadow: 0 4px 12px var(--brand-accent-glow);
  }

  .widget-btn-primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 16px var(--brand-accent-glow);
    filter: brightness(1.1);
  }

  .widget-btn-secondary {
    background-color: var(--card-bg);
    color: var(--text-primary);
    border: var(--border-color) 1px solid;
  }

  .widget-btn-secondary:hover {
    background-color: var(--card-bg-hover);
    border-color: var(--border-color-hover);
    transform: translateY(-2px);
  }

  /* --- CSS Container Queries (Size-Aware Styling) --- */

  /* Narrow Layout (stacked, e.g. < 450px) */
  @container (max-width: 450px) {
    .widget-info-grid {
      grid-template-columns: 1fr;
      gap: 6px;
    }
    .widget-actions {
      flex-direction: column;
      gap: 8px;
    }
    .widget-banner {
      height: 120px;
    }
  }

  /* Wide Layout (horizontal, e.g. >= 451px) */
  @container (min-width: 451px) {
    /* Event Widget Layout */
    .widget-event-inner {
      display: grid;
      grid-template-columns: 200px 1fr;
      align-items: stretch;
    }
    .widget-banner-left {
      height: auto;
      min-height: 100%;
    }

    /* Project Widget Layout */
    .widget-project-cover {
      height: 140px;
    }
    .widget-project-avatar-wrap {
      width: 68px;
      height: 68px;
      bottom: -28px;
      left: 24px;
    }
    .widget-project-meta {
      margin-top: 28px;
    }

    /* Split grids */
    .widget-grid-two-col {
      display: grid;
      grid-template-columns: 1.1fr 1fr;
      gap: 16px;
      align-items: start;
    }
    .widget-grid-two-col.single-col {
      grid-template-columns: 1fr;
    }

    /* Standalone Charities Grid Styles */
    .widget-charities-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 16px;
      max-height: 400px;
      overflow-y: auto;
      padding-right: 4px;
      scrollbar-width: thin;
      scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
    }
    .widget-charities-grid::-webkit-scrollbar {
      width: 4px;
    }
    .widget-charities-grid::-webkit-scrollbar-track {
      background: var(--scrollbar-track);
      border-radius: var(--radius-full);
    }
    .widget-charities-grid::-webkit-scrollbar-thumb {
      background-color: var(--scrollbar-thumb);
      border-radius: var(--radius-full);
    }

    .widget-charity-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 10px;
      background: var(--card-bg);
      border: var(--glass-border);
      border-radius: var(--radius-md);
      padding: 16px;
      transition: all var(--transition-fast);
    }

    .widget-charity-card:hover {
      background: var(--card-bg-hover);
      border-color: var(--border-color-hover);
      transform: translateY(-2px);
    }

    .widget-charity-card-logo {
      width: 48px;
      height: 48px;
      border-radius: var(--radius-full);
      object-fit: cover;
      background-color: #fff;
      border: 1px solid var(--border-color);
    }

    .widget-charity-card-name {
      font-weight: 700;
      font-size: 0.85rem;
      color: var(--text-primary);
    }

    .widget-charity-card-desc {
      font-size: 0.72rem;
      color: var(--text-muted);
      line-height: 1.4;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .widget-leaderboard.standalone-leaderboard {
      max-height: 400px;
    }
  }
`;

// --- MOCK DATABASE AND API CLIENT ENGINE ---
// Built in strict accordance with the Schema definitions in partner-openapi-0.1.2.json
const MOCK_EVENTS_DB = {
  1001: {
    id: 1001,
    name: "Cambridge Half Marathon 2026",
    description: "The iconic Cambridge Half Marathon returns on Sunday 8th March 2026. The flat course takes runners past historical colleges, beautiful countryside, and iconic landmarks.",
    currency: "GBP",
    image: "https://media.givengain.com/event/profile/REUWJKOBFL.jpg",
    cover: "https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=1200&q=80",
    closed: false,
    total: 25000.0,
    raised: 18500.0,
    offplatform: 6500.0,
    location: "Cambridge, UK",
    category: "running",
    target: 50000.0,
    stats: {
      charities: 12,
      countries: 8,
      users: 140,
      projects: 110,
      teams: 8
    },
    startDate: "2026-03-08T09:00:00",
    endDate: "2026-03-08T13:00:00",
    deadlineDate: "2026-03-08T23:59:59",
    status: "A"
  },
  1002: {
    id: 1002,
    name: "London Cycle Challenge 2026",
    description: "Ride the legendary Olympic route through the Surrey hills and finish in the heart of London. Support vital causes in our biggest environmental cycle drive ever.",
    currency: "GBP",
    image: "https://media.givengain.com/event/profile/default.jpg",
    cover: "https://images.unsplash.com/photo-1541614101331-1a5a3a194e92?auto=format&fit=crop&w=1200&q=80",
    closed: true,
    total: 89000.0,
    raised: 75400.0,
    offplatform: 13600.0,
    location: "London, UK",
    category: "cycling",
    target: 100000.0,
    stats: {
      charities: 5,
      countries: 15,
      users: 450,
      projects: 380,
      teams: 24
    },
    startDate: "2026-05-17T07:30:00",
    endDate: "2026-05-17T17:00:00",
    deadlineDate: "2026-05-17T23:59:59",
    status: "A"
  }
};

const MOCK_CHARITIES_DB = {
  1001: [
    {
      id: 161839,
      name: "Tom's Trust",
      logo: "https://media.givengain.com/cause/profile/WZJZYKIJTR.jpg",
      registrationNumber: "1183559",
      location: "Po Box 276, Saffron Walden, United Kingdom",
      amountRaised: 14500.0,
      description: "Providing mental health support for children with brain tumors."
    },
    {
      id: 161840,
      name: "British Heart Foundation",
      logo: "https://images.unsplash.com/photo-1516627145497-ae6968895b74?auto=format&fit=crop&w=100&q=80",
      registrationNumber: "225971",
      location: "London, UK",
      amountRaised: 8900.0,
      description: "Funding life-saving research into heart and circulatory diseases."
    },
    {
      id: 161841,
      name: "Cancer Research UK",
      logo: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=100&q=80",
      registrationNumber: "1089464",
      location: "Oxford, UK",
      amountRaised: 12200.0,
      description: "Pioneering research to bring forward the day when all cancers are cured."
    }
  ],
  1002: [
    {
      id: 161842,
      name: "Greenpeace UK",
      logo: "https://images.unsplash.com/photo-1500485035595-cbe6f645feb1?auto=format&fit=crop&w=100&q=80",
      registrationNumber: "269866",
      location: "London, UK",
      amountRaised: 34000.0,
      description: "Fighting for a green and peaceful world."
    },
    {
      id: 161843,
      name: "World Land Trust",
      logo: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=100&q=80",
      registrationNumber: "1001291",
      location: "Halesworth, UK",
      amountRaised: 41400.0,
      description: "Protecting the world's most biologically important and threatened habitats."
    }
  ]
};

const MOCK_LEADERBOARDS_DB = {
  1001: [
    {
      rank: 1,
      project: { id: 123467, title: "Cycling for Better Hearts!", raised: 4500.0, currency: "GBP", total: 4500.0 },
      user: { id: 12, name: "Darcy Cheesewright", image: "https://media.givengain.com/user/profile/default3.jpg" }
    },
    {
      rank: 2,
      project: { id: 123469, title: "Tom's Big Run for Kids!", raised: 3200.0, currency: "GBP", total: 3200.0 },
      user: { id: 15, name: "Tom Brinkley", image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80" }
    },
    {
      rank: 3,
      project: { id: 123470, title: "Cambridge 13M Walk", raised: 2100.0, currency: "GBP", total: 2100.0 },
      user: { id: 18, name: "Stilton Cheesewright", image: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=100&q=80" }
    },
    {
      rank: 4,
      project: { id: 123471, title: "Running My Heart Out", raised: 1850.0, currency: "GBP", total: 1850.0 },
      user: { id: 22, name: "Lady Florence", image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=100&q=80" }
    }
  ],
  1002: [
    {
      rank: 1,
      project: { id: 123468, title: "Running for Green Future", raised: 12500.0, currency: "GBP", total: 12500.0 },
      user: { id: 14, name: "Penny Smith", image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80" }
    },
    {
      rank: 2,
      project: { id: 123472, title: "Forest Protection Drive", raised: 9800.0, currency: "GBP", total: 9800.0 },
      user: { id: 19, name: "Sir Roderick", image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=100&q=80" }
    }
  ]
};

const MOCK_PROJECTS_DB = {
  123467: {
    id: 123467,
    title: "Cycling for Better Hearts!",
    description: "I'm cycling the half marathon route twice in one day to raise money to increase awareness of healthy hearts and cardiac research! Every donation helps.",
    currency: "GBP",
    target: 5000.0,
    amountRaised: 4500.0,
    createDate: "2026-04-01T10:00:00",
    lastModified: "2026-04-01T12:00:00",
    deadline: "2026-06-30T12:00:00",
    image: "https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=600&q=80",
    cover: "https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=800&q=80",
    canDonate: true,
    status: "A",
    user: {
      id: 12345,
      name: "Darcy Cheesewright",
      firstName: "Darcy",
      lastName: "Cheesewright",
      image: "https://media.givengain.com/user/profile/default3.jpg"
    },
    charities: [
      {
        id: 161840,
        name: "British Heart Foundation",
        logo: "https://images.unsplash.com/photo-1516627145497-ae6968895b74?auto=format&fit=crop&w=100&q=80",
        location: "London, UK",
        split: 100
      }
    ],
    event: {
      id: 1001,
      name: "Cambridge Half Marathon 2026"
    }
  },
  123468: {
    id: 123468,
    title: "Running for Green Future",
    description: "Climate change is the biggest threat our planet faces. I'm tackling the London Cycle Challenge on foot (marathon length!) to raise money for Greenpeace and World Land Trust.",
    currency: "GBP",
    target: 15000.0,
    amountRaised: 12500.0,
    createDate: "2026-04-10T10:00:00",
    lastModified: "2026-04-15T12:00:00",
    deadline: "2026-07-15T12:00:00",
    image: "https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=600&q=80",
    cover: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=80",
    canDonate: true,
    status: "A",
    user: {
      id: 12346,
      name: "Penny Smith",
      firstName: "Penny",
      lastName: "Smith",
      image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"
    },
    charities: [
      {
        id: 161842,
        name: "Greenpeace UK",
        logo: "https://images.unsplash.com/photo-1500485035595-cbe6f645feb1?auto=format&fit=crop&w=100&q=80",
        location: "London, UK",
        split: 60
      },
      {
        id: 161843,
        name: "World Land Trust",
        logo: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=100&q=80",
        location: "Halesworth, UK",
        split: 40
      }
    ],
    event: {
      id: 1002,
      name: "London Cycle Challenge 2026"
    }
  }
};

// --- DATA ACCESS LAYER ENGINE ---
// Utility to normalize image and cover URLs from the API
function normalizeImageUrl(url, defaultFallback = "https://media.givengain.com/event/profile/default.jpg") {
  if (!url || typeof url !== 'string') return defaultFallback;
  const trimmed = url.trim();
  if (trimmed === "" || trimmed === "/event/profile/default.jpg" || trimmed === "/event/cover/default.jpg" || trimmed === "/cause/profile/default.jpg" || trimmed === "/user/profile/default.jpg") {
    return defaultFallback;
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  // Prefix relative paths with the GivenGain media CDN
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `https://media.givengain.com${cleanPath}`;
}

// Robust unescaped quote cleaner for GivenGain's custom API JSON output
function cleanMalformedJson(rawText) {
  let state = "OUT_STRING";
  let result = "";

  for (let i = 0; i < rawText.length; i++) {
    const char = rawText[i];

    if (state === "OUT_STRING") {
      if (char === '"') {
        state = "IN_STRING";
        result += '"';
      } else {
        result += char;
      }
    } else if (state === "IN_STRING") {
      if (char === '"') {
        // Look ahead to check if this is the closing quote of the string value.
        // It must be followed by a separator: comma, closing brace, closing bracket, or colon.
        let isClosing = false;
        let nextIdx = i + 1;
        while (nextIdx < rawText.length) {
          const nextChar = rawText[nextIdx];
          if (nextChar === ' ' || nextChar === '\t' || nextChar === '\n' || nextChar === '\r') {
            nextIdx++;
            continue;
          }
          if (nextChar === ',' || nextChar === '}' || nextChar === ']' || nextChar === ':') {
            isClosing = true;
          }
          break;
        }

        if (isClosing) {
          state = "OUT_STRING";
          result += '"';
        } else {
          // Unescaped quote! Escape it.
          result += '\\"';
        }
      } else if (char === '\\') {
        // Pass escape sequence through literally
        result += '\\';
        if (i + 1 < rawText.length) {
          result += rawText[i + 1];
          i++;
        }
      } else {
        result += char;
      }
    }
  }
  return result;
}

// Directly fetches endpoints with CORS now enabled on the dev API
async function safeFetch(url, timeoutMs = 12000) {
  // Normalize double slashes in URL path (preserving protocol) to prevent AWS API Gateway 403 route mismatch
  const cleanUrl = url.startsWith('http')
    ? url.substring(0, 8) + url.substring(8).replace(/\/+/g, '/')
    : url.replace(/\/+/g, '/');

  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(cleanUrl, { signal: controller.signal });
    clearTimeout(timerId);

    if (!res.ok) {
      console.error(`Fetch failed for URL: ${cleanUrl} with status: ${res.status}`);
      return null;
    }

    const rawText = await res.text();

    // Attempt standard native JSON parsing first (highly optimized)
    try {
      return JSON.parse(rawText);
    } catch (parseErr) {
      console.warn(`Direct JSON parsing failed for ${cleanUrl} (possibly due to unescaped quotes). Attempting malformed JSON cleaning fallback...`, parseErr);
      try {
        const cleanedText = cleanMalformedJson(rawText);
        return JSON.parse(cleanedText);
      } catch (cleanErr) {
        console.error(`Cleaned JSON parsing also failed for URL: ${cleanUrl}`, cleanErr);
        return null;
      }
    }
  } catch (err) {
    clearTimeout(timerId);
    console.error(`Fetch error for URL: ${cleanUrl}:`, err);
    return null;
  }
}

async function getEventData(id, apiUrl) {
  if (!apiUrl || apiUrl === "mock") {
    return MOCK_EVENTS_DB[id] || MOCK_EVENTS_DB[1001];
  }
  const data = await safeFetch(`${apiUrl}/event/${id}`);
  return data || MOCK_EVENTS_DB[id];
}

async function getEventCharities(id, apiUrl) {
  if (!apiUrl || apiUrl === "mock") {
    return { charities: MOCK_CHARITIES_DB[id] || MOCK_CHARITIES_DB[1001] };
  }
  const data = await safeFetch(`${apiUrl}/event/${id}/charities`);
  return data || { charities: MOCK_CHARITIES_DB[id] || [] };
}

async function getEventLeaderboard(id, apiUrl) {
  if (!apiUrl || apiUrl === "mock") {
    return { leaderboard: MOCK_LEADERBOARDS_DB[id] || MOCK_LEADERBOARDS_DB[1001] };
  }
  const data = await safeFetch(`${apiUrl}/event/${id}/leaderboard`);
  return data || { leaderboard: MOCK_LEADERBOARDS_DB[id] || [] };
}

async function getProjectData(id, apiUrl) {
  if (!apiUrl || apiUrl === "mock") {
    return MOCK_PROJECTS_DB[id] || MOCK_PROJECTS_DB[123467];
  }
  const data = await safeFetch(`${apiUrl}/project/${id}`);
  return data || MOCK_PROJECTS_DB[id];
}

// Utility to format currencies
function formatCurrency(amount, currencyCode = "GBP") {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: currencyCode,
    maximumFractionDigits: 0
  }).format(amount || 0);
}



// --- 1. <givengain-event> CUSTOM WEB COMPONENT ---
class GivenGainEventWidget extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.state = {
      event: null,
      loading: true,
      error: null
    };
  }

  static get observedAttributes() {
    return ['event-id', 'api-url', 'theme', 'color-theme'];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue !== newValue && this.state.event) {
      this.loadData();
    }
  }

  connectedCallback() {
    this.loadData();
  }

  async loadData() {
    this.state.loading = true;
    this.state.error = null;
    this.renderLoading();

    const eventId = parseInt(this.getAttribute('event-id')) || 1001;
    const apiUrl = this.getAttribute('api-url') || 'mock';

    try {
      const event = await getEventData(eventId, apiUrl);

      if (!event) throw new Error("Event not found");

      this.state.event = event;
      this.state.loading = false;
      this.render();

    } catch (err) {
      this.state.loading = false;
      this.state.error = err.message;
      this.renderError();
    }
  }

  renderLoading() {
    this.shadowRoot.innerHTML = `
      <style>
        ${WIDGETS_COMMON_CSS}
        .loading-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 300px;
          gap: 16px;
          color: var(--text-secondary);
        }
        .spinner {
          width: 40px;
          height: 40px;
          border: 4px solid var(--border-color);
          border-top: 4px solid var(--brand-accent);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      </style>
      <div class="loading-container">
        <div class="spinner"></div>
        <p>Fetching Event details...</p>
      </div>
    `;
  }

  renderError() {
    this.shadowRoot.innerHTML = `
      <style>
        ${WIDGETS_COMMON_CSS}
        .error-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px 24px;
          text-align: center;
          gap: 12px;
        }
        .error-icon {
          font-size: 2.5rem;
          color: hsl(0, 80%, 50%);
        }
      </style>
      <div class="error-container">
        <div class="error-icon">⚠️</div>
        <h3 class="widget-title">Failed to load Widget</h3>
        <p class="widget-description">${this.state.error}</p>
        <button class="widget-btn widget-btn-primary" id="retry-btn">Try Again</button>
      </div>
    `;
    this.shadowRoot.getElementById('retry-btn').addEventListener('click', () => this.loadData());
  }

  render() {
    const ev = this.state.event;

    const targetVal = ev.target || 0;
    const raisedVal = ev.raised || 0;
    const progressPercent = targetVal > 0 ? Math.min(100, Math.round((raisedVal / targetVal) * 100)) : 0;

    // Formatting nice dates
    const options = { day: 'numeric', month: 'short', year: 'numeric' };
    const dateStr = ev.startDate
      ? new Date(ev.startDate).toLocaleDateString('en-GB', options)
      : (ev.deadlineDate ? `Until ${new Date(ev.deadlineDate).toLocaleDateString('en-GB', options)}` : 'TBC');

    const coverUrl = normalizeImageUrl(ev.cover, 'https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=1200&q=80');

    this.shadowRoot.innerHTML = `
      <style>
        ${WIDGETS_COMMON_CSS}
      </style>
      <div class="widget-card">
        <!-- Event Header Inner (horizontal grid where possible via container query) -->
        <div class="widget-event-inner">
          <div class="widget-banner widget-banner-left">
            <img src="${coverUrl}" alt="${ev.name}" onerror="this.src='https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=1200&q=80'">
            <div class="widget-banner-overlay"></div>
            <span class="widget-category-badge">${ev.category || 'running'}</span>
          </div>

          <div class="widget-content">
            <h2 class="widget-title">${ev.name}</h2>
            <p class="widget-description">${ev.description}</p>

            <div class="widget-info-grid">
              <div class="widget-info-item">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                <span>${ev.location || 'GivenGain'}</span>
              </div>
              <div class="widget-info-item">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                <span>${dateStr}</span>
              </div>
            </div>

            <!-- Financial Goal Progress -->
            ${targetVal > 0 ? `
            <div class="widget-progress-container">
              <div class="widget-progress-labels">
                <span class="widget-progress-raised">${formatCurrency(ev.raised, ev.currency)} <small class="widget-progress-target">raised</small></span>
                <span class="widget-progress-target">of ${formatCurrency(ev.target, ev.currency)} goal</span>
              </div>
              <div class="widget-progress-track">
                <div class="widget-progress-bar" id="ev-progress-bar"></div>
              </div>
            </div>
            ` : `
            <div class="widget-progress-container">
              <div class="widget-progress-labels">
                <span class="widget-progress-raised">${formatCurrency(ev.raised, ev.currency)} <small class="widget-progress-target">raised</small></span>
              </div>
            </div>
            `}

            <!-- Stat counters -->
            <div class="widget-stat-grid">
              <div class="widget-stat-card">
                <div class="widget-stat-value">${ev.stats?.projects || 0}</div>
                <div class="widget-stat-label">Projects</div>
              </div>
              <div class="widget-stat-card">
                <div class="widget-stat-value">${ev.stats?.charities || 0}</div>
                <div class="widget-stat-label">Charities</div>
              </div>
              <div class="widget-stat-card">
                <div class="widget-stat-value">${ev.stats?.countries || 0}</div>
                <div class="widget-stat-label">Countries</div>
              </div>
            </div>

            <!-- Action buttons -->
            <div class="widget-actions">
              <a href="https://www.givengain.com/url/e/${ev.id}" target="_blank" class="widget-btn widget-btn-primary" id="ev-donate-btn">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>
                View event on GivenGain
              </a>
              <a href="https://www.givengain.com/project/create?event=${ev.id}" target="_blank" class="widget-btn widget-btn-secondary" id="ev-fundraise-btn">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                Start Fundraising
              </a>
            </div>
          </div>
        </div>
      </div>
    `;

    // Trigger smooth loader transition for progress bar
    if (targetVal > 0) {
      setTimeout(() => {
        const progressBar = this.shadowRoot.getElementById('ev-progress-bar');
        if (progressBar) progressBar.style.width = `${progressPercent}%`;
      }, 100);
    }
  }
}


// --- 2. <givengain-project> CUSTOM WEB COMPONENT ---
class GivenGainProjectWidget extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.state = {
      project: null,
      loading: true,
      error: null
    };
  }

  static get observedAttributes() {
    return ['project-id', 'api-url', 'theme', 'color-theme', 'summary-only'];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue !== newValue && this.state.project) {
      if (name === 'summary-only') this.render();
      else this.loadData();
    }
  }

  connectedCallback() {
    this.loadData();
  }

  async loadData() {
    this.state.loading = true;
    this.state.error = null;
    this.renderLoading();

    const projectId = parseInt(this.getAttribute('project-id')) || 123467;
    const apiUrl = this.getAttribute('api-url') || 'mock';

    try {
      const project = await getProjectData(projectId, apiUrl);
      if (!project) throw new Error("Project not found");

      this.state.project = JSON.parse(JSON.stringify(project)); // deep clone to support local updates (e.g. donations)
      this.state.loading = false;
      this.render();
    } catch (err) {
      this.state.loading = false;
      this.state.error = err.message;
      this.renderError();
    }
  }

  renderLoading() {
    const summaryOnly = this.hasAttribute('summary-only');
    this.shadowRoot.innerHTML = `
      <style>
        ${WIDGETS_COMMON_CSS}
        .loading-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 250px;
          gap: 16px;
          color: var(--text-secondary);
        }
        .spinner {
          width: 40px;
          height: 40px;
          border: 4px solid var(--border-color);
          border-top: 4px solid var(--brand-accent);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        ${summaryOnly ? `
          :host { overflow: visible; border: 0; border-radius: 0; box-shadow: none; background: transparent; }
          .loading-container { min-height: 72px; }
          .visually-hidden { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
        ` : ''}
      </style>
      <div class="loading-container" role="status">
        <div class="spinner"></div>
        ${summaryOnly ? '<span class="visually-hidden">Loading fundraising summary</span>' : '<p>Fetching Project details...</p>'}
      </div>
    `;
  }

  renderError() {
    if (this.hasAttribute('summary-only')) {
      this.shadowRoot.innerHTML = `
        <style>
          ${WIDGETS_COMMON_CSS}
          :host { overflow: visible; border: 0; border-radius: 0; box-shadow: none; background: transparent; }
          .error-container { display: flex; align-items: center; justify-content: center; gap: 12px; padding: 14px; color: var(--text-secondary); }
          .widget-btn { cursor: pointer; }
        </style>
        <div class="error-container" role="alert">
          <p>Fundraising summary unavailable: ${this.state.error}</p>
          <button class="widget-btn widget-btn-primary" id="retry-btn">Try Again</button>
        </div>
      `;
      this.shadowRoot.getElementById('retry-btn').addEventListener('click', () => this.loadData());
      return;
    }

    this.shadowRoot.innerHTML = `
      <style>
        ${WIDGETS_COMMON_CSS}
        .error-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px 24px;
          text-align: center;
          gap: 12px;
        }
        .error-icon {
          font-size: 2.5rem;
          color: hsl(0, 80%, 50%);
        }
      </style>
      <div class="error-container">
        <div class="error-icon">⚠️</div>
        <h3 class="widget-title">Failed to load Widget</h3>
        <p class="widget-description">${this.state.error}</p>
        <button class="widget-btn widget-btn-primary" id="retry-btn">Try Again</button>
      </div>
    `;
    this.shadowRoot.getElementById('retry-btn').addEventListener('click', () => this.loadData());
  }

  render() {
    const proj = this.state.project;

    const targetVal = proj.target || 0;
    const raisedVal = proj.amountRaised || 0;
    const progressPercent = targetVal > 0 ? Math.min(100, Math.round((raisedVal / targetVal) * 100)) : 0;
    const progressMarkup = targetVal > 0 ? `
      <div class="widget-progress-container">
        <div class="widget-progress-labels">
          <span class="widget-progress-raised">${formatCurrency(proj.amountRaised, proj.currency)} <small class="widget-progress-target">raised</small></span>
          <span class="widget-progress-target">of ${formatCurrency(proj.target, proj.currency)} goal</span>
        </div>
        <div class="widget-progress-track">
          <div class="widget-progress-bar" id="proj-progress-bar"></div>
        </div>
      </div>
    ` : `
      <div class="widget-progress-container">
        <div class="widget-progress-labels">
          <span class="widget-progress-raised">${formatCurrency(proj.amountRaised, proj.currency)} <small class="widget-progress-target">raised</small></span>
        </div>
      </div>
    `;

    const coverUrl = normalizeImageUrl(proj.cover, 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=80');
    const avatarUrl = normalizeImageUrl(proj.user?.image, 'https://media.givengain.com/user/profile/default.jpg');

    if (this.hasAttribute('summary-only')) {
      this.shadowRoot.innerHTML = `
        <style>
          ${WIDGETS_COMMON_CSS}
          :host { overflow: visible; border: 0; border-radius: 0; box-shadow: none; background: transparent; }
          .widget-progress-container { max-width: 760px; margin: 0 auto; }
        </style>
        <div role="group" aria-label="GivenGain fundraising summary">${progressMarkup}</div>
      `;
      if (targetVal > 0) {
        setTimeout(() => {
          const progressBar = this.shadowRoot.getElementById('proj-progress-bar');
          if (progressBar) progressBar.style.width = `${progressPercent}%`;
        }, 100);
      }
      return;
    }

    this.shadowRoot.innerHTML = `
      <style>
        ${WIDGETS_COMMON_CSS}
      </style>
      <div class="widget-card">

        <!-- Project Banner Column/Header (uses cover profile details) -->
        <div class="widget-project-header">
          <img src="${coverUrl}" alt="cover" class="widget-project-cover" onerror="this.src='https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=80'">
          <div class="widget-banner-overlay"></div>

          <div class="widget-project-avatar-wrap">
            <img src="${avatarUrl}" alt="${proj.user?.name || 'Fundraiser'}" class="widget-project-avatar" onerror="this.src='https://media.givengain.com/user/profile/default.jpg'">
          </div>
        </div>

        <div class="widget-content">
          <div class="widget-project-meta">
            <span class="widget-project-author">
              <svg fill="currentColor" viewBox="0 0 20 20" width="14" height="14"><path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd"></path></svg>
              ${proj.user?.name || 'Anonymous'}
            </span>
            <h2 class="widget-title">${proj.title}</h2>
          </div>

          <p class="widget-description">${proj.description}</p>

          ${progressMarkup}

          <div class="widget-grid-two-col">
            <!-- Split Charity Allocation bar -->
            ${proj.charities && proj.charities.length > 0 ? `
            <div class="widget-section">
              <div class="widget-section-title">Supporting</div>
              <div class="widget-split-container">
                <div class="widget-split-bar">
                  ${proj.charities.map(c => `
                    <div class="widget-split-segment" style="width: ${c.split || (100 / proj.charities.length)}%" title="${c.name}: ${c.split || (100 / proj.charities.length)}%"></div>
                  `).join('')}
                </div>
                <div class="widget-split-labels">
                  ${proj.charities.map(c => {
                    const charityLogoUrl = normalizeImageUrl(c.logo, 'https://media.givengain.com/cause/profile/default.jpg');
                    return `
                      <div class="widget-split-label-item">
                        <div class="widget-split-left">
                          <span class="widget-split-bullet"></span>
                          <img src="${charityLogoUrl}" alt="logo" class="widget-charity-logo" style="width:16px; height:16px; margin: 0 4px;" onerror="this.src='https://media.givengain.com/cause/profile/default.jpg'">
                          <span>${c.name}</span>
                        </div>
                        <span style="font-weight: 700; color: var(--text-primary);">${c.split || (100 / proj.charities.length)}%</span>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>
            ` : ''}

            <!-- Associated Event details if present -->
            ${proj.event ? `
              <div class="widget-section">
                <div class="widget-section-title">Official Event</div>
                <div class="widget-charity-item" style="border-radius: var(--radius-md); padding: 8px 12px; cursor: default;">
                  <div style="font-weight: 700;">${proj.event.name}</div>
                </div>
              </div>
            ` : ''}
          </div>

          <!-- Buttons -->
          <div class="widget-actions">
            <a href="https://www.givengain.com/donate/ap/${proj.id}" target="_blank" class="widget-btn widget-btn-primary" id="donate-btn">
              <svg fill="currentColor" viewBox="0 0 20 20" width="16" height="16"><path fill-rule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clip-rule="evenodd"></path></svg>
              Donate Now
            </a>
          </div>
        </div>

      </div>
    `;

    // Trigger smooth loader transition for progress bar
    if (targetVal > 0) {
      setTimeout(() => {
        const progressBar = this.shadowRoot.getElementById('proj-progress-bar');
        if (progressBar) progressBar.style.width = `${progressPercent}%`;
      }, 100);
    }
  }
}

// --- 3. <givengain-leaderboard> STANDALONE CUSTOM WEB COMPONENT ---
class GivenGainLeaderboardWidget extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.state = {
      event: null,
      leaderboard: [],
      loading: true,
      error: null
    };
  }

  static get observedAttributes() {
    return ['event-id', 'api-url', 'theme', 'color-theme'];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue !== newValue && (this.state.event || this.state.leaderboard.length > 0)) {
      this.loadData();
    }
  }

  connectedCallback() {
    this.loadData();
  }

  async loadData() {
    this.state.loading = true;
    this.state.error = null;
    this.renderLoading();

    const eventId = parseInt(this.getAttribute('event-id')) || 1001;
    const apiUrl = this.getAttribute('api-url') || 'mock';

    try {
      const [event, leaderboardRes] = await Promise.all([
        getEventData(eventId, apiUrl).catch(err => {
          console.warn(`[Leaderboard ${eventId}] Failed to fetch event meta:`, err);
          return null;
        }),
        getEventLeaderboard(eventId, apiUrl).catch(err => {
          console.warn(`[Leaderboard ${eventId}] Failed to fetch leaderboard:`, err);
          return { leaderboard: [] };
        })
      ]);

      this.state.event = event;
      this.state.leaderboard = leaderboardRes?.leaderboard || [];
      this.state.loading = false;
      this.render();
    } catch (err) {
      this.state.loading = false;
      this.state.error = err.message;
      this.renderError();
    }
  }

  renderLoading() {
    this.shadowRoot.innerHTML = `
      <style>
        ${WIDGETS_COMMON_CSS}
        .loading-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 250px;
          gap: 16px;
          color: var(--text-secondary);
        }
        .spinner {
          width: 40px;
          height: 40px;
          border: 4px solid var(--border-color);
          border-top: 4px solid var(--brand-accent);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      </style>
      <div class="loading-container">
        <div class="spinner"></div>
        <p>Fetching Leaderboard details...</p>
      </div>
    `;
  }

  renderError() {
    this.shadowRoot.innerHTML = `
      <style>
        ${WIDGETS_COMMON_CSS}
        .error-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px 24px;
          text-align: center;
          gap: 12px;
        }
        .error-icon {
          font-size: 2.5rem;
          color: hsl(0, 80%, 50%);
        }
      </style>
      <div class="error-container">
        <div class="error-icon">⚠️</div>
        <h3 class="widget-title">Failed to load Leaderboard</h3>
        <p class="widget-description">${this.state.error}</p>
        <button class="widget-btn widget-btn-primary" id="retry-btn">Try Again</button>
      </div>
    `;
    this.shadowRoot.getElementById('retry-btn').addEventListener('click', () => this.loadData());
  }

  render() {
    const evName = this.state.event ? this.state.event.name : `Event Campaign`;
    const leaderboard = this.state.leaderboard;

    this.shadowRoot.innerHTML = `
      <style>
        ${WIDGETS_COMMON_CSS}
      </style>
      <div class="widget-card">
        <div class="widget-content">
          <div style="display: flex; flex-direction: column; gap: 4px;">
            <h3 class="widget-title">Fundraising Leaderboard</h3>
            <p class="widget-description" style="font-size: 0.82rem; color: var(--text-muted); -webkit-line-clamp: 1;">${evName}</p>
          </div>

          ${leaderboard.length > 0 ? `
            <div class="widget-leaderboard standalone-leaderboard">
              ${leaderboard.map((lead, idx) => {
                const userImgUrl = normalizeImageUrl(lead.user?.image, 'https://media.givengain.com/user/profile/default.jpg');
                return `
                  <div class="widget-leaderboard-item">
                    <div class="widget-leader-rank">${idx + 1}</div>
                    <img src="${userImgUrl}" alt="${lead.user?.name || 'Fundraiser'}" class="widget-leader-img" onerror="this.src='https://media.givengain.com/user/profile/default.jpg'">
                    <div class="widget-leader-info">
                      <div class="widget-leader-name">${lead.user?.name || 'Anonymous'}</div>
                      <div class="widget-leader-title">${lead.project?.title || 'Fundraising Campaign'}</div>
                    </div>
                    <div class="widget-leader-raised">
                      <div class="widget-leader-amount">${formatCurrency(lead.project?.raised, lead.project?.currency)}</div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 0; color: var(--text-secondary); font-size: 0.88rem; gap: 8px;">
              <span>No fundraising campaigns started yet.</span>
            </div>
          `}

          ${this.state.event ? `
            <div class="widget-actions" style="margin-top: 12px;">
              <a href="https://www.givengain.com/project/create?event=${this.state.event.id}" target="_blank" class="widget-btn widget-btn-primary" style="font-size: 0.8rem; padding: 10px 14px;">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                Start Fundraising
              </a>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }
}

// --- 4. <givengain-charities> STANDALONE CUSTOM WEB COMPONENT ---
class GivenGainCharitiesWidget extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.state = {
      event: null,
      charities: [],
      loading: true,
      error: null
    };
  }

  static get observedAttributes() {
    return ['event-id', 'api-url', 'theme', 'color-theme'];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue !== newValue && (this.state.event || this.state.charities.length > 0)) {
      this.loadData();
    }
  }

  connectedCallback() {
    this.loadData();
  }

  async loadData() {
    this.state.loading = true;
    this.state.error = null;
    this.renderLoading();

    const eventId = parseInt(this.getAttribute('event-id')) || 1001;
    const apiUrl = this.getAttribute('api-url') || 'mock';

    try {
      const [event, charitiesRes] = await Promise.all([
        getEventData(eventId, apiUrl).catch(err => {
          console.warn(`[Charities ${eventId}] Failed to fetch event meta:`, err);
          return null;
        }),
        getEventCharities(eventId, apiUrl).catch(err => {
          console.warn(`[Charities ${eventId}] Failed to fetch charities:`, err);
          return { charities: [] };
        })
      ]);

      this.state.event = event;

      // Deduplicate charities by ID to handle backend API duplication anomalies
      const uniqueCharities = [];
      const seenIds = new Set();
      for (const charity of (charitiesRes?.charities || [])) {
        if (charity && charity.id) {
          if (!seenIds.has(charity.id)) {
            seenIds.add(charity.id);
            uniqueCharities.push(charity);
          }
        } else {
          uniqueCharities.push(charity);
        }
      }
      this.state.charities = uniqueCharities;
      this.state.loading = false;
      this.render();
    } catch (err) {
      this.state.loading = false;
      this.state.error = err.message;
      this.renderError();
    }
  }

  renderLoading() {
    this.shadowRoot.innerHTML = `
      <style>
        ${WIDGETS_COMMON_CSS}
        .loading-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 250px;
          gap: 16px;
          color: var(--text-secondary);
        }
        .spinner {
          width: 40px;
          height: 40px;
          border: 4px solid var(--border-color);
          border-top: 4px solid var(--brand-accent);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      </style>
      <div class="loading-container">
        <div class="spinner"></div>
        <p>Fetching Charities...</p>
      </div>
    `;
  }

  renderError() {
    this.shadowRoot.innerHTML = `
      <style>
        ${WIDGETS_COMMON_CSS}
        .error-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px 24px;
          text-align: center;
          gap: 12px;
        }
        .error-icon {
          font-size: 2.5rem;
          color: hsl(0, 80%, 50%);
        }
      </style>
      <div class="error-container">
        <div class="error-icon">⚠️</div>
        <h3 class="widget-title">Failed to load Charities</h3>
        <p class="widget-description">${this.state.error}</p>
        <button class="widget-btn widget-btn-primary" id="retry-btn">Try Again</button>
      </div>
    `;
    this.shadowRoot.getElementById('retry-btn').addEventListener('click', () => this.loadData());
  }

  render() {
    const evName = this.state.event ? this.state.event.name : `Event Campaign`;
    const charities = this.state.charities;

    this.shadowRoot.innerHTML = `
      <style>
        ${WIDGETS_COMMON_CSS}
      </style>
      <div class="widget-card">
        <div class="widget-content">
          <div style="display: flex; flex-direction: column; gap: 4px;">
            <h3 class="widget-title">Supporting Charities</h3>
            <p class="widget-description" style="font-size: 0.82rem; color: var(--text-muted); -webkit-line-clamp: 1;">${evName}</p>
          </div>

          ${charities.length > 0 ? `
            <div class="widget-charities-grid">
              ${charities.map(charity => {
                const charityLogoUrl = normalizeImageUrl(charity.logo, 'https://media.givengain.com/cause/profile/default.jpg');
                return `
                  <div class="widget-charity-card" title="${charity.description || ''}">
                    <img src="${charityLogoUrl}" alt="${charity.name}" class="widget-charity-card-logo" onerror="this.src='https://media.givengain.com/cause/profile/default.jpg'">
                    <div class="widget-charity-card-name">${charity.name}</div>
                    ${charity.description ? `
                      <p class="widget-charity-card-desc">${charity.description}</p>
                    ` : ''}
                    ${charity.registrationNumber ? `
                      <span style="font-size: 0.65rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.02em;">Reg: ${charity.registrationNumber}</span>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          ` : `
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 0; color: var(--text-secondary); font-size: 0.88rem; gap: 8px;">
              <span>No linked charities supporting this event yet.</span>
            </div>
          `}
        </div>
      </div>
    `;
  }
}

// --- 5. <givengain-donate> EMBEDDABLE DONATION STANDALONE WIDGET ---
class GivenGainDonateWidget extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._onResize = this._onResize.bind(this);
  }

  static get observedAttributes() {
    return ['project-id', 'event-id', 'api-url', 'theme'];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue !== newValue) {
      this.render();
    }
  }

  connectedCallback() {
    window.addEventListener('message', this._onResize);
    this.render();
  }

  disconnectedCallback() {
    window.removeEventListener('message', this._onResize);
  }

  _onResize(event) {
    const iframe = this.shadowRoot.querySelector('iframe');
    if (!iframe) return;

    // Check message type
    if (event.data && event.data.type === 'gg-resize') {
      const height = event.data.height;
      console.log(`[GivenGain Donate Widget] Received gg-resize height: ${height}px. Current iframe height: ${iframe.offsetHeight}px.`);
      if (height && !isNaN(height)) {
        const currentHeight = iframe.offsetHeight || 0;
        // Only update if the height difference is significant to prevent resize loops
        if (Math.abs(currentHeight - height) > 10) {
          console.log(`[GivenGain Donate Widget] Updating iframe height to ${height}px.`);
          iframe.style.height = `${height}px`;
        }
      }
    }
  }

  render() {
    const projectId = this.getAttribute('project-id');
    const eventId = this.getAttribute('event-id');
    const apiUrl = this.getAttribute('api-url') || 'https://www.givengain.com';
    const theme = this.getAttribute('theme') || 'dark';

    let entityType = '';
    let entityId = '';

    if (projectId) {
      entityType = 'ap';
      entityId = projectId;
    } else if (eventId) {
      entityType = 'cc';
      entityId = eventId;
    }

    if (!entityId) {
      this.shadowRoot.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 24px; text-align: center; gap: 12px; font-family: system-ui, sans-serif; color: #ff4a4a; background: rgba(255, 0, 0, 0.1); border: 1px solid rgba(255, 0, 0, 0.2); border-radius: 8px;">
          <div style="font-size: 2.5rem;">⚠️</div>
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: bold;">Configuration Error</h3>
          <p style="margin: 0; font-size: 0.9rem; opacity: 0.8;">Please provide either a 'project-id' or 'event-id' attribute for &lt;givengain-donate&gt;.</p>
        </div>
      `;
      return;
    }

    const embedUrl = `${apiUrl}/donate/${entityType}/${entityId}?embed=true${theme === 'light' ? '&theme=light' : ''}`;

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block !important;
          width: 100% !important;
          max-width: 100% !important;
          overflow: hidden !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          background: transparent !important;
          border: none !important;
        }
        iframe {
          width: 100%;
          border: none;
          overflow: hidden;
          min-height: 450px;
          /* Removed transition to prevent height-resize feedback loops */
          background: transparent;
        }
      </style>
      <iframe src="${embedUrl}" allowtransparency="true" scrolling="no"></iframe>
    `;
  }
}

// Register components on custom element registry
customElements.define('givengain-event', GivenGainEventWidget);
customElements.define('givengain-project', GivenGainProjectWidget);
customElements.define('givengain-leaderboard', GivenGainLeaderboardWidget);
customElements.define('givengain-charities', GivenGainCharitiesWidget);
customElements.define('givengain-donate', GivenGainDonateWidget);

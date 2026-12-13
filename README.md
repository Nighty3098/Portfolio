# Nighty3098 Portfolio

Personal portfolio website for S.Artyom (Nighty3098) — software engineer, freelancer, OSINT / pentesting enthusiast.

## About the project

Pixel editorial brutalism: oversized typography, a 1-bit pixel language and an interactive voxel mascot, all in the Tokyo Night palette.

- **Home page** — hero with the voxel character, about, projects (pinned horizontal slider on desktop), contacts, footer.
- **Voxel hero** — the character is built procedurally from voxels: it follows the pointer, blinks, waves, tilts into a dizzy spin with orbiting stars on rapid clicks, and flies away while scrolling. The scene reacts to the dark/light theme.
- **Projects** — every project opens a detail modal with an image carousel, GitHub stars and source / demo links. `/all-projects` adds category filters and a dense grid with wide feature cards.
- **Dynamic island header** — a pill that expands into the full menu (sections, resume, socials, language, theme).
- **Bilingual** — English / Russian with automatic locale detection.
- **Motion with care** — Lenis smooth scroll, GSAP ScrollTrigger reveals, split-text masks, parallax, a column wipe between routes and small hover interactions. Everything respects `prefers-reduced-motion`.

## Design

- **Fonts**: Handjet (display), IBM Plex Mono (UI / labels), IBM Plex Sans (long-form prose)
- **Colors**: Tokyo Night — background `#121525`, text `#c0caf5`, accent `#7aa2f7`, red `#f7768e`; the light theme inverts the palette
- **Icons**: Font Awesome (the pixel star is custom)
- **Layout tokens**: fluid spacing scale, radii and z-index layers defined as CSS custom properties in `src/App.css`

## WebGL

The hero needs WebGL. If it is unavailable (disabled browser, no hardware acceleration) the page still works: the hero simply stays empty. To preview that state add `?no3d` to the URL, e.g. `http://localhost:3000/?no3d`.

## Technologies

- **React 19** + **TypeScript**
- **Create React App** (`react-scripts`)
- **GSAP** + ScrollTrigger, **Lenis**, **SplitType**
- **Three.js** for the voxel hero
- **React Router 7** (HashRouter), **react-helmet-async**
- **Font Awesome**

## Project structure

```
src/
├── api/
│   ├── github.ts              # GitHub API client with caching
│   └── location.ts            # locale detection
├── components/
│   ├── hero.tsx               # hero section
│   ├── voxelHero.tsx          # three.js scene, interactions and loop
│   ├── voxelModel.ts          # procedural voxel character
│   ├── exportVoxelGLB.ts      # GLB export helper
│   ├── header.tsx             # dynamic island navigation
│   ├── about.tsx              # about sections
│   ├── projects.tsx           # project data and pinned slider
│   ├── projectCard.tsx        # project card (row / grid variants)
│   ├── modal.tsx              # project modal with carousel
│   ├── contacts.tsx           # contact links
│   ├── footer.tsx             # copyright footer
│   ├── pageTransition.tsx     # route wipe
│   ├── scrollProgress.tsx     # scroll progress bar
│   └── noiseOverlay.tsx       # grain texture
├── context/
│   ├── I18nContext.tsx        # EN / RU provider
│   └── ThemeContext.tsx       # dark / light theme
├── hooks/
│   ├── useSectionReveal.ts    # scroll reveal animations
│   ├── useParallax.ts
│   └── useReducedMotion.ts
├── locales/
│   ├── en.json
│   └── ru.json
├── pages/
│   └── AllProjects.tsx        # /all-projects page
├── App.tsx
├── App.css                    # design system and styles
└── index.tsx
```

## Running the project

### Prerequisites

- Node.js 18+
- npm or yarn

### Install and start

```bash
git clone https://github.com/Nighty3098/Portfolio.git
cd Portfolio
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

### Build for production

```bash
npm run build
```

Deploy is configured for Vercel (`vercel.json`); `npm run deploy` publishes the build to GitHub Pages.

## Contacts

- **GitHub**: [Nighty3098](https://github.com/Nighty3098)
- **Telegram**: [@Nighty3098](https://t.me/Nighty3098)
- **DevTo**: [nighty3098](https://dev.to/nighty3098)
- **Email**: night3098games@gmail.com

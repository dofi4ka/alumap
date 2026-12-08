<h1 align="center">Alumap</h1>

<p align="center">
  <b>The map of the Innopolis University alumni community.</b><br />
  Pin your city, find classmates wherever they are, and stay part of the community after graduation.
</p>

<p align="center">
  <a href="https://iu.alumap.ru"><b>Open Alumap →</b></a>
</p>

<p align="center">
  <img src="docs/screenshots/map.png" alt="Alumap: a 3D globe with clusters of alumni around the world" width="100%" />
</p>

<p align="center"><i>Screenshots use demo data.</i></p>

## What is Alumap?

Alumap is a web app and a Telegram Mini App that puts the Innopolis University community on a world map. Every alumnus pins the city they live in, so the map answers the question *"who is around?"* — for a coffee in Kazan, a meetup in Berlin, or a referral at a company you want to join.

It is made for three kinds of people:

- **IU alumni** — find out who lives nearby, reconnect with classmates, share what you are working on, and help others with referrals.
- **Students and recent graduates** — see where alumni work, ask for career advice, and join events in your city.
- **Friends of the community** — not an Innopolis graduate? Join as an **IU Friend**: you get the same map, events and projects, just without the IU status on your profile.

## Who it is for, and how to join

### If you are an IU alumnus

1. **Create an account** with a personal email (Gmail, Yandex, anything) and confirm the 6-digit code.
2. **Verify your Innopolis email** and enter your graduation year. Until 1 August of that year you are shown as an IU Student, afterwards as IU Alumni. You can also skip this step and verify later from your profile.
3. **Fill in your profile**: city, headline, bio, work experience, skills, social links, and companies you can refer people to.
4. **Wait for a quick review** — an admin approves new accounts so the map stays real. You can set up your profile in the meantime.

### If you are not an IU alumnus

Register with any email and choose **"Skip for now — I am an IU Friend"** at the verification step. You get the same map, events, projects, badges and notifications; your profile is simply marked as **IU Friend**. If you later get an Innopolis email, verify it from your profile and your IU status appears.

> **Privacy first:** Alumap only ever shows the city you choose — never your exact address or live location. Referral links stay hidden until someone actually copies them, and only the owner sees how many people did.

## What you can do

### 🗺️ Explore the alumni map

The home screen is an interactive 3D globe. Alumni are grouped into clusters by city — zoom in to see individual people, click a pin to open their profile, and spot upcoming events as star-shaped markers. The same map is available inside Telegram as a Mini App.

### 👤 Build a profile that does the networking

Your profile is your business card in the community: photo, headline, bio, city, graduation year, experience, skills, social links and Telegram. Add **company referrals** you can offer — others can copy the link in one tap, or message you directly on Telegram for a manual referral.

### ✈️ Say where you are, temporarily

Travelling or staying in another city for a while? Set a **temporary location** and the map shows you there until it expires, then your home city comes back automatically. You can do the same from the Telegram bot with `/away` and a shared location.

### 📅 Meet up at events

Alumni create their own events: date, place, price, description and cover image. Events appear on the map and in the Events list, with co-organizers and a list of attendees. Join with one tap, browse past events, and get notified when something new is published. Submissions are reviewed before they go live.

### 💡 Support alumni projects

Projects are where the community builds things together — mentorship programs, scholarships, open-source tools. Each project has a description, a cover, and optionally a donation link and a fundraising goal.

### 🏅 Collect badges

Alumap quietly celebrates participation with bronze, silver and gold badges: *Innopolis OG*, *Profile Pro*, *Pioneer*, *Networker*, *Rainmaker* and more. Locked badges show your progress, so there is always a next step.

### 🔔 Never miss a neighbor

Follow the cities you care about and get a notification when an alumnus appears or moves there — or within 150 km of it. Notifications arrive in the app, by email, and through the Telegram bot.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/profile.png" alt="An alumni profile with bio, referrals, badges, experience and skills" /></td>
    <td width="50%"><img src="docs/screenshots/events.png" alt="The list of upcoming alumni events" /></td>
  </tr>
  <tr>
    <td align="center"><sub>A profile with referrals and badges</sub></td>
    <td align="center"><sub>Upcoming alumni events</sub></td>
  </tr>
</table>

## Telegram Mini App

Alumap lives inside Telegram too. Connect your Telegram account once from your profile, and from then on the Mini App logs you in automatically, notifications come to the bot, and `/away` sets a temporary city in a couple of taps.

<p align="center">
  <img src="docs/screenshots/map-mobile.png" alt="Alumap as a Telegram Mini App on a phone" width="320" />
</p>

## Under the hood

- **App:** SvelteKit (Svelte 5) + TypeScript, Tailwind CSS 4
- **Map:** MapLibre GL with a globe projection, clustered markers and city-based scatter
- **Data:** PostgreSQL with Drizzle ORM and automatic migrations
- **Telegram:** grammY bot and Mini App, sharing the same account and sessions
- **Deploy:** a single Docker Compose stack — Node server + PostgreSQL

### Run it locally

Requirements: Node.js 24, pnpm and Docker.

```sh
pnpm install
cp .env.example .env
docker compose up -d db
pnpm dev
```

The app starts on <http://localhost:5173>. Without an SMTP host configured, email verification codes are printed to the console. Uploaded images are stored in `DATA_DIR`, and database migrations run automatically on start.

### Production

```sh
docker compose up -d --build
```

Set a real `POSTGRES_PASSWORD` in `.env` first, and put the app behind an HTTPS reverse proxy — Telegram Mini Apps only open `https://` URLs. The live instance is at **[iu.alumap.ru](https://iu.alumap.ru)**.

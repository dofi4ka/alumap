<h1 align="center">Alumap</h1>

<p align="center">
  <b>The map of the Innopolis University alumni community.</b><br />
  Pin your city, find classmates wherever they are, and stay part of the community after graduation.
</p>

<p align="center">
  <a href="https://iu.alumap.ru"><b>Open Alumap →</b></a>
</p>

<p align="center">
  <img src="docs/screenshots/map.webp" alt="Alumap: a 3D globe with clusters of alumni around the world" width="100%" />
</p>

<p align="center"><i>Screenshots use demo data.</i></p>

## What is Alumap?

Alumap is a web app and a Telegram Mini App that puts the Innopolis University community on a world map. Every alumnus pins the city they live in, so the map answers the question *"who is around?"* — for a coffee in Kazan, a meetup in Berlin, or a referral at a company you want to join.

It is made for three kinds of people:

- **IU alumni** — find out who lives nearby, reconnect with classmates, share what you are working on, and help others with referrals.
- **Students and recent graduates** — see where alumni work, ask for career advice, and join events in your city.
- **Friends of the community** — not an Innopolis graduate? Join as an **IU Friend** and get into the same party after manual verification.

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

## Telegram Mini App

Alumap lives inside Telegram too. Connect your Telegram account once from your profile, and from then on the Mini App logs you in automatically, notifications come to the bot, and `/away` sets a temporary city in a couple of taps.

## Under the hood

- **App:** SvelteKit (Svelte 5) + TypeScript, Tailwind CSS 4
- **Map:** MapLibre GL with a globe projection, clustered markers and city-based scatter
- **Data:** PostgreSQL with Drizzle ORM and automatic migrations
- **Telegram:** grammY bot and Mini App, sharing the same account and sessions
- **Deploy:** a single Docker Compose stack — Node server + PostgreSQL

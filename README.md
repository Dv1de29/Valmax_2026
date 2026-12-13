<p align="center">
  <img src="Valmax/src/modules/valmax-map/assets/nibiru_map_night.webp" width="100%" alt="The NIBIRU 2026 festival grounds: the custom 3D map the app is built on (night variant)">
</p>

<h1 align="center">NIBIRU 2026 · Valmax</h1>

<p align="center">
  <b>The festival companion app that turns exploring into foot traffic, rewards into on-site spending, and attendees into ambassadors.</b>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white" alt="Expo SDK 58">
  <img src="https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black" alt="React Native 0.88">
  <img src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Spring_Boot-4-6DB33F?logo=springboot&logoColor=white" alt="Spring Boot 4">
  <img src="https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white" alt="Java 17">
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/Google_Gemini-AI-8E75B2?logo=googlegemini&logoColor=white" alt="Google Gemini">
  <img src="https://img.shields.io/badge/ElevenLabs-voice-111111?logo=elevenlabs&logoColor=white" alt="ElevenLabs">
</p>

<p align="center">
  <a href="#why">Why It Matters</a> &nbsp;·&nbsp;
  <a href="#ready">Ready for 2026</a> &nbsp;·&nbsp;
  <a href="#business">Business Model</a> &nbsp;·&nbsp;
  <a href="#tour">Product Tour</a> &nbsp;·&nbsp;
  <a href="#tech">Under the Hood</a> &nbsp;·&nbsp;
  <a href="#quick-start">Quick Start</a>
</p>

<table width="100%">
  <tr>
    <td width="33%" valign="top">
      <b>📱 Attendee App</b><br>
      Explore a fog-of-war map of the festival, complete quests and earn vouchers for real food, drinks and merch.
    </td>
    <td width="33%" valign="top">
      <b>🎙️ Selly Live</b><br>
      A voice AI concierge powered by Gemini and ElevenLabs. She recommends food and stages, then draws your route.
    </td>
    <td width="33%" valign="top">
      <b>🖥️ Organizer Admin Panel</b><br>
      Launch and sponsor quests and set up staff accounts during the festival. Gemini drafts each quest from one sentence.
    </td>
  </tr>
</table>

---

<a name="why"></a>
## 💡 Why It Matters: A Win-Win Flywheel

<table width="100%">
  <tr>
    <td width="50%" valign="top">
      <b>🎧 For Attendees</b><br>
      There is always something fun to do between sets, and playing earns real food, drinks and merch. Selly guides them around the grounds by voice.
    </td>
    <td width="50%" valign="top">
      <b>💼 For Organizers and Brands</b><br>
      Attendees spend more, brands pay for quests, and every shared photo is free reach. Live tools steer crowds while the festival runs.
    </td>
  </tr>
</table>

Every attendee action creates value for a vendor or sponsor, and that value pays for more reasons to play.

```mermaid
flowchart LR
    A["Attendees play quests<br/>and post BeNibiru photos"] --> B["They earn<br/>XP and coins"]
    B --> C["Coins unlock<br/>vouchers and prizes"]
    C --> D["Vouchers are spent at<br/>food and merch stands"]
    D --> E["Vendors and sponsors<br/>see measurable traffic"]
    E --> F["Sponsors pay for<br/>new quests"]
    F --> A
    A --> G["Shared photos<br/>reach new audiences"]
    G --> H["More attendees<br/>and ticket demand"]
    H --> A

    classDef fan fill:#2a1b4d,stroke:#c86bff,color:#ffffff
    classDef biz fill:#0d3b46,stroke:#3fe0ff,color:#ffffff
    class A,B,C,G fan
    class D,E,F,H biz
```

---

<a name="ready"></a>
## 🚀 Ready for NIBIRU 2026 — Deployable in Days, Not Months

> [!IMPORTANT]
> **No new venue hardware. No POS or turnstile integration.** Valmax runs on attendees' own phones and printed QR codes.
> Its map is already calibrated to the real festival grounds in Costinești.

### Go Live in Four Steps

<table width="100%">
  <tr>
    <td width="25%" valign="top">
      <sub><b>STEP 1</b></sub><br>
      <b>🏷️ Print QR Stickers</b><br>
      Each QR quest has its own code to stick at stages, food stalls and sponsor booths. The map needs no codes, because GPS unlocks every zone.
    </td>
    <td width="25%" valign="top">
      <sub><b>STEP 2</b></sub><br>
      <b>🗂️ Load Quests and Sponsors</b><br>
      Organizers add scheduled and sponsored quests in the Admin Panel. Gemini drafts each one from a single sentence, so no developer is needed.
    </td>
    <td width="25%" valign="top">
      <sub><b>STEP 3</b></sub><br>
      <b>🧑‍🍳 Onboard Booth Staff</b><br>
      Organizers create a staff account for each vendor and sponsor in the Admin Panel. Staff confirm booth visits on their own phones with the in-app scanner.
    </td>
    <td width="25%" valign="top">
      <sub><b>STEP 4</b></sub><br>
      <b>📲 Launch Everywhere</b><br>
      One Expo codebase runs on iOS, Android and the web. Its AI features keep working when the festival network is weak.
    </td>
  </tr>
</table>

### Why It Works at a Real Festival

<table width="100%">
  <tr>
    <td width="50%" valign="top">
      <b>📍 Already Mapped to Costinești</b><br>
      The map is a custom 3D render of the real grounds, tied to GPS through five surveyed points. The exact perimeter fence decides what counts as on site.
    </td>
    <td width="50%" valign="top">
      <b>🧾 Zero Hardware Spend</b><br>
      Everything runs on GPS and printed QR codes. Nothing connects to wristbands, gates or POS terminals, so Valmax works alongside the systems already in place.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>📶 Festival-Grade Signal Resilience</b><br>
      When 4G or 5G drops, Selly's voice, her route planning and the review summaries switch to on-device versions. A <b>30-second circuit breaker</b> stops the app from waiting on a dead network.
    </td>
    <td width="50%" valign="top">
      <b>🛡️ Server-Side Anti-Cheat</b><br>
      Each QR quest pays an attendee only once, and activity codes expire after 15 minutes unless staff confirm them. Vouchers are single-use and carry an expiry date.
    </td>
  </tr>
</table>

---

<a name="business"></a>
## 💰 Business Model: How Festivals Make Money

<table width="100%">
  <tr>
    <td width="50%" valign="top">
      <b>💸 Paid Sponsored Quests</b><br>
      Brands and food stalls pay for quests that send <b>verified visitors</b> to their booth. Their staff confirm each visit with a one-time QR code.
    </td>
    <td width="50%" valign="top">
      <b>🎟️ Voucher-Driven Spending</b><br>
      Coins earned in the app become vouchers for food, drinks and merch. Easy rewards lower the barrier to buying, so attendees spend more often.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>🚀 Free Social Media Reach</b><br>
      BeNibiru rewards attendees for sharing festival photos, but only after a confirmed share. Every post is free advertising for the festival.
    </td>
    <td width="50%" valign="top">
      <b>⏱️ Longer Dwell Time</b><br>
      Timed quests, hidden prizes and map exploration give people reasons to arrive early and stay late. More time on site means more spending.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>🧭 Live Crowd Steering</b><br>
      When an area gets crowded, organizers drop a <b>double-XP prize</b> at the free spot furthest away. It appears on every phone instantly.
    </td>
    <td width="50%" valign="top">
      <b>📊 Instant Vendor Feedback</b><br>
      Gemini summarizes what attendees say about each vendor's food, prices, queues and service. Organizers can fix problems mid-festival.
    </td>
  </tr>
</table>

Brands can also buy the featured offer in the Shop and featured slots at the top of the quest board.

---

<a name="tour"></a>
## 🧭 Product Tour

<div align="center">
<table>
  <tr>
    <td align="center"><img src="Valmax/src/modules/valmax-map/assets/nibiru_map_fog.webp" width="250" alt="Fogged festival map"><br><sub>Under Fog</sub></td>
    <td align="center"><img src="Valmax/src/modules/valmax-map/assets/nibiru_map_day.webp" width="250" alt="Festival map, day"><br><sub>Day Mode</sub></td>
    <td align="center"><img src="Valmax/src/modules/valmax-map/assets/nibiru_map_night.webp" width="250" alt="Festival map, night"><br><sub>Night Mode</sub></td>
  </tr>
</table>
<sub>A custom 3D render of the real festival grounds in Costinești, aligned with live GPS.<br>It switches between day and night with the clock.</sub>
</div>

| | Feature | What It Does |
|:---:|---|---|
| 🗺️ | **Festival Map** | The fog clears as you walk, and every landmark you reach earns XP. Tap any venue to see its quests. |
| <img src="Valmax/src/modules/valmax-map/assets/selly/selly-avatar.png" width="36" alt="Selly"> | **Selly Live** | Ask Selly anything and she answers aloud in Romanian. Then she draws your walking route on the map. |
| 🎯 | **Quests** | Featured, time-limited and secret quests keep the board fresh. Scan a QR code, or let booth staff confirm an activity. |
| 🍔 | **Food** | Restaurant Mode shows eight vendors with live ratings. A Gemini summary tells you what attendees love and what to watch out for. |
| 📸 | **BeNibiru** | A surprise two-minute prompt to snap a front-and-back photo for friends. Sharing it on social media earns bonus coins and XP. |
| 🎟️ | **Shop and Rewards** | Spend coins on food, drink and merch vouchers, each a single-use QR code with an expiry. A daily prize wheel adds more chances to win. |
| 👥 | **Squads and Battles** | Team up in squads of up to six for bonus XP. Challenge a friend to a 1v1 pop battle and climb the daily leaderboard. |
| 👂 | **Hearing Check** | A one-minute listening test before and after a loud night shows how your hearing held up. |
| 🖥️ | **Admin Panel** | Organizers create, schedule, pause and sponsor quests, and set up staff accounts. Gemini drafts each quest for their review. |

> [!TIP]
> **Demo it anywhere.** Tap **WALK** in the map's top bar to move by tapping, or use **Anchor GPS here** in the DEMO drawer.
> Each real metre then counts as 10, 25 or 50 metres on the map, so you can walk the whole festival inside a hackathon room.

---

<a name="tech"></a>
## 🛠️ Under the Hood

<div align="center">
<table>
  <tr>
    <td align="center" width="25%"><h3>0 m</h3><sub>GPS error at every<br>surveyed map point</sub></td>
    <td align="center" width="25%"><h3>0</h3><sub>Pieces of venue<br>hardware required</sub></td>
    <td align="center" width="25%"><h3>2-Layer</h3><sub>Cloud AI and voice with<br>on-device backup</sub></td>
    <td align="center" width="25%"><h3>Real-Time</h3><sub>WebSocket sync and<br>AI ops through MCP</sub></td>
  </tr>
</table>
</div>

<table width="100%">
  <tr>
    <td width="50%" valign="top">
      <b>🧠 Grounded AI Concierge</b><br>
      Selly only suggests real places from the festival data, with their real coordinates. She cannot invent a stop.
    </td>
    <td width="50%" valign="top">
      <b>🔄 Real-Time Sync</b><br>
      Completed quests, new hidden prizes and battle scores reach every phone the moment they happen.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>🤖 AI Ops With a Human in the Loop</b><br>
      Gemini drafts quests in the Admin Panel, but only an organizer can publish them. AI agents get the same tools through MCP.
    </td>
    <td width="50%" valign="top">
      <b>⚡ Smooth at Any Zoom</b><br>
      Pinch and pan run on the phone's UI thread, and pins are drawn at screen resolution. The map stays fluid and sharp.
    </td>
  </tr>
</table>

```mermaid
flowchart LR
    subgraph APP["Valmax App (Expo SDK 58)"]
        MAP["Fog-of-war map<br/>with GPS calibration"]
        SELLY["Selly Live<br/>voice concierge"]
        PLAY["Quests, Shop, BeNibiru,<br/>Squads and Battles"]
    end
    subgraph ADMIN["Admin Panel (Next.js 16)"]
        CONSOLE["Organizer console<br/>and Gemini assistant"]
        PROXY["AI proxy for chat,<br/>summaries and voice"]
        MCP["MCP server<br/>for AI agents"]
    end
    API["Spring Boot 4 API<br/>with JWT and WebSocket"]
    DB[("H2 database<br/>in PostgreSQL mode")]
    GEM{{"Google Gemini"}}
    EL{{"ElevenLabs"}}

    MAP -- "REST /api" --> API
    PLAY -- "REST /api" --> API
    API -. "Live events (WebSocket)" .-> APP
    SELLY --> PROXY
    PROXY --> GEM
    PROXY --> EL
    CONSOLE --> GEM
    CONSOLE -- "Admin login" --> API
    MCP --> API
    API --> DB
```

<details>
<summary><strong>🗺️ Map and Location Engineering</strong></summary>

| Area | How It Works |
|---|---|
| **GPS calibration** | A thin-plate spline through 5 surveyed ground-control points maps GPS onto the 2400×1500 render. It is exact at all five points, where an affine fit was off by up to 28.8 m. |
| **Festival fence** | The exact fence polygon comes from the Blender build. A ray-casting test keeps the sea and the streets off the playable area. |
| **% Discovered** | The map is sampled on a 120×75 grid, and only cells inside the fence count. A new player starts at 3.1 %, and the score snaps to 100 % from 96 %. |
| **Unlock rules** | Landmarks unlock within 30 m and pay 250 XP. Smaller spots unlock within 6 to 12 m and pay 75 XP. |
| **GPS filtering** | Readings worse than 35 m are dropped, and the rest are smoothed. Indoor anchor mode samples every 0.5 s and accepts readings up to 150 m. |
| **Rendering** | Pinch and pan are UI-thread worklets that never re-render React. Pins sit in a screen-space overlay, and Android caches the map as a GPU texture during gestures. |
| **Demo controls** | Walk Mode moves the player by tap, hold or WASD. Anchor mode turns your real position into the North Entrance and scales each metre by 10, 25 or 50. |

</details>

<details>
<summary><strong>🤖 AI, Real-Time and Anti-Cheat Internals</strong></summary>

| Area | How It Works |
|---|---|
| **Selly grounding** | The app sends only real festival data. Any recommendation whose id is not in that data is dropped, and coordinates always come from the app. |
| **Voice pipeline** | ElevenLabs (`eleven_multilingual_v2`) speaks each reply after Romanian text clean-up. Up to 30 clips are cached in memory under a 16-character hash. Without it, the app falls back to `expo-speech`. |
| **Review summaries** | Gemini results are cached by `restaurantId:reviewCount:latestReviewHash`, so a new review triggers a fresh summary. On failure, an on-device analyzer covers 7 aspects in Romanian and English. |
| **Circuit breaker** | After an AI failure, the app skips the network for 30 seconds. The public AI proxy allows 40 requests per minute per IP. |
| **WebSocket** | Each device keeps one socket at `/ws`. It sends `{"type":"auth","token":"…"}`, receives `{"type":"ready"}` or a 1008 close, and reconnects with backoff from 1 s to 30 s. |
| **Live events** | The server pushes quest, prize, battle, friend and squad events, such as `TASK_COMPLETED`, `DROP_SPAWNED` and `BATTLE_PROGRESS`. Screens re-check the server after every reconnect. |
| **Admin assistant** | Gemini function calling with read-only `list_tasks` and `get_task`, and `populate_task_form` to fill the form. It never saves, and it stops after 5 tool rounds. |
| **MCP server** | `/api/mcp` speaks JSON-RPC (protocol `2025-03-26`). It can list, read, create, update and delete quests, and list, create and delete user profiles. |
| **Anti-cheat** | Each QR quest completes once per attendee. Activity codes are single-use, expire after 15 minutes and need staff to confirm them. BeNibiru rewards pay once per cycle. |
| **Vouchers** | `POST /api/vouchers/redeem` is limited to stand accounts. It rejects used or expired codes with `voucher_used` or `voucher_expired`. |
| **Battles** | Taps are counted on the phone and reported once a second, never once per tap. Phases follow the server clock, with 3 battles per player per day. |

</details>

---

<a name="quick-start"></a>
## 💻 Quick Start (Run Locally)

| Folder | What It Is | Port |
|---|---|---|
| `backend/` | Spring Boot API with WebSocket. It seeds demo data on first run. | `8080` |
| `adminpanel/` | Next.js Admin Panel, which also hosts the app's AI proxy and MCP server. | `3000` |
| `Valmax/` | Expo mobile app. | `8081` (Metro) |

**Prerequisites:** Node 20 or later, Java 17, and Expo Go on a phone on the same Wi-Fi network (or an emulator).
Maven is bundled through the wrapper, so there is nothing else to install.

```bash
# 1 · Backend API
cd backend
./mvnw spring-boot:run          # Windows: .\mvnw.cmd spring-boot:run

# 2 · Admin Panel + AI proxy
cd adminpanel
npm install
npm run dev                     # http://localhost:3000

# 3 · Mobile app
cd Valmax
npm install
npx expo start                  # scan the QR code with Expo Go
```

On the same network, the app finds the backend and the AI proxy on the computer running Metro automatically.

> [!NOTE]
> **AI keys are optional.** Without them, Selly and the review summaries use their on-device fallbacks.
>
> **No backend?** In a dev build, open the *Developer menu* from the login screen and choose *Open main app (demo tabs)*.

<details>
<summary><strong>⚙️ Environment Variables and Demo Accounts</strong></summary>

| File | Variable | Purpose |
|---|---|---|
| `adminpanel/.env.local` | `GEMINI_API_KEY` | Powers Selly, review summaries and the admin assistant. It can also go in `backend/.env` as `app.gemini.api-key`. |
| | `GEMINI_MODEL` | Overrides the default Gemini model. |
| | `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` | Give Selly her ElevenLabs voice. Without them, she uses device speech. |
| | `ELEVENLABS_MODEL_ID` | Overrides the voice model (default `eleven_multilingual_v2`). |
| | `BACKEND_URL` | Backend address (default `http://localhost:8080`). |
| | `ADMIN_MCP_EMAIL`, `ADMIN_MCP_PASSWORD` | Admin account the MCP server signs in with. |
| `Valmax/.env.local` | `EXPO_PUBLIC_API_URL` | Backend address, for example `http://10.0.2.2:8080` on the Android emulator. |
| | `EXPO_PUBLIC_AI_API_URL` | AI proxy address, for example `http://192.168.1.20:3000`. |
| `backend/.env` | Spring properties | Overrides for the database, the JWT secret and more (see `backend/.env.example`). |

These accounts exist only in the local dev seed, and they all use the password `password123`.

| Account | Use It For |
|---|---|
| `admin@example.com` | Signing in to the Admin Panel |
| `alex.rivera@example.com` | Playing as an attendee who leads a squad |
| `staff@example.com` | A stand account allowed to redeem vouchers |
| `andrei.ionescu@valmaxfestival.com` | Confirming activities as festival staff |

</details>

---

<p align="center"><sub>Built at <b>HackStage 2026</b> for the NIBIRU Festival in Costinești.</sub></p>

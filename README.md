<p align="center">
  <img src="Valmax/src/modules/valmax-map/assets/nibiru_map_night.webp" width="100%" alt="The NIBIRU 2026 festival grounds: the custom 3D map the app is built on (night variant)">
</p>

<h1 align="center">NIBIRU 2026 · Valmax</h1>

<p align="center">
  <b>A festival companion that turns exploring into foot traffic, rewards into on-site spending, and attendees into the festival's ambassadors.</b>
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

- 📱 **Mobile app (iOS · Android · web):** attendees uncover a fog-of-war map of the festival, complete quests, and earn XP and coins that turn into **real vouchers** at the stands.
- 🎙️ **Selly Live:** a voice-and-chat AI concierge (Gemini + ElevenLabs) that answers questions, recommends food and stages, and draws a **walking route** on the calibrated map.
- 🖥️ **Organizer Admin Panel:** organizers create, pause and sponsor quests live, with a **Gemini ops assistant** that drafts them. Hidden Packages spawn in real time to steer crowds.

---

## 💡 Why it matters: the win-win festival flywheel

| 🎧 For attendees | 💼 For organizers, sponsors & vendors |
|---|---|
| **No dead time.** Quests, Hidden Packages, 1v1 pop battles and fog-of-war discovery fill the gaps between sets. | **More voucher-driven spending.** Easy-to-claim vouchers remove the friction of buying, so attendees make more food, drink and merch purchases each. |
| **Rewards you can use.** Coins buy drink, food and merch vouchers, and there's a daily prize wheel. Points are worth money on site. | **Paid sponsored quests.** Brands buy quests ("Presented by …") and their own staff confirm completions → guaranteed, measured foot traffic. |
| **A personal AI concierge.** Selly answers by voice, picks food and sets, and walks you there on the map, so nobody waits at an info desk. | **Free viral marketing.** BeNibiru moments pay attendees to share to social media, turning thousands of them into real festival ambassadors. |
| **Faster food decisions.** Restaurant Mode shows live ratings and AI pros/cons summaries of reviews. | **Longer dwell time.** Time-limited quests, daily challenges and map exploration bring people in earlier and keep them on the grounds longer. |
| **Shared goals with friends.** Squads of up to 6 share an XP multiplier, and leaderboards run daily and for the whole festival. | **Live crowd steering.** Bonus-XP Hidden Packages appear at the free spot furthest from a bottleneck, and new live quests are one click away. |
| **Hearing care.** A one-minute hearing check before and after a festival night. | **Food & drink intelligence.** Gemini summarizes attendee reviews of each vendor's food, prices, queues and service. |

```mermaid
flowchart LR
    A["Attendees play<br/>quests · map · BeNibiru"] --> B["Earn XP + coins"]
    B --> C["Unlock vouchers<br/>shop · daily spin"]
    C --> D["Redeem at stands<br/>more food, drink + merch sales"]
    D --> E["Vendors + sponsors see<br/>measured foot traffic"]
    E --> F["Sponsors fund new quests<br/>+ Hidden Packages"]
    F --> A
    A --> G["BeNibiru shares<br/>organic reach + FOMO"]
    G --> H["More attendees<br/>+ ticket demand"]
    H --> A

    classDef fan fill:#2a1b4d,stroke:#c86bff,color:#ffffff
    classDef biz fill:#0d3b46,stroke:#3fe0ff,color:#ffffff
    class A,B,C,G fan
    class D,E,F,H biz
```

---

## 🧭 Product tour

<div align="center">
<table>
  <tr>
    <td align="center"><img src="Valmax/src/modules/valmax-map/assets/nibiru_map_fog.webp" width="250" alt="Fogged festival map"><br><sub>Fogged</sub></td>
    <td align="center"><img src="Valmax/src/modules/valmax-map/assets/nibiru_map_day.webp" width="250" alt="Festival map, day"><br><sub>Day (07:00–19:59)</sub></td>
    <td align="center"><img src="Valmax/src/modules/valmax-map/assets/nibiru_map_night.webp" width="250" alt="Festival map, night"><br><sub>Night (follows the clock)</sub></td>
  </tr>
</table>
<sub>A custom 3D render of the real Costinești festival grounds, aligned with live GPS. Walking lifts the fog.</sub>
</div>

| | Feature | In the app |
|:---:|---|---|
| 🗺️ | **Festival map** | Fog lifts as you walk, landmarks unlock within 30 m and pay XP, and each venue's sheet lists its quests. Hidden Packages pull people toward quieter zones. |
| <img src="Valmax/src/modules/valmax-map/assets/selly/selly-avatar.png" width="36" alt="Selly"> | **Selly Live** | A voiced briefing with daily goals, then a chat that answers in Romanian by voice and turns the answer into numbered stops and a walking route on the map. |
| 🎯 | **Quests** | Featured, time-limited, secret and daily quests. Scan a QR for instant XP; booth staff confirm activities and the player's phone updates live. |
| 🍔 | **Food** | Restaurant Mode shows 8 vendors with live ratings, a list sortable by rating, price or reviews, and a ✨ Gemini pros/cons summary of each one's reviews. |
| 📸 | **BeNibiru** | A 2-minute front + back photo moment. Sharing it to social media pays +100 coins and +150 XP; friends see it as a view-once Instant. |
| 🎟️ | **Shop & rewards** | Coins buy food, drink and merch vouchers: single-use QR codes with a stand and an expiry, redeemed by stand staff. Plus a daily prize wheel and a sponsor offer. |
| 🖥️ | **Admin Panel** | Create, schedule, pause or delete quests and set their sponsor. Type *"Draft a sponsored treasure hunt near the Arena for 150 XP"* and the Gemini assistant fills in the form for review. It never saves on its own. |

---

## 💰 Monetization & commercial use

**Ready to deploy from day one, with no extra hardware:** GPS and printed QR codes only. No beacons, NFC or gate integration.

| Revenue lever | What's already built | Who pays / gains | KPI to sell |
|---|---|---|---|
| 💸 **Sponsored quests** | Quests owned by a sponsor organization and shown as *"Presented by …"*; the sponsor's staff accounts confirm completions with a one-time QR | Brands, food vendors, activations | Confirmed booth visits per quest |
| 🎟️ **Vouchers that lift spending** | Coins → shop vouchers and daily-spin prizes; single-use QR with stand + expiry, redeemed by stand staff | Organizer, food & drink, merch | Redemption rate, purchases per attendee |
| 📣 **Featured placements** | Sponsor offer banner in the Shop; featured and time-limited quest slots | Brands | Impressions → claims |
| 🚀 **Viral reach** | BeNibiru share bonus, paid only after a confirmed share | Organizer marketing | Shares per attendee, reach |
| 📊 **Vendor & venue intelligence** | Gemini review summaries (food, price, queues, service) + quest and package completions per zone | Organizer operations, vendors | Rating trend, queue complaints |

---

## 🛠️ Technical highlights

- **Calibrated fog-of-war map:** a custom 2400×1500 3D render. GPS is mapped onto it with a **thin-plate spline** through 5 surveyed ground-control points: 0 m error at those points, where a linear (affine) fit was off by up to 28.8 m. The exact fence polygon is built in, and % DISCOVERED is sampled on a 120×75 grid. Pinch and pan run as worklets on the UI thread, and pins are drawn in screen space so they stay sharp at any zoom.
- **Indoor & walk demo controls:** Walk Mode (tap or hold the map, WASD on web) and **"Anchor GPS here"**, where 1 real metre counts as 10, 25 or 50 m on the map, with its own indoor GPS profile. You can walk the whole festival inside a hackathon room.
- **Voice concierge that keeps working when services fail:** Gemini answers are grounded **only** in the context the app sends (unknown ids are dropped, and coordinates always come from that context). ElevenLabs reads them aloud after Romanian text clean-up, with a hash-keyed audio cache. If either fails, the app falls back to on-device `expo-speech` and a deterministic route planner. A circuit breaker skips the network for 30 s after a failure.
- **Gemini review summaries:** cached per `restaurant:reviewCount:latestHash`. After a timeout, an **on-device aspect-based analyzer** takes over (7 aspects, Romanian/English, handles negation).
- **Real-time sync:** one authenticated WebSocket per device (`/ws`) pushes `TASK_COMPLETED`, `DROP_SPAWNED` / `DROP_COLLECTED`, `BATTLE_PROGRESS` and friend/squad events. It reconnects with backoff, and screens re-check the server after a reconnect.
- **Admin AI ops:** Gemini function calling (read tasks → draft the form, with a human in the loop). The same task tools are exposed as an **MCP server** (`/api/mcp`) for AI agents.
- **Server-side anti-cheat:** QR tokens complete once; activity codes are one-time (15 min) and confirmed by staff; battle taps are batched and timed by the server clock; BeNibiru rewards pay once per cycle; vouchers are single-use.

```mermaid
flowchart LR
    subgraph APP["Valmax app · Expo SDK 58 / React Native"]
        MAP["Fog-of-war map<br/>GPS to map via TPS"]
        SELLY["Selly Live<br/>voice concierge"]
        PLAY["Quests · Shop · BeNibiru<br/>Squads · Battles"]
    end
    subgraph ADMIN["adminpanel · Next.js 16"]
        CONSOLE["Organizer console<br/>+ Gemini ops assistant"]
        PROXY["AI proxy<br/>concierge · summaries · TTS"]
        MCP["MCP server<br/>task tools"]
    end
    API["Spring Boot 4 API<br/>JWT · JPA · WebSocket"]
    DB[("H2 · PostgreSQL mode")]
    GEM{{"Google Gemini"}}
    EL{{"ElevenLabs"}}

    MAP -- "REST /api" --> API
    PLAY -- "REST /api" --> API
    API -. "live events over /ws" .-> APP
    SELLY --> PROXY
    PROXY --> GEM
    PROXY --> EL
    CONSOLE --> GEM
    CONSOLE -- "admin JWT" --> API
    MCP --> API
    API --> DB
```

---

## 🚀 Quick start (run locally)

| Folder | What | Port |
|---|---|---|
| `backend/` | Spring Boot 4 REST API + WebSocket; seeds demo data on first run | `8080` |
| `adminpanel/` | Next.js Admin Panel, AI proxy for the app, MCP endpoint | `3000` |
| `Valmax/` | Expo mobile app | Metro `8081` |

**Prerequisites:** Node 20+, Java 17 (Maven is bundled through the wrapper), Expo Go on a phone on the same Wi-Fi network, or an emulator.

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

The app automatically finds the backend (`:8080`) and the AI proxy (`:3000`) on the computer running Metro, so no configuration is needed on the same network.

**Environment variables** (all optional; without AI keys, the app uses its on-device fallbacks):

| File | Variable | Purpose |
|---|---|---|
| `adminpanel/.env.local` | `GEMINI_API_KEY` | Selly Live, review summaries, admin assistant (or set `app.gemini.api-key` in `backend/.env`) |
| | `GEMINI_MODEL` | Override the default Gemini model |
| | `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` | Selly's voice (falls back to device speech) |
| | `ELEVENLABS_MODEL_ID` | Default `eleven_multilingual_v2` |
| | `BACKEND_URL` | Default `http://localhost:8080` |
| | `ADMIN_MCP_EMAIL`, `ADMIN_MCP_PASSWORD` | Admin account used by the MCP endpoint |
| `Valmax/.env.local` | `EXPO_PUBLIC_API_URL` | Backend host, e.g. `http://10.0.2.2:8080` (Android emulator) |
| | `EXPO_PUBLIC_AI_API_URL` | AI proxy host, e.g. `http://192.168.1.20:3000` |
| `backend/.env` | Spring properties | Datasource, `app.auth.jwt-secret`, … (see `backend/.env.example`) |

**Demo logins** (local dev seed only, password `password123`):

| Account | Use it for |
|---|---|
| `admin@example.com` | Admin Panel |
| `alex.rivera@example.com` | Player (squad leader, has XP) |
| `staff@example.com` | Redeeming vouchers at a stand |
| `andrei.ionescu@valmaxfestival.com` | Confirming activity quests as organization staff |

> **No backend?** In a dev build, go to Login → *Developer menu* → *Open main app (demo tabs)*. The map, Selly and BeNibiru all run on their built-in demo data.

---

<p align="center"><sub>Built for <b>HackStage 2026</b> · NIBIRU Festival, Costinești</sub></p>

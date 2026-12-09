# TeeMetric: Changes to the Planned MVP Scope

_Phase 3, updated 2026-12-08. Compares the Phase 1 team charter, ARCHITECTURE.md (as of 2026-11-10) and the Phase 2 mockups with the app on `main`._

## Summary

The core MVP was delivered: a golfer can sign in or play as a guest, find a nearby course, play it hole by hole with GPS, mark shots to measure distance, get a club suggestion from their own bag, save the round on the phone with a cloud backup, and review it on Home, Round History, Round Details and Stats.

| Charter stage | Planned | Delivered |
|---|---|---|
| Stage 1 (MVP) | Start a 9- or 18-hole round, enter strokes and putts, calculate totals, save and reopen rounds offline, input validation | ✅ All delivered. Rounds can be tracked with GPS or added by hand, 18 / Front 9 / Back 9 |
| Stage 2 | GPS shot distance, email login with cloud sync, guest mode, stats screens | ✅ Delivered |
| Stage 2 | Practice sessions and swing recording (sensors and camera) | ⏭️ Moved to future scope |
| Stage 3 and stretch | AI feedback and round summaries, haptics, biometrics | 🔄 Replaced by rule-based caddie insights and club suggestions; the rest is future scope |

The largest reduction is swing tracking. The charter's staged plan put core scoring and distance first, and that is where the team's time went. The other changes below swap a planned tool for a simpler one, or merge screens to make a round quicker to play.

## Technology changes

| Planned | Delivered | Why |
|---|---|---|
| **Firebase** Auth and Firestore, Firebase Cloud Functions | **Supabase** Auth, Postgres and Edge Functions | One service covers login, a relational database and server functions. Rounds and their holes fit naturally in SQL tables, and row-level security makes sure each user can only read and write their own data. Supabase's JavaScript client runs in Expo Go without native modules. Edge Functions can call Google Places on the free plan, which keeps the Google key off the phone. Firebase Cloud Functions need a paid plan to call outside APIs, a risk the architecture had already flagged. |
| **`expo-sqlite`** local database | **AsyncStorage** on the phone, then a copy in Supabase | Each golfer's data is small (a list of rounds and a bag of up to 14 clubs), so storing it as JSON is enough and avoids a second schema to keep in step with Postgres. The offline-first goal is kept: every round is saved on the phone first and uploaded when there is signal, and rounds that didn't upload are sent on the next launch. |
| Login token in **`expo-secure-store`** | Supabase keeps the session in AsyncStorage | This is the standard Supabase setup for Expo. Supabase sessions can be larger than SecureStore's size limit. |
| **NativeWind** (Tailwind classes) | Typed theme tokens (`theme/`) through a `useTheme()` hook | Same intent as planned: every colour, text style and spacing value is defined once, with light and dark values, using the Figma token names. Plain React Native styles avoid extra Babel and Tailwind setup and give type checking on token names. |
| **`react-native-gifted-charts`** | A small custom line chart (`components/LineChart.tsx`) | The Stats screen needs only one chart type, a single-series line. A chart built from plain Views needs no extra native dependency, follows the theme tokens in light and dark, and lets each point be tapped and read by a screen reader. |
| Components in `/components/ui` | Components in `/components` | The component set stayed small enough for one folder. |
| `date-fns` | Small date helpers in `utils/date.ts` | Only a few date formats are needed, and storing dates as local `YYYY-MM-DD` strings avoids time-zone problems. |

## Feature and screen changes

| Planned | Delivered | Why |
|---|---|---|
| **Swing recording** (accelerometer, gyroscope, camera video) and **practice sessions** | Not built. Future scope | The charter staged swing tracking after core scoring and distance, and named it as the feature to simplify or cut if time ran short. Phone-sensor swing detection was also the project's highest technical risk. GPS round tracking, the app's main purpose, was finished first. |
| **AI feedback** through an LLM (Claude API in a backend function) | Rule-based **caddie insights** (Stats and Round Summary) and **club suggestions** (Hole View), from the golfer's own data | The charter listed AI as the first feature to cut. Rules give useful, explainable tips with no API cost, no key to protect, and they work with no signal. The LLM feature remains future scope. |
| Separate **Mark Shot** screen (mockup 14) | Shots are marked on the Hole View map | The golfer stays on one screen for the whole hole. Each mark immediately updates the line to the pin, the distance left and the club suggestion. |
| Separate **Caddie Advice** screen (mockup 07) | A caddie panel on Hole View, with a "Why this club?" explanation | Same reason: the advice changes with every shot, so it sits beside the map. Wind, temperature and elevation would need a weather source and are future scope. |
| **Scorecard** with stroke and putt steppers during a round (mockup 08) | During a round, the score comes from the marked shots and "In the hole". The scorecard design is used for **Add / Edit Round** | Each marked shot is a stroke, so the golfer doesn't enter the score twice. Putts and greens in regulation are worked out from where the shots were played. Fairways hit can't be worked out from shot positions, so on par 4s and 5s Hole View asks "Fairway off the tee?" (Yes / No) after the ball is in the hole. |
| **Course data for any course** (holes, par, yardage from an API) | Hole layouts for 6 Calgary-area courses, bundled from OpenStreetMap. Marked on the Play tab with a yellow pin and a "Tracking" badge | No free course API provides hole layouts (Google Places gives only the name and location). OpenStreetMap has tees, greens and fairway lines for some courses. Bundling the data means it works on the course with no signal. Any other course can still be played and saved with **Add a round**. |
| Mockup details that need data the app doesn't have: **holes and par on each course card** (mockup 04), the hole's **stroke index** ("HCP 5") and **"Plays 164 yds"** on Hole View (mockup 06) | Course cards show distance, public / private and the Google rating, plus the Tracking badge. Hole View shows par and yards; the caddie panel shows the straight distance | Google Places doesn't give holes or par, and OpenStreetMap doesn't give stroke index. "Plays like" distance needs wind and elevation (see Caddie Advice above). The screens otherwise match their mockups. |
| Round Setup with **tees, players and caddie toggles** (mockup 05) | Course, layout (for places with more than one course), **18 / Front 9 / Back 9** (on 18-hole courses) and **Tee Off** | Tracking is for one golfer, and tee positions aren't in the course data. The time went into Hole View instead. |
| **Round History and Details** as a `rounds/` stack opened from Home | Inside the **Stats** tab (`stats/history`, `stats/round/[id]`); Home's recent rounds open the same details | History belongs with stats, and the tab bar stays visible, matching the UX flow's "pushed in a tab". |
| Tabs: Home, Play, **Swings**, Stats, Profile (with the bag inside Profile) | Tabs: Home, Play, **Bag**, Stats, **Profile** | The bag is used on every round (club suggestions), so it got its own tab. Swings is future scope. |
| Average club distance **worked out from saved shots** | Delivered, with a change: each marked shot records the club (the caddie's suggestion is preselected; tap another to change it). My Bag and Stats show each club's **GPS average** from the last 10 tracked rounds, beside the carry typed in My Bag | GPS measures from one shot to the next, so the average is total distance including roll, not carry. The caddie therefore uses a typed carry first, then the GPS average once a club has 3 or more measured shots, then a typical distance. |
| **Password reset** and **Google sign-in** (stretch) | Email and password sign-in. "Forgot password?", "Continue with Google" and "Continue with Outlook" stay as placeholders that say "This isn't available yet" | Not needed for the MVP. The buttons are kept on purpose to show the planned features. |
| **Guests** score rounds and keep them on the phone | Guests can use every feature, but their rounds and bag are kept in memory and lost when the app closes. Profile → Data storage says so | Keeps guest mode simple and avoids leaving one guest's data for the next person on a shared phone. Creating an account saves rounds and clubs on the phone, and rounds are also backed up to the cloud. |
| **Cloud sync** of the golfer's data | Rounds and the profile are backed up to Supabase. The bag and favourite courses are saved on the phone only. Their tables (`user_clubs`, `saved_courses`) are already in the database with row-level security, ready for a later backup | Rounds are the data a golfer can't recreate, so their upload and download were built first. A bag is a few numbers that take a minute to re-enter on a new phone. Backing up the bag and favourites is future scope. |

## Delivered as planned

- 9- and 18-hole rounds (18, Front 9, Back 9), strokes, putts, fairways and greens, score totals and score to par
- GPS distances with the Haversine formula: shot to shot, to the pin (following doglegs), and to the front, centre and back of the green
- Email and password accounts with Supabase, guest mode, and staying signed in
- Offline-first storage with one-way upload to the cloud, plus download on a new phone
- Stats screens: score and putt trends, club distances, best round and averages; Round Summary with the best hole and **Share Round** (opens the phone's share sheet with the score and stats as text)
- Home shows the nearest tracked course and how far away it is (when location access is already allowed)
- Yards or metres for every golf distance (Profile)
- Light and dark themes following the Figma design system; tab bar hidden during a round; finishing a round can't be undone with Back

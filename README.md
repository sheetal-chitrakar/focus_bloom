# Focus Bloom

**A study buddy that knows when you pick up your phone.**

Focus Bloom is a small desk device with a live dashboard. Put your phone in the slot and an ESP32 times how long you stay off it. Pick the phone up, and you get an alert with your focus time while the session is saved to the cloud. On the dashboard, flowers grow as you get closer to your daily goal.

**Live demo:** ADD-YOUR-VERCEL-LINK-HERE

<!-- Add a screenshot of your dashboard here:
![Focus Bloom dashboard](docs/dashboard.png)
-->

## Why we built it

We kept reaching for our phones while studying. Screen time apps only tell you afterwards. We wanted something physical on the desk that notices right away, and shows whether we are getting better over time.

## How it works

```mermaid
flowchart TD
    A[Phone in the slot] -->|blocks the infrared beam| B[ESP32-S3]
    B -->|phone lifted| C[Alert on your phone, ntfy]
    B -->|phone lifted| D[(Supabase database)]
    D --> E[Next.js dashboard on Vercel]
```

1. An infrared transmitter and receiver face each other across the slot.
2. When the phone blocks the beam, the ESP32 starts a timer.
3. When the phone is lifted, the ESP32 stops the timer and sends two messages over Wi-Fi: an alert to the phone and the session to the database.
4. The dashboard reads the sessions and shows your progress.

The alert and the database are separate. If one fails, the other still works.

### How it detects the phone

| Infrared beam | Meaning | What the device does |
|---|---|---|
| Blocked | Phone is in the slot | Starts the timer |
| Received | Phone was picked up | Stops the timer, sends the alert, saves the session |

The transmitter pulses at 38 kHz and the receiver is tuned to that signal, which helps it ignore steady infrared from sunlight and lamps.

## Dashboard features

- Daily goal you can change, with five flowers that grow as you reach it
- Focus time for today, the last 7 days or the last 30 days
- Click a bar to see the sessions behind it
- Phone pickups, average session, longest session and day streak
- Pink and dark themes
- Checks for new sessions every 5 seconds

## Built with

| Part | Tools |
|---|---|
| Hardware | ESP32-S3, 38 kHz infrared transmitter and receiver, breadboard |
| Device code | Arduino C++ (`WiFi.h`, `HTTPClient.h`) |
| Phone alerts | ntfy |
| Database | Supabase (Postgres) |
| Dashboard | Next.js, React, TypeScript, Tailwind CSS |
| Hosting | Vercel |

## Problems we solved

**The sensor always said the phone was gone**
- **Cause:** the infrared light was so strong that it got around the phone.
- **How we found it:** we unplugged the transmitter. The reading changed, which proved that the receiver and the code worked.
- **Fix:** we lowered the transmitter's PWM duty from 128 to 5 (out of 255), so the phone could block the beam.

**One small bump could end a session**
- **Cause:** a single wrong reading looked the same as a real pickup.
- **Fix:** the ESP32 needs 10 changed readings in a row, about one second, before it believes that the phone moved.

**Keeping the data private**
- **Cause:** any key stored on the device or in the browser can be copied.
- **Fix:** the device uses a public key that can only add rows. The dashboard reads the data on the server with a secret key, so that key never reaches the browser.

## Wiring

| Module | Pin | ESP32-S3 |
|---|---|---|
| Infrared transmitter | S | GPIO 4, through a resistor |
| Infrared transmitter | - | GND |
| Infrared receiver | S | GPIO 5 |
| Infrared receiver | Middle | 3V3 |
| Infrared receiver | G | GND |

## Run the dashboard yourself

You need Node.js and a free Supabase project.

**1. Create the table.** Run this in the Supabase SQL Editor:

```sql
create table focus_sessions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  focus_second bigint not null
);

alter table focus_sessions enable row level security;
grant insert on focus_sessions to anon;

create policy "allow device insert"
  on focus_sessions for insert to anon
  with check (true);
```

**2. Add your keys.** Make a file called `.env.local` in the main folder. Never upload this file.

```
SUPABASE_URL=https://YOUR-PROJECT.supabase.co
SUPABASE_SECRET_KEY=sb_secret_YOUR-KEY
```

**3. Install and start.**

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Project structure

```
app/page.tsx         Loads the sessions on the server
app/dashboard.tsx    The interactive dashboard
lib/supabase.ts      Connects to the database
```

## Known limits

- The sensor knows that something is in the slot, but not that it is your phone. A book would count too.
- It measures how long the phone stayed in the slot, not how hard you studied.
- A session is lost if the ESP32 loses power before you pick up the phone.

## What's next

- RFID tag to check that it is really your phone
- Live "Focusing" status and timer on the dashboard
- 3D printed case
- A model that predicts tomorrow's focus time, compared with a simple baseline

## Team

Built by Amy Sauden and Sheetal Chitrakar.

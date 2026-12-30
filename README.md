# Focus Bloom

**A study buddy that knows when you pick up your phone.**

Focus Bloom is a small desk device with a live dashboard. Put your phone in the slot and an ESP32 times how long you stay off it. Pick the phone up, and you get an alert with your focus time while the session is saved to the cloud. On the dashboard, flowers grow as you get closer to your daily goal.

**Live demo:** (https://focus-bloom-six.vercel.app/)

![Focus Bloom on the desk with a phone in the slot](docs/images/prototype.jpg)

| Pink theme | Dark theme |
|---|---|
| ![Dashboard in pink](docs/images/forntend_light.png) | ![Dashboard in dark](docs/images/frontend_dark.png) |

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

### What the device is doing

```mermaid
stateDiagram-v2
    [*] --> Waiting
    Waiting --> Focusing: beam blocked for about 1 second
    Focusing --> Sending: beam received for about 1 second
    Sending --> Waiting: alert sent and session saved
```

| Infrared beam | Meaning | What the device does |
|---|---|---|
| Blocked | Phone is in the slot | Starts the timer |
| Received | Phone was picked up | Stops the timer, sends the alert, saves the session |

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

| Problem | Cause | Fix |
|---|---|---|
| The sensor always said the phone was gone | The infrared light was so strong that it got around the phone | Lowered the transmitter's PWM duty from 128 to 5 (out of 255) |
| One small bump could end a session | A single wrong reading looked like a real pickup | The ESP32 needs 10 changed readings in a row, about one second |
| Keys on a device or in a browser can be copied | Anyone could read the data | The device key can only add rows, and the secret key stays on the server |

## Documentation

- [Hardware guide](docs/hardware.md): wiring, build steps, and the problems we solved
- [Device code](firmware/focus_bloom/focus_bloom.ino): the program that runs on the ESP32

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
app/          The dashboard
lib/          The database connection
firmware/     The ESP32 code
docs/         Hardware guide, photos and videos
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

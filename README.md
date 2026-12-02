# Shadowing Plus

Turn a video or audio clip into a sentence-by-sentence shadowing drill.

Upload a clip and the app returns a timed English transcript with a translation in your language. You loop one line at a time, save the lines you stumble on, and a review queue brings them back when they are due.

![Practice mode](docs/screenshots/practice.png)

**Live:** [shadowing-plus.vercel.app](https://shadowing-plus.vercel.app) (sign-in required)

## Features

- **Clip player:** word-level timing, click a word to seek, loop a single line, speed from 0.5× to 1.5×, audio-only layout.
- **Practice:** saved lines go into a spaced-repetition queue. Rate each one Again, Good or Easy and it comes back on schedule.
- **Phrase Bank:** select a phrase in the transcript and save it with its sentence and a short meaning in your language.
- **Weak points:** keep notes on the lines you keep missing.
- **Recording:** record yourself next to the original and download the transcript.
- **Library:** folders, drag-and-drop upload, storage usage, installable as a PWA.

## How it works

```text
Browser ── signed upload ──▶ Cloudflare R2
   │
   └─ POST /api/upload ──▶ job ──▶ /api/jobs/[id]/run
                                     extract → transcribe → postprocess → translate → persist
                                                   │             │              │
                                                   └──── JSON checkpoints in R2 ┘
                                                                                 │
Library ◀── Supabase Realtime (polling fallback) ◀── Postgres: videos, segments ┘
```

A few decisions worth pointing out:

- **Retries resume, they don't restart.** The transcribe, postprocess and translate stages save their output to R2, so a failed job picks up at the stage that broke and never pays for transcription twice.
- **Speech-to-text is chosen by language.** English, Chinese and Japanese go to ElevenLabs Scribe for accuracy. Other languages go to Groq Whisper, which costs far less, in 10-minute chunks to stay under its 25 MB upload limit.
- **Translation reads the whole clip first.** One call writes a short profile of the clip (genre, register, domain terms). Each batch of lines is then translated with that profile and the surrounding sentences, so "work in" at the gym is not translated as work at an office.
- **A missing line can't shift the rest.** Translations are matched to source lines by number. If a batch comes back short, the gaps are marked failed instead of sliding every later line out of place.
- **Transcript cleanup is pure and tested.** Timing fixes, duplicate merging, hallucination removal and sentence regrouping are `Segment[] → Segment[]` functions with unit tests.
- **Cost limits run before any paid call.** Clip count and clip length are checked before a job starts, and every provider call is logged to `usage_events` with an estimated cost.
- **Jobs don't stay stuck.** A scheduled job marks stalled pipelines as failed so the user can retry them.
- **Each user sees only their own data.** Row Level Security is on for every table, and routes that use the service key filter by user id themselves.

## Stack

| Area | Tools |
| --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Data | Supabase Postgres, Auth, Realtime |
| Media | Cloudflare R2 (S3 API), ffmpeg |
| Speech and translation | ElevenLabs Scribe v2, Groq Whisper, OpenAI gpt-4o-mini |
| Hosting | Vercel Functions and Cron |
| Tests | Vitest |

## Project layout

```text
src/
  app/              pages and API routes (app/api/*)
  components/       UI by area: clip, practice, phrases, focus, home
  lib/pipeline/     orchestrator, the five stages, postprocess
  lib/asr/          Scribe and Groq providers
  lib/srs.ts        review scheduling
```

## Run locally

Requires Node 20.9 or later.

```bash
npm install
cp .env.example .env.local
npm run dev
```

`.env.example` lists every variable. You need a Supabase project, an R2 bucket, and API keys for OpenAI, ElevenLabs and Groq. The database schema is shared with the Myne iOS app and is managed in a private repository.

## Checks

```bash
npm run lint
npm run typecheck
npm test
```

CI runs these plus a production build on every push and pull request.

© 2026 Sumin Kim. All rights reserved.

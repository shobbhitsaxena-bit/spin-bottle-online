# Spin the Bottle Online

A Vite + React online multiplayer Truth or Dare game. Players join the same room from different devices using a shareable URL. The host controls the game; room state is synchronized using Supabase Realtime Broadcast and Presence.

## 1. Requirements

- Node.js 18+
- A free Supabase account and project
- A Vercel account for public hosting (optional until you're ready to publish)

## 2. Configure Supabase

1. Create a project at https://supabase.com/dashboard.
2. Open **Project Settings → API**.
3. Copy the **Project URL** and the **anon / publishable key**.
4. In this project folder, duplicate `.env.example` and name the copy `.env`.
5. Paste the values:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

This MVP uses Supabase Realtime Broadcast and Presence. It does not require database tables or SQL migrations. In Supabase, open **Project Settings → Realtime** and ensure Realtime is enabled for your project.

## 3. Run locally

```bash
npm install
npm run dev
```

Open the local URL shown by Vite. To test on multiple devices on the same Wi-Fi, use the Network URL shown by Vite. For friends anywhere, deploy it publicly (next step).

## 4. Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Add these Environment Variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy. Your Vercel URL is the shareable website.
5. Create a room and share the invite link.

## How it works

- Each room uses a unique Supabase Realtime channel.
- Presence reports who is currently connected.
- The host broadcasts the canonical player list and game state.
- Guests request a fresh snapshot when joining.
- No account or installation is required for players.

## MVP limitations / before a large public launch

This is a lightweight, host-authoritative party-game MVP. Room state lives in the host's browser session; if the host closes their tab or loses connection, the room may stop syncing. Public channels are discoverable to anyone who knows the room code, and this version does not include moderation, authentication, durable room storage, or server-side anti-cheat. Use random room codes and don't put sensitive information in room chat (there is no chat in this MVP). For a larger public launch, add server-validated room membership, rate limits, persistent state, and host handoff.

## Safety

Players can skip any prompt. Keep prompts consensual, legal, age-appropriate for the group, and safe. Never pressure anyone to share private information or do a risky challenge.

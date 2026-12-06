<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Keep card artwork in a normalized 9-by-6 CDN sprite ordered hearts, diamonds, spades, clubs (A through K), then jokers, with a separate back asset; this keeps artwork aligned with card identities without changing game rules.
- Render the player's hand as full-width wrapping rows with a dedicated card size; complete artwork remains visible without a horizontal scroll area as hand sizes change.
- Use one shared audio sample channel for revolution events, restarting the selected refrain and ducking music; overlapping event refrains must not compete.
- Online tables are server-authoritative: the `rooms` table (no client policies) is read and written only through `src/lib/rooms.functions.ts`, and each player gets `viewFor(state, me, true)`; this keeps other players' hands off every device.
- Players at an online table are identified by a random seat token kept in sessionStorage, not accounts; seat 0 is the host and alone advances rounds and closes exchanges.
- Online refreshes use a data-free public broadcast ping (`room-<code>`) plus a 3 s poll; AI seats are driven by the host's screen with other players as delayed backup, and writes use a version check so duplicate moves are dropped.
- GameTable renders a `TableController` (view + actions); solo (`SoloGame`) and online (`MultiplayerLobby`) both drive it through `src/game/match.ts`, so game rules live in one place.
- Match totals are always the sum of `roundScores` (via `totalScore`/`rankPlayersByScore` in engine.ts); a fallen Magnat scores 0 for that round only, so earlier points are never wiped.
- The 11th character (`CUSTOM_ID`) carries its nickname and a downscaled JPEG data-URL portrait inside the seat/match state (`custom`), kept locally in localStorage; this shares it online without a storage bucket.
- Scope compact desktop table styles to the online five/six-seat modifier; presentation-only seat indicators never drive match actions, preserving other layouts and game rules.

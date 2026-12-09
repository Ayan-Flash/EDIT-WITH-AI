# URL Shortener (System Design) — Full Architecture 9:16 Reel

Format: `1080x1920` (9:16), `30 fps`, Voice: ElevenLabs **Charlie** (`IKne3meq5aSn9XLyUdCD`)  
Design System: Warm Chalk (`#F4F2EC`), Deep Plum Ink (`#1E192E`), Hyper Violet (`#6D28D9`), Crisp Teal (`#0D9488`)  
Captions: 1-line `DM Sans` (`caption_size: 56`) with Hyper Violet active highlight above bottom 30% safe zone.

| Beat | Scene Visual | Spoken Anchor |
|---|---|---|
| 1. Hook | Big kinetic headline `Billions of clicks.` + short link badge `sho.rt/1L9zO9P` | "How does a 7-character link..." |
| 2. User → Load Balancer → Servers | Live architecture flow: `User` sends 120-char URL → `Load Balancer` distributes packets across `App Server 1 / 2 / 3` | "When a user pastes a 120-character URL..." |
| 3. Base62 Math | `0-9` (10) + `a-z` (26) + `A-Z` (26) = `62` symbols → `62^7 = 3.52T` unique links | "Now the app server needs a short code..." |
| 4. Hash Collision Trap | `CodeWindow` showing `md5(url).slice(0, 7)` hitting `ERR: KEY_EXISTS` + retry loop | "Most engineers try hashing the URL..." |
| 5. Counter + Base62 | `Counter (100,000,000,001)` → `Base62` → `1L9zO9P` in Crisp Teal (`#0D9488`), zero collisions | "Instead, the app server pulls..." |
| 6. DB Write + Cache Warm | Flow saving `(1L9zO9P → long_url)` to `Database (Postgres / DynamoDB)` + warming `Redis Cache` | "That mapping writes cleanly..." |
| 7. 100:1 Read Ratio | `MetricBars`: `100:1` Read vs Write traffic ratio | "And that cache is critical..." |
| 8. Read Path (Hit vs Miss) | End-to-end trace: `User Click` → `Load Balancer` → `App Server` → `Redis (<1 ms Hit)` bypassing `Database` (with cache-miss fallback highlight) | "When a user clicks a link..." |
| 9. 301 vs 302 Trap | Split card: `301 Browser Cached (No Metrics)` vs `302 Through LB (Logs Clicks)` | "One subtle trap before returning..." |
| 10. Full Loop Summary & CTA | Full architecture strip (`User` → `LB` → `Base62 + DB` → `Redis` → `302`) + CTA | "User to load balancer..." |

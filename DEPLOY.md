# Online kaise daalna hai

Ek Linux server par API, database, player site aur Studio chalte hain. Games alag domain par Cloudflare se chalte hain, taaki koi kharab game player ke account tak na pahunche.

```text
player  ->  hiiigames.example         (tumhara server)
        ->  <game>.games.example      (Cloudflare Worker  ->  R2 storage)
developer -> studio.hiiigames.example (tumhara server)
```

## 1. Yeh accounts chahiye

| Kya | Kis liye |
|---|---|
| Do alag domain | Ek site ke liye, ek sirf games ke liye. Subdomain nahi, poora alag domain |
| Linux server, 4 GB RAM, Docker ke saath | Site, Studio, API aur database |
| Cloudflare account | R2 storage (game files) aur Worker (games domain) |
| Resend account | Emails: account confirm, password reset, review ka result |
| Google Cloud account | "Continue with Google" button. Iske bina bhi site chalti hai |

Sab par two-step sign-in on karo.

## 2. Domains

Site wale domain par teen `A` record banao, teeno tumhare server ke IP par: `@`, `studio`, `api`.
Agar DNS Cloudflare par hai to inhe **DNS only** (grey cloud) rakho. Warna server ko har player ka IP Cloudflare ka dikhega aur limits galat lagengi.

Games wala domain Cloudflare mein add karo, aur ek proxied record banao: type `AAAA`, name `*`, value `100::`.

## 3. Storage (R2)

1. R2 mein `hiii-games-approved` naam ka bucket banao. Public access **band** rakho.
2. "Manage API tokens" se us bucket ke liye **Object Read & Write** token banao. Key ID, secret aur S3 address note karo.

## 4. Email (Resend)

1. Site wala domain add karo, aur jo DNS records Resend de woh daalo.
2. Domain verify hone ke baad API key banao, sirf "Sending access" ke saath.

## Google sign-in

1. [console.cloud.google.com](https://console.cloud.google.com) par naya project banao.
2. "Google Auth Platform" mein app ka naam aur support email bharo. Audience: **External**. Test ke baad **Publish app** dabao, warna sirf test users sign in kar payenge.
3. "Clients" mein **Web application** banao. "Authorized redirect URIs" mein yeh sab daalo, apne domain ke saath:
   - `https://hiiigames.example/api/auth/callback/google`
   - `https://studio.hiiigames.example/api/auth/callback/google`
   - `http://localhost:3000/api/auth/callback/google` (apne computer par test ke liye)
   - `http://localhost:3001/api/auth/callback/google`
4. Client ID aur secret server ki `deploy/.env` mein `GOOGLE_CLIENT_ID` aur `GOOGLE_CLIENT_SECRET` ke aage likho.

Apne computer par: project folder mein `.env` naam ki file banao, usme yahi do lines likho, aur `pnpm dev` dobara chalao. Button apne aap dikhega.

Jis account par two-step sign-in on hai, woh Google se nahi, password aur code se sign in karta hai.

## Sign-up par bot check (Turnstile)

Iske bina bhi site chalti hai, par launch se pehle on karna achha hai.

1. Cloudflare dashboard mein **Turnstile** kholo, "Add widget" dabao. Mode: **Managed**.
2. Hostnames mein site aur Studio dono daalo: `hiiigames.example` aur `studio.hiiigames.example`.
3. Site key aur secret key server ki `deploy/.env` mein `TURNSTILE_SITE_KEY` aur `TURNSTILE_SECRET` ke aage likho. Dono chahiye, ek se kaam nahi hoga.

Apne computer par test karne ke liye alag widget banao jiska hostname `localhost` ho. Live widget mein `localhost` mat daalo.

## Gadbad hone par email

1. `deploy/.env` mein `ALERT_EMAIL` ke aage apna email likho. Server par kuch toota to mail aayegi, ek problem ki ghante mein ek hi mail.
2. Server poora band ho jaye to woh khud mail nahi bhej sakta. Iske liye kisi uptime monitor (jaise UptimeRobot) mein yeh do address daalo: `https://hiiigames.example/` aur `https://api.hiiigames.example/healthz`.
3. `CONTACT_EMAIL` mein woh mailbox likho jo tum sach mein padhte ho. Developers aur copyright claim karne wale hamari emails ka jawab wahin bhejte hain.

## 5. Server

Server ke firewall mein sirf 22, 80 aur 443 khule rakho.

```sh
git clone <repo> hiiigames && cd hiiigames/deploy
cp .env.example .env
chmod 600 .env
nano .env                      # har value bharo
docker compose up -d --build
docker compose ps              # sab "healthy" ya "running" hona chahiye
```

HTTPS certificate apne aap ban jaata hai. DNS sahi hona chahiye.

## 6. Games domain

`apps/game-edge/wrangler.jsonc` mein do cheezein badlo:

- `SITE_ORIGINS`: site aur Studio ke address, `https://` ke saath
- `routes`: comment hatao aur `GAMES-DOMAIN` ki jagah apna games domain likho

Phir apne computer se:

```sh
pnpm install
cd apps/game-edge
npx wrangler login
npx wrangler deploy
```

## 7. Pehla admin

Site par apna account banao aur email confirm karo. Phir server par:

```sh
docker compose exec api node apps/api/src/make-admin.ts tumhara@email.example
```

Studio mein two-step sign-in on karo. Review page pehle `REVIEW_USER` wala password maangega, phir kaam karega.

## 8. Launch se pehle check karo

- [ ] Naye email se account banao. Mail aayi, aur spam mein nahi gayi?
- [ ] Ek game kholo aur khelo, computer aur asli phone dono par
- [ ] Studio se ek test ZIP daalo, review karo, live karo, phir suspend karo. Suspend ke baad 30 second mein band hona chahiye
- [ ] Backup restore karke dekho (neeche)
- [ ] `/copyright` page se ek test claim bhejo aur Review page par use refuse karo. Dono mail aayi?
- [ ] Lawyer se developer agreement, privacy page, copyright page aur player terms dekhwao

## Rozmarra

**Update daalna:** `git pull && docker compose up -d --build`. Database ke badlav apne aap lagte hain. Site ek chhote pal ke liye band ho sakti hai.

**Backup:** roz `deploy/backups/` mein banta hai aur 14 din rehta hai. Yeh usi server par hai, isliye inhe kahin aur bhi copy karo. Server gaya to backup bhi jayega.

**Restore:** Yeh maujooda database ko backup se badal deta hai.

```sh
docker compose stop api
docker compose exec -T db pg_restore -U hiii -d hiii --clean --if-exists < backups/FILE.dump
docker compose start api
```

**Antivirus on karna** (lagbhag 1 GB RAM leta hai):

```sh
docker compose --profile antivirus up -d clamav
# 2-3 minute ruko, phir .env mein CLAMAV=clamav:3310 likho
docker compose up -d api
```

On hone ke baad ClamAV band pada ho to uploads bhi rukte hain. Bina jaanche koi file andar nahi jaati.

**Copyright claim aaye:** sab admins ko mail jaati hai. Studio ke Review page par claim padho, game khelkar dekho, phir "Take the game down" ya "Refuse" dabao. Dono taraf mail apne aap jaati hai. Developer sahi nikle to usi page par "Restore" se game wapas aata hai.

**Kuch gadbad ho:** `docker compose logs --tail 100 api`

## Jab traffic badhe

Ek server se shuru karna theek hai. Game files Cloudflare se jaati hain, isliye sabse bhaari hissa server par nahi aata. Aage ke kadam:

1. Database ko managed Postgres par le jao (`DATABASE_URL`)
2. Player site ki ek se zyada copy chalao
3. Upload check aur rate limits ko Redis par le jao. Uske baad hi API ki doosri copy chalao

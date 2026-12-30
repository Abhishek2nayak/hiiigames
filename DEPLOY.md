# Online kaise daalna hai

Sab kuch Cloudflare par chalta hai. Server ya domain kharidna zaroori nahi. Sirf ek program tumhare apne computer par chalta hai: woh naye uploads check karta hai.

```text
player    ->  hiii-web     (player site)  ─┐
developer ->  hiii-studio  (Studio)       ─┼─>  hiii-api  ->  D1 database
hum       ->  hiii-admin   (admin panel)  ─┘             ->  R2: quarantine (bina check ki ZIP)
player    ->  hiii-play    (games)        ───>  R2: delivery (sirf check ki hui files)

tumhara computer: pnpm processor run  ->  ZIP download, virus scan, check, unpack  ->  delivery
```

Abhi jo site live hai (`hiii-games`) woh alag hai, bina accounts ke. Uske baare mein: [deploy/cloudflare/README.md](deploy/cloudflare/README.md). Yeh naya platform uske saath-saath chal sakta hai.

## 1. Database aur storage banao

```sh
pnpm install
pnpm --filter @hiii/api exec wrangler login
pnpm setup:cloudflare NAAM        # .workers.dev se pehle wala hissa
```

Isse D1 database `hiii`, teen R2 buckets (`hiii-quarantine`, `hiii-delivery`, `hiii-backups`) aur `.env.live` file banti hai. Kuch live nahi hota. Dobara chalana safe hai.

**`.env.live` mein saare secrets hain.** Ise GitHub par ya chat mein mat daalo. Ek copy password manager mein rakho.

## 2. `.env.live` bharo

| Setting | Zaroori? | Kya hai |
|---|---|---|
| `STUDIO_EMAILS` | Haan, jab tak domain nahi | Team ke emails, comma ke saath. Sirf yahi log studio bana sakte hain, aur account banate hi **reviewer** ban jaate hain |
| `OWNER_EMAIL` | Haan | Aapka account. Hamesha admin rehta hai aur Team page se baaki sabko role deta hai |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Haan | Isi Gmail se sign-in code jaate hain. Iske liye naya Gmail banao. Password [yahan](https://myaccount.google.com/apppasswords) banta hai, 2-Step Verification ke baad |
| `ALERT_EMAIL` | Achha hai | Kuch toote ya upload wait kare to yahan mail aati hai |
| `CONTACT_EMAIL` | Achha hai | Site par **sabko dikhta hai**. Apna personal email mat daalo |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET` | Launch se pehle haan | Bots ko code mangwane se rokta hai |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Nahi | "Continue with Google" button |
| `QUARANTINE_URL`, `R2_KEY_ID`, `R2_SECRET` | Nahi | ZIP browser se seedhi R2 mein jaati hai. Iske bina API ke raaste jaati hai |

**Gmail ki limit:** din mein lagbhag 500 emails. Hum 350 codes par ruk jaate hain. Domain aane par `RESEND_API_KEY` aur `EMAIL_FROM` bharo, phir Gmail ki jagah Resend use hoga.

**Turnstile:** Cloudflare dashboard mein Turnstile, "Add widget", mode **Managed**. Hostnames mein site, Studio aur admin panel teeno ke address daalo, `localhost` nahi.

**Google:** [console.cloud.google.com](https://console.cloud.google.com) mein naya project, "Google Auth Platform", Audience **External**, phir **Publish app**. "Clients" mein **Web application** banao aur redirect URIs mein yeh teen daalo:

- `SITE_ORIGIN` + `/api/auth/callback/google`
- `STUDIO_ORIGIN` + `/api/auth/callback/google`
- `ADMIN_ORIGIN` + `/api/auth/callback/google`

**R2 keys:** dashboard mein R2, "Manage API tokens", **Object Read & Write**, sirf `hiii-quarantine` bucket ke liye.

## 3. Live karo

```sh
pnpm deploy:platform --dry-run    # sirf jaanch, kuch live nahi hota
pnpm deploy:platform
pnpm processor own-games          # hamare 8 games
```

## 4. Admin panel

Admin panel ka **apna alag address** hai: `https://hiii-admin.NAAM.workers.dev`. Studio mein team ka koi page nahi hai, aur Studio ka login wahan nahi chalta: dono jagah alag sign in karna padta hai.

`.env.live` mein `ADMIN_ORIGIN` likhna zaroori nahi. Jab tak address `workers.dev` hai, woh `STUDIO_ORIGIN` se khud banta hai.

1. `pnpm team:passwords` chalao. `OWNER_EMAIL` (admin) aur `STUDIO_EMAILS` (reviewer) ke account ban jaate hain, har ek ka random password `.data/team-passwords.txt` mein. Sabko sirf apna password do, phir file delete karo.
2. Admin panel mein password se sign in karo. Password bhool gaye ya badalna hai: sign-in page par **Forgot your password?**, ya Account page par **Reset my password**. Phir Account page par two-step sign-in on karo.

| Page | Kya hai | Kaun dekhta hai |
|---|---|---|
| `/` | Visitors, visits, plays, naye accounts, desh | Viewer, reviewer, admin |
| `/games` | Har game aur woh kis stage par hai | Viewer, reviewer, admin |
| `/review` | Game approve ya reject, store page ke badlav, reports, copyright claims | Reviewer, admin |
| `/team` | Log jodna, role badalna | Admin |

## 5. Uploads check karna

```sh
pnpm processor run                # Ctrl+C se band
pnpm processor once               # jo wait kar raha hai use check karke band
```

- Windows par Microsoft Defender scan karta hai. Mac ya Linux par ClamAV chahiye: `CLAMAV=host:port`.
- Upload ki hui file ka code kabhi **chalaya nahi** jaata, sirf padha jaata hai.
- Computer band ho to uploads line mein wait karte hain. Admins ko mail aati hai.
- Processor beech mein band ho jaye to 10 minute baad woh kaam dobara line mein aa jaata hai. Teen baar toote to developer ko batata hai.

## 6. Launch se pehle check karo

- [ ] Naye email se sign in karo. Code aaya, aur spam mein nahi gaya?
- [ ] Ek game khelo, computer aur asli phone dono par
- [ ] Studio se ek test ZIP daalo, review karo, live karo, phir suspend karo. 30 second mein band hona chahiye
- [ ] `/copyright` page se ek test claim bhejo aur Review page par use refuse karo
- [ ] Backup restore karke dekho (neeche)
- [ ] Lawyer se developer agreement, privacy page, copyright page aur player terms dekhwao

## Free plan ki limits

| Limit | Kitna | Pahunchne par |
|---|---|---|
| Requests | 1 lakh / din, poore account ke | Site raat 12 baje UTC tak error deti hai |
| CPU | 10 ms / request | Woh ek request fail hoti hai |
| Database | 500 MB, 1 lakh rows likhna / din | Us din naya data save nahi hota |
| R2 | 10 GB | Uske upar paisa lagta hai |

Pictures, CSS, scripts aur Studio ke taiyaar pages ki requests free hain aur ginti mein nahi aatin. `e2e/requests.spec.ts` ginta hai ki kaunsa page kitni requests karta hai. Public launch par Workers Paid lo ($5 / mahina).

**Password kyun nahi hai:** ek password check karne mein lagbhag 100 ms CPU lagta hai, Free plan 10 ms deta hai. Isliye email ka code ya Google.

## Domain na hone ka matlab

- Har game ka address `<game>-hiii-play.NAAM.workers.dev` hota hai. Processor yeh address khud banata hai.
- Browser ke liye ek account ke saare `workers.dev` address ek hi site hain. Koi kharab game wahan player ki site ke zyada paas hota hai. **Isliye domain aane tak anjaan developers ko upload mat karne do.** `STUDIO_EMAILS` yahi karta hai.

Domain aane par do chahiye: ek site ke liye, ek sirf games ke liye. Phir:

1. `.env.live` mein `SITE_ORIGIN`, `STUDIO_ORIGIN` aur `GAMES_ORIGIN_TEMPLATE` badlo, aur `ADMIN_ORIGIN` jodo
2. `apps/web`, `apps/studio`, `apps/admin` aur `apps/game-edge` ki `wrangler.jsonc` mein `routes` likho
3. `pnpm setup:cloudflare` aur `pnpm deploy:platform` dobara chalao
4. Turnstile aur Google mein naye address daalo

## Rozmarra

**Update:** `pnpm deploy:platform`. Database ke badlav apne aap lagte hain.

**Admin panel alag hone wale update ke baad, ek baar:** Turnstile widget mein `hiii-admin` ka address jodo, warna wahan sign in nahi hoga. Jo versions pehle upload hue the, unka preview admin panel mein nahi khulega; unhe dobara upload karna hoga.

**Backup:** `pnpm processor run` din mein ek baar database ki copy `.data/processor/backups/` aur `hiii-backups` bucket mein rakhta hai. Abhi chahiye to `pnpm processor backup`. Isme logon ke emails hain, kisi ko mat do. Bucket wali copy 60 din baad hat jaati hai. Uploaded game files ka alag backup nahi hota.

**Pichhle 7 din mein kahin wapas jaana:** `pnpm --filter @hiii/api exec wrangler d1 time-travel restore hiii --timestamp=2026-12-28T10:00:00Z`. Yeh maujooda data ko badal deta hai.

**Backup se restore:** pehle alag database mein try karo:

```sh
pnpm --filter @hiii/api exec wrangler d1 create hiii-test
pnpm --filter @hiii/api exec wrangler d1 execute hiii-test --remote --file ../../.data/processor/backups/FILE.sql
```

**Copyright claim aaye:** sab admins ko mail jaati hai. Admin panel ke Review page par claim padho, game khelkar dekho, phir "Take the game down" ya "Refuse" dabao. Dono taraf mail apne aap jaati hai.

**Kuch gadbad ho:** `pnpm --filter @hiii/api exec wrangler tail hiii-api`

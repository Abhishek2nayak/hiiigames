# hiiigames: Platform Plan

_Version 1, 23 December 2026_

## 0. Abhi kya bana hua hai (28 December 2026)

**28 December ka faisla:** backend bhi Cloudflare par chalega (Workers, D1, R2), Free plan se shuru. Section 5 ka Fastify, Postgres aur Redis wala hissa purana plan hai. Aaj ka setup [DEPLOY.md](DEPLOY.md) mein hai.

Phase 0, 1, aur Phase 2 aur 3 ka bada hissa code mein hai aur local par chalta hai. Kuch cheezein plan se alag bani:

| Plan mein | Abhi |
|---|---|
| Redis + BullMQ | Upload ki line D1 database mein hai. `apps/processor` tumhare computer par ek-ek karke check karta hai |
| PostgreSQL, Fastify | Cloudflare D1 (SQLite) aur Workers, Hono ke saath |
| Password se login | Players ko email ka code ya Google. Team password se sign in karti hai, saath mein authenticator app |
| Admin panel Cloudflare Access ke peeche | Alag app aur alag address (`apps/admin`), role aur two-step sign-in ke saath. Access abhi nahi |
| Admin ke liye passkey | Authenticator app ka code |
| Studio mein team members | Ek studio, ek owner |
| Files R2 mein | Ho gaya. Teen alag private buckets: quarantine, delivery, backups |
| Upload par malware scan aur automatic browser test | Dus automatic checks, Microsoft Defender ya ClamAV, insaan ka review aur isolation. Browser test nahi bana |
| Hosting | Paanch Workers: `hiii-web`, `hiii-studio`, `hiii-admin`, `hiii-api`, `hiii-play` |
| Design | Gali aur train wali theme hata di. Ab glossy, rang-birangi bowling theme: teen "i" teen pins hain. Global audience ke liye |
| Ads aur payouts | Nahi bane. SDK ke ad calls "koi ad nahi" jawab dete hain |

## 1. Hum kya bana rahe hain

Ek web gaming platform jahan player bina download aur bina login ke turant game khele, aur developer apna game upload karke usse kamaye. CrazyGames aur Poki sirf reference hain. Design, brand, code aur launch games hamare apne honge.

Platform ke teen hisse hain:

| Hissa | Kiske liye | Kaam |
|---|---|---|
| **Player site** | Players | Game dhoondhna, khelna, save karna |
| **Developer Studio** | Developers | Upload, test, publish, analytics, earnings |
| **Admin panel** | Hamari team | Review, moderation, featuring, payouts |

### Sabse zaroori faisle

1. **Developer ke games alag domain par chalenge.** Isse kharab game bhi player ke account tak nahi pahunch sakta. Yeh security ki neenv hai, aur baad mein badalna mehenga padega.
2. **Har naya game aur har update review ke baad hi live hoga.**
3. **Players bina account ke khel sakenge. Shuru mein accounts sirf 18+ ke liye honge**, kyunki India ka data law 18 se kam umar walon ke data par parental consent maangta hai (Section 8).
4. **Real money gaming bilkul nahi.** Na betting, na cash prize, na paid-entry tournament.
5. **Developer deal non-exclusive hogi.** Game ka ownership developer ka hi rahega.
6. **Shuruaat chhoti hogi:** 5 apne games aur 15-25 invited developers ke games. Open upload uske baad.

### Version 1 mein kya nahi hoga

Chat, friends, multiplayer servers, in-game purchases, mobile app, automatic payouts, AI recommendations. Inme se har cheez security, legal ya moderation ka kaam badhati hai, aur launch ke liye zaroori nahi hai.

---

## 2. Hum alag kaise honge

Naye platform ke paas traffic nahi hota, isliye developer ko aane ki wajah deni padegi.

| | Poki / CrazyGames | hiiigames |
|---|---|---|
| Exclusivity | Poki ki exclusive deal default 7 saal ki hai [1] | Non-exclusive |
| Revenue | Poki: apne laaye traffic par 100%, Poki ke traffic par 50% [1] | Prastav: 70% developer, 30% platform; developer ke apne link se aaye player par 100% |
| Review | - | Status hamesha dikhega, reject hone par likhit wajah |
| Audience | Global | India-first: saste Android phone, slow network, Hindi + English |

70/30 ek prastav hai. Ise final karne se pehle ad revenue ke asli numbers dekhne honge.

**Ek kadvi sachchai:** launch par traffic kam hoga, to developer ki kamai bhi kam hogi. Pehle 25 developers ko yeh saaf batana hai, aur unhe kuch aur dena hai: featured placement, seedha support, aur khud ki team se feedback.

---

## 3. Player experience

### Pages

- **Home:** upar "Continue playing", phir featured, trending, new aur categories
- **Game page:** bada play area, controls, rating, similar games, developer ka naam, report button
- **Category / tag pages:** Google se aane wale traffic ke liye
- **Search:** typing ke saath results, spelling ki galti bhi samjhe
- **Developer profile:** uske saare games
- **Account (18+):** favourites, history, cloud save

### Marketplace jaisa bharosa

- Har game par developer ka naam aur "Verified developer" badge
- Rating tabhi jab player ne game sach mein khela ho
- "Last updated" date aur "Mobile par chalta hai" label
- Asli play counts. Nakli numbers ya nakli reviews kabhi nahi.

### Design direction

- **Brand idea:** "hiii" ke teen **i** teen bowling pins hain, aur wahi hamare characters hain. Home page par bowling lane hai, tap karne par strike. Yahi loading screen, empty states, badges aur 404 page par dikhen.
- Game thumbnails hi hero hon. UI ka rang kam aur text chhota rahe.
- Kisi doosre platform ka logo, layout, icon ya color system copy nahi karna.
- Mobile par pehle design, phir desktop.
- Keyboard navigation, readable contrast aur reduced-motion support shuru se.

### Speed targets

| Cheez | Target |
|---|---|
| Home page ka main content (LCP), 4G mobile | 2.5 second se kam |
| Play dabane se game shell dikhne tak | 1 second se kam |
| Game ka initial download | 20 MB tak recommended, 50 MB maximum |
| Total game size | 250 MB, 1,500 files tak |

Game size ki limits CrazyGames ke published requirements jaisi hain [2], taaki developer ko apna build dobara na banana pade.

---

## 4. Developer program

### Developer ka safar

1. **Signup:** email verify, 2FA zaroori, developer agreement accept
2. **Game create:** naam, category, controls, thumbnail, age rating
3. **Upload:** ZIP file (HTML5, Unity Web, Godot, Construct, Phaser, GameMaker)
4. **Automatic checks:** size, files, malware, game khulta hai ya nahi
5. **Private preview:** developer apne phone par test kare
6. **Submit:** hamari team review kare
7. **Soft launch:** thode players ko dikhe, data aaye
8. **Full launch:** achha perform kare to home page par jagah
9. **Update:** naya version, wahi checks, ek click mein rollback

### Game ki states

`Draft → Processing → Ready → In review → Approved → Soft launch → Live`

Kabhi bhi: `Changes requested`, `Rejected`, `Suspended`, `Removed by developer`

### Developer bharosa kyun karega

- **IP uska hai:** agreement mein saaf likha ho ki hume sirf game dikhane ka license milta hai
- **Kabhi bhi hata sakta hai:** Studio mein button, email ki zaroorat nahi
- **Review ka waqt public:** target 3 working days, aur asli average page par dikhe
- **Hisaab khula:** plays, ad impressions, revenue aur platform ka hissa, roz ke hisaab se, CSV export ke saath
- **Chori se bachav:** doosri website par game embed nahi hoga, copyright complaint ka process hoga
- **Appeal:** reject ya suspend hone par doosra reviewer dekhega
- **Rules badalne se pehle 30 din ka notice**

### hiiigames SDK

Chhoti JavaScript file. Developer ka code kuch aisa dikhega:

```js
await Hiii.init();
Hiii.gameplayStart();
Hiii.gameplayStop();

await Hiii.ads.interstitial();                 // level ke beech mein
const { rewarded } = await Hiii.ads.rewarded(); // player ki marzi se

await Hiii.storage.set("progress", data);      // guest: local, login: cloud
await Hiii.leaderboard.submit("main", score);  // baad ke phase mein
```

Niyam:

- Ad na mile, tab bhi game rukna nahi chahiye. SDK har haal mein jawab dega.
- Developer apne ads game mein nahi daal sakta. Saare ads platform dikhayega.
- Unity aur Godot ke plugin JavaScript SDK stable hone ke baad.
- Purane SDK version chalte rahenge. Breaking change matlab naya major version.

---

## 5. Technical architecture

```text
Player browser
  │
  ├── hiiigames.com ──────────── React site
  │     │
  │     └── <iframe sandbox> ── <game-id>.<alag-games-domain>
  │                                   │
  │                              Cloudflare Worker + CDN
  │                                   │
  │                              R2: approved game files
  │
  └── api.hiiigames.com ──────── API (Fastify)
                                   ├── PostgreSQL
                                   ├── Redis (cache, queue, rate limit)
                                   └── Event queue → ClickHouse (analytics)

studio.hiiigames.com ── signed upload ── R2: quarantine
                                              │
                                     Isolated scan worker
                                              │
                                   Human review → approved bucket
```

### Technology

| Kaam | Choice | Wajah |
|---|---|---|
| Language | TypeScript har jagah | Ek team, ek language |
| Websites | React + React Router + Vite + Tailwind | SEO aur speed |
| API | Fastify, ek modular app | Shuru mein microservices sirf complexity badhate hain |
| Database | Managed PostgreSQL (Mumbai region) | Transactions, backups, search bhi |
| Cache aur queue | Redis + BullMQ | Aasaan aur proven |
| Game files | Cloudflare R2 + Workers | Bandwidth (egress) free [3] |
| Analytics | Pehle Postgres, volume badhne par ClickHouse | Shuru mein zaroorat nahi |
| Login | Better Auth ya managed provider | Password system khud nahi likhna |
| Errors / logs | Sentry + OpenTelemetry | Problem jaldi pakadna |

### Repository structure

```text
apps/
  web/            player site
  studio/         developer portal
  admin/          internal panel
  api/            backend
  worker/         upload processing jobs
  game-edge/      Cloudflare Worker, games serve karta hai
packages/
  sdk/            developer SDK
  db/             schema aur migrations
  ui/             shared components
  contracts/      API types aur validation
games/            hamare apne games
infra/            infrastructure as code
docs/             developer documentation
```

### Main data

| Table | Kya rakhta hai |
|---|---|
| `users`, `sessions` | Accounts |
| `organizations`, `memberships` | Developer studio aur uske members, roles ke saath |
| `games` | Naam, slug, status, category, age rating |
| `game_versions` | Har upload ka alag record, SHA-256 hash ke saath; kabhi badalta nahi |
| `reviews` | Kisne kab kya faisla liya aur kyun |
| `ratings`, `favourites`, `game_saves` | Player data |
| `play_sessions`, `daily_game_stats` | Analytics |
| `ledger_entries`, `payouts` | Paisa. Entry sirf judti hai, edit ya delete nahi hoti |
| `reports`, `takedowns` | Complaints |
| `audit_logs` | Har admin action |

### Scale kaise hoga

| Stage | Plays / mahina | Setup |
|---|---|---|
| 1 | 1 lakh tak | 1-2 API servers, ek Postgres, CDN |
| 2 | 1 crore tak | API autoscaling, read replica, ClickHouse |
| 3 | Isse upar | Alag search engine, bhaari modules alag service, multi-region |

Har stage par game files CDN se jaati hain, isliye game khelne ka load hamare database par nahi aata. Analytics events queue mein jaate hain. **API band ho jaye tab bhi khula hua game chalna chahiye.**

### Game delivery ka kharcha, ek andaza

Maan lo 500 games, har ek 100 MB, 5 versions, aur mahine ke 10 lakh plays, har play mein 50 files:

- Storage: 250 GB, 10 GB free ke baad 240 × $0.015 = **lagbhag $3.60 / mahina** [3]
- File reads, cache na mile tab bhi: 5 crore, 1 crore free ke baad 4 crore × $0.36 per 10 lakh = **lagbhag $14.40 / mahina** [3]
- Bandwidth: **$0** [3]

Workers requests, database aur servers ka kharcha isse alag hai. Budget final karte waqt current pricing dekhni hogi.

---

## 6. Security

**100% "breach kabhi nahi hoga" ki guarantee koi platform nahi de sakta.** Hamara target hai ki breach mushkil ho, ho bhi to nuksaan chhota rahe, aur turant pakda jaye.

Hamara sabse bada risk alag tarah ka hai: hum anjaan logon ka code apne players ke browser mein chala rahe hain.

### 6.1 Game isolation

- Games ek **poori tarah alag registered domain** par, `hiiigames.com` ke subdomain par nahi
- Har game ka apna subdomain, taaki ek game doosre ka save data na padh sake
- Games domain ko Public Suffix List mein submit karna, taaki games ek doosre ki cookies set na kar saken
- Iframe `sandbox` ke saath: page redirect, popup aur download band
- Camera, microphone, location aur payment permissions band
- Content Security Policy: bahar ka script load nahi hoga; network sirf approved addresses par
- Service workers band, taaki hataya hua game browser mein zinda na rahe
- Game aur site ke beech message sirf SDK se, sender ki jaanch aur schema validation ke saath
- Game ko player ka session, email ya asli user ID kabhi nahi milega. Sirf us game ke liye bani alag ID aur chhoti avadhi ka token.

### 6.2 Upload pipeline

1. File seedha **quarantine** bucket mein, chhoti avadhi wale signed URL se
2. ZIP ki jaanch: bahar nikalne wale paths, symlinks, ZIP bomb, file count, allowed file types
3. Malware scan, crypto miner aur obfuscated code ke patterns
4. Game ko isolated container mein kholna: screenshots, errors, network calls record. Us container ke paas koi secret nahi aur internal network ka access nahi.
5. Insaan ka review
6. **Jis file ka hash approve hua, wahi file publish hogi**

Automatic scan sab kuch nahi pakadta. Isliye isolation aur human review dono zaroori hain.

### 6.3 Emergency switch

Admin ek button se game band kare aur 2 minute ke andar sab jagah band ho jaye. Har mahine iska test hoga.

### 6.4 Accounts aur API

- Developers ke liye 2FA zaroori, admins ke liye passkey ya hardware key
- Secure, HttpOnly session cookies, aur CSRF protection
- Har API request par ownership check: "kya yeh game sach mein iska hai?" Iske automated tests honge.
- Login, upload, rating aur report par rate limit; signup par Turnstile
- Admin panel alag address par, Cloudflare Access ke peeche
- Payout bank details badalne par dobara login, email alert aur 72 ghante ka hold

### 6.5 Operations

- Secrets repo mein kabhi nahi; secret manager mein
- Dependency, secret aur code scanning har pull request par
- Roz ka backup aur har teen mahine mein restore ka asli test
- Incident plan: kaun kya karega, kise batana hai
- Public launch se pehle bahar ki team se penetration test
- `security.txt` aur vulnerability report karne ka process

### 6.6 Fraud

- Nakli plays aur ad clicks pakadna: bot traffic, ek hi jagah se bahut plays, ajeeb patterns
- Shak wali earnings payout se pehle hold par, developer ko wajah ke saath
- Browser se aaya score badla ja sakta hai, isliye leaderboard par kabhi cash ya keemti prize nahi

---

## 7. Kamai

- **Interstitial ads:** level ke beech mein, gameplay ke dauran nahi
- **Rewarded ads:** player khud chune, har baar alag se
- **Display ads:** game page par, play area se door

Google ka H5 Games Ads product iske liye bana hai, lekin application aur approval lagta hai, aur approval ki guarantee nahi hai [4]. Isliye SDK mein ad provider badalne layak rahega, aur launch plan ads par nirbhar nahi hoga.

**Payout:** shuru mein mahine mein ek baar, insaan ke approval ke saath. Automatic payout tab jab 3 mahine ka hisaab ad network ki report se bilkul mile. KYC provider se karwana, documents khud store nahi karna. TDS, GST aur videshi developers ke payment par CA se salah zaroori hai.

---

## 8. Legal (India)

Yeh legal advice nahi hai. Launch se pehle technology lawyer se confirm karna hai.

| Vishay | Kya pata chala | Hamara faisla |
|---|---|---|
| **DPDP Act aur Rules 2025** | 18 se kam par verifiable parental consent; bachchon par tracking aur targeted ads par rok. Mukhya niyam mid-May 2027 se lagu [5] | Guest play, kam se kam data, 18+ accounts, sirf contextual ads |
| **Online Gaming Act 2025 aur Rules 2026** | Rules 1 May 2026 se lagu; online money games par rok; e-sports ko registration chahiye [6] | Real money feature nahi; e-sports nahi. Hamare jaise free games par kya lagu hai, lawyer se poochhna |
| **Dusre desh** | US (COPPA) aur Europe (GDPR) mein bachchon aur data ke alag niyam | Wahan promote karne se pehle alag review |

"18+ account" sirf ek checkbox se poora nahi hota. Bachche is site par aayenge hi, isliye guest mode ko shuru se bachchon ke liye safe maan kar banana hai.

**Zaroori documents:** Terms, Privacy Policy, Developer Agreement, Content Policy, Copyright / Takedown Policy, Grievance Officer ki jaankari.

**Content policy mein mana:** gambling, sexual content, hate, asli khoon-kharaba, chori ke assets, doosre brands ke characters, data collection.

---

## 9. Hamare apne launch games

Paanch chhote games, jo SDK aur platform ka asli test bhi karenge:

| Game | Type | Kya test karega |
|---|---|---|
| **Teen Dot** | Ek-tap reflex game, brand characters ke saath | Fast loading, mobile touch |
| **Gali Rush** | Indian gali mein runner | Interstitial aur rewarded ads |
| **Block Mela** | Block puzzle | Lambi session, save |
| **Shabd** | Roz ka word puzzle, Hindi + English | Roz wapas aana, localization |
| **Chai Tapri** | Chhota shop management game | Bada save data, cloud save |

Naam working titles hain. Final karne se pehle trademark search karna hai. Pehle "Teen Dot" banega, kyunki wahi upload se play tak ka poora raasta test karega.

---

## 10. Kaam ka order

Har phase tabhi khatam mana jayega jab uski exit condition poori ho. Team size tay nahi hai, isliye yahan dates nahi hain.

### Phase 0: Foundation
- Domains, trademark check, lawyer se pehli baat
- Monorepo, CI, staging aur production, secrets, monitoring
- Brand aur design system, main screens ka prototype
- **Exit:** ek khaali page staging par automatically deploy ho; 5 logon ne prototype try kiya ho

### Phase 1: Game chalana
- Alag games domain, sandbox, CDN, SDK ka pehla version
- Home, game page, category, search, mobile layout
- "Teen Dot" live staging par
- **Exit:** ek jaan-boojhkar banaya gaya "malicious" test game player site ka data na padh sake, page redirect na kar sake

### Phase 2: Developer Studio
- Signup, 2FA, upload pipeline, preview, versions, rollback
- Admin review, emergency switch, audit log
- SDK documentation aur sample game
- **Exit:** bahar ka ek developer bina hamari madad ke upload se approval tak pahunche; game 2 minute mein band ho

### Phase 3: Player accounts aur analytics
- 18+ accounts, favourites, history, cloud save, ratings
- Developer dashboard: plays, session time, retention, errors
- Baaki launch games
- **Exit:** dashboard ke numbers raw events se mil jayen; account delete karne par data sach mein hate

### Phase 4: Closed beta
- 15-25 invited developers
- Load test, penetration test, backup restore test, legal documents final
- **Exit:** koi critical ya high security issue khula na ho; load test expected traffic ke 5 guna par paas ho

### Phase 5: Public launch
- Player site public, developer application form open
- SEO, sitemap, social sharing, Search Console
- **Exit:** 30 din tak 99.9% uptime; review target time mein ho raha ho

### Phase 6: Kamai aur growth
- Ads, ledger, manual payouts, fraud checks
- Uske baad: leaderboards, achievements, Unity / Godot plugins, installable web app, aur bhasha
- **Exit:** 3 lagataar payout cycles bina hisaab ki galti ke

**Ad approval, legal review aur trademark ka waqt hamare haath mein nahi hai. Teeno Phase 0 mein hi shuru karne hain.** Ad network live site dekhna chahe, to application Phase 5 mein jayegi.

---

## 11. Promotion

**Developers ke liye:** itch.io aur game jam communities, Indian game dev Discords, colleges; apna "hiii Jam"; pehle 25 ko "Founding Developer" badge aur seedha support.

**Players ke liye:** games ke chhote gameplay clips (Shorts / Reels), har game ka SEO page, WhatsApp par share hone wale result cards, roz ka puzzle.

Bade paid ads tab tak nahi, jab tak players khud wapas nahi aa rahe.

### Kya measure karna hai

| Number | Kyun |
|---|---|
| Play click → gameplay start % | Loading aur technical quality |
| Har player ke average games | Discovery kaam kar rahi hai ya nahi |
| Agle din aur 7 din baad wapsi | Asli pasand |
| Upload → live ka waqt | Developer experience |
| Doosra game daalne wale developers % | Bharosa |

Pehle beta se baseline lena hai, phir targets tay karne hain.

---

## 12. Bade risks

| Risk | Bachav |
|---|---|
| Players nahi to developers nahi, aur ulta | Apne games + invited developers se shuruaat, SEO aur short video |
| Kharab game review se nikal jaye | Isolation, emergency switch, report button |
| Ad approval na mile | Alag provider ka option, direct sponsorship, kam fixed kharcha |
| Bachchon ke data ka mamla | Guest mode, kam data, lawyer review |
| Chori kiye hue games | Developer verification, takedown process, baar-baar karne wale par ban |
| Review ka kaam badh jaye | Automatic checks, shuru mein invite-only |

---

## 13. Aapko kya tay karna hai

| # | Sawaal | Meri salah |
|---|---|---|
| 1 | Pehla market: India ya global? | India-first, site English + Hindi |
| 2 | Revenue share? | 70 / 30, developer ke apne traffic par 100% |
| 3 | Accounts 18+ hi rakhen? | Haan, parental consent system baad mein |
| 4 | Team mein kaun-kaun hai aur monthly budget kitna? | Iske bina dates tay nahi ho sakti |
| 5 | Company registered hai? | Developer agreement aur payouts ke liye chahiye |

Inme se kisi ka jawab Phase 0 ke technical kaam ko nahi rokta.

**Pehla kadam:** monorepo setup, alag games domain ka test, aur "Teen Dot" ko sandbox mein chalana. Isse sabse bada technical risk sabse pehle clear hoga.

---

## Sources

Search results se dekhe gaye hain. Legal aur pricing ki baaten launch se pehle original page par dobara check karni hain.

1. [Poki: deals](https://sdk.poki.com/deals.html) aur [Poki for Developers](https://sdk.poki.com/). Ek third-party source exclusivity 5 saal batata hai.
2. [CrazyGames: technical requirements](https://docs.crazygames.com/requirements/technical/). 250 MB ki limit unke SDK ke saath hai; SDK ke bina 50 MB.
3. [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/)
4. [Google Ad Placement API: signup](https://developers.google.com/ad-placement/docs/signup) aur [rewarded ads policy](https://support.google.com/publisherpolicies/answer/11975916)
5. [DPDP Rules 2025 overview, Legal500](https://www.legal500.com/intelligence/india/privacy/a-closer-look-at-the-dpdp-rules-2025) aur [May 2027 deadline, BestMediaInfo](https://bestmediainfo.com/mediainfo/mediainfo-digital/dpdp-rules-targeted-ads-children-under-18-may-2027-brands-12916938)
6. [Online Gaming Rules 2026, PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2254606) aur [SCC Online summary](https://www.scconline.com/blog/post/2026/04/25/promotion-and-regulation-of-online-gaming-rules-2026-key-highlights/)

Jin baaton par source number nahi hai, woh hamare design faisle, targets ya prastav hain.

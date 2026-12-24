# Asset prompts: bowling theme

hi**iii**games ke teen "i" ab **teen bowling pins** hain: coral, yellow aur sky blue. Har picture ka poora prompt neeche hai. Copy karo, picture banao, aur diye gaye naam se save karo. Code mein kuch badalna nahi hai.

Kul 29 pictures hain. **Pehle sirf Step 1 ki 4 banao** aur mujhe dikhao. Woh sahi lagein, tab baaki.

## Kaise karna hai

1. **`pin-sun` sabse pehle banao.** Pasand aane par use baaki sab pictures mein reference image ki tarah do, taaki pins har jagah ek jaise dikhen.
2. File yahan save karo: `apps/web/public/assets/`. Game covers yahan: `apps/web/public/assets/covers/`.
3. Naam bilkul wahi rakho, jaise `pin-sun.png`. PNG, WebP, JPG aur AVIF chalte hain.
4. Phir `pnpm pictures` chalao. Yeh pictures ko chhoti WebP files bana deta hai aur badi originals ko `design/originals/` mein rakh deta hai. Woh folder GitHub par nahi jaata, uski ek copy kahin aur bhi rakho.
5. Local par page refresh karo. Online site par dobara build karna padega.

Jo picture nahi hogi, uski jagah abhi wali drawing dikhti rahegi.

- **Transparent background:** Step 4 ke alawa har picture transparent PNG chahiye. Tool transparent na de to safed background par banao aur background remove kar do.
- **Size:** likhe hue se badi picture chalegi, par ek file 1 MB se kam rakho.
- **Likhawat mat banwao.** Site apna text khud likhti hai.

## Step 1: teen pins aur ball

Home page ki sabse badi cheez. Ball lane par ludhakti hai aur pins girte hain, isliye **chaaron alag alag pictures** chahiye. Lane code se banti hai, use mat banana. Chaaron files aane ke baad hi yeh home page par dikhengi.


### `pin-sun.png`

Beech wala pin. **Ise sabse pehle banao.** Size: 1000 x 1000.

```text
One friendly bowling pin character, shaped like a real bowling pin: round head, narrow neck with two white stripes, wide rounded belly, flat bottom. The whole pin is sunny yellow #FFC21A except for the white stripes. The face is on the belly, with short round arms and tiny navy shoes. It wears navy sunglasses, smiles with an open mouth and raises both arms in the air. It stands upright, seen straight from the front, whole body visible from head to shoes, the shoes close to the bottom edge of the picture. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `pin-coral.png`

Left wala pin. `pin-sun` ko reference do. Size: 1000 x 1000.

```text
One friendly bowling pin character, shaped like a real bowling pin: round head, narrow neck with two white stripes, wide rounded belly, flat bottom. The whole pin is coral #FF5A2B except for the white stripes. The face is on the belly, with short round arms and tiny navy shoes. It has big happy eyes and an open smile, and waves with both arms up. It stands upright, seen straight from the front, whole body visible from head to shoes, the shoes close to the bottom edge of the picture. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `pin-sky.png`

Right wala pin. `pin-sun` ko reference do. Size: 1000 x 1000.

```text
One friendly bowling pin character, shaped like a real bowling pin: round head, narrow neck with two white stripes, wide rounded belly, flat bottom. The whole pin is sky blue #12B5E5 except for the white stripes. The face is on the belly, with short round arms and tiny navy shoes. It has round surprised eyes and a small round open mouth, and raises both arms. It stands upright, seen straight from the front, whole body visible from head to shoes, the shoes close to the bottom edge of the picture. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `ball.png`

Bowling ball. Yeh ghoomti hai, isliye bilkul gol ho aur neeche shadow na ho. Size: 800 x 800.

```text
One glossy royal blue bowling ball with three navy finger holes near the top, a perfect circle seen straight from the front, filling almost the whole picture, with no shadow under it. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

## Step 2: main pictures

### `welcome.png`

Sign in aur sign up form ke upar. Studio ki copy `pnpm pictures` khud banata hai. Size: 1200 x 700.

```text
Three friendly bowling pin characters, each shaped like a real bowling pin: round head, narrow neck with two white stripes, wide rounded belly, flat bottom. The face is on the belly, with short round arms and tiny navy shoes. The left pin is coral with big happy eyes, the middle pin is sunny yellow and slightly taller with navy sunglasses, the right pin is sky blue with round surprised eyes. They stand close together facing the viewer and wave. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `lost.png`

"Page not found". Ball gutter mein chali gayi. Size: 1200 x 800.

```text
Three friendly bowling pin characters, each shaped like a real bowling pin: round head, narrow neck with two white stripes, wide rounded belly, flat bottom. The face is on the belly, with short round arms and tiny navy shoes. The left pin is coral with big happy eyes, the middle pin is sunny yellow and slightly taller with navy sunglasses, the right pin is sky blue with round surprised eyes. They stand on a short piece of a light wooden bowling lane and look down, puzzled, at a glossy royal blue bowling ball with three navy finger holes that has rolled into the royal blue gutter beside them. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `empty.png`

Jahan abhi koi game nahi hai. Size: 800 x 800.

```text
One sky blue bowling pin character, shaped like a real bowling pin: round head, narrow neck with two white stripes, wide rounded belly, flat bottom, with closed sleepy eyes on its belly, lying on its side asleep and hugging a small royal blue bowling ball like a pillow. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `developers.png`

Developer section. Size: 1200 x 1200.

```text
An open sunny yellow delivery box with a large white upward arrow on its front. A coral bowling pin with two white neck stripes and a glossy royal blue bowling ball with three navy finger holes jump out of the top. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `trophy.png`

"Most played" heading ke paas. Size: 800 x 800.

```text
A chunky gold trophy cup with two round handles and a royal blue base. A white bowling pin shape stands out in relief on the front. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `promise-ads.png`

"No ad before you play". Size: 800 x 800.

```text
A thick glossy lime green shield with a large white bowling pin shape in relief on it. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `promise-saves.png`

"Your progress comes along". Size: 800 x 800.

```text
A round-cornered bowling bag, royal blue on top and sunny yellow below, with a navy handle, white stitching and a white round patch showing a coral bowling pin. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `promise-speed.png`

"Know before you load". Size: 800 x 800.

```text
A round coral stopwatch with a white dial without numbers, navy hands and a royal blue button on top. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

## Step 3: category icons

Aath icons ek hi set lagne chahiye. Ho sake to ek hi baithak mein banao. Yeh chhote dikhte hain, isliye shape simple rahe.

### `cat-action.png`

Action category. Size: 800 x 800.

```text
A glossy royal blue bowling ball with three navy finger holes racing forward with a thick toy flame trail in yellow and coral behind it. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `cat-arcade.png`

Arcade category. Size: 800 x 800.

```text
An arcade joystick on a royal blue base with one lime button. The ball on top of the white stick is a coral bowling ball with three navy finger holes. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `cat-puzzle.png`

Puzzle category. Size: 800 x 800.

```text
A bowling pin built from three interlocking jigsaw pieces: pink head, sky blue middle, lime bottom, with thin white gaps between them. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `cat-word.png`

Word category. Size: 800 x 800.

```text
A coral bowling pin with two white neck stripes standing next to a fat yellow pencil of the same height with a pink eraser. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `cat-sports.png`

Sports category. Size: 800 x 800.

```text
Three white bowling pins with coral neck stripes standing close together, and a glossy royal blue bowling ball with three navy finger holes right in front of them. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `cat-strategy.png`

Strategy category. Size: 800 x 800.

```text
A royal blue bowling pin with two white neck stripes wearing a chunky gold crown, like a chess king. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `cat-racing.png`

Racing category. Size: 800 x 800.

```text
A small round coral toy race car with big navy wheels, seen from the front left. A sky blue bowling pin with two white neck stripes sits in it as the driver. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

### `cat-casual.png`

Casual category. Size: 800 x 800.

```text
A sunny yellow bowling pin with two white neck stripes and one small arm, holding a shiny coral balloon on a short string. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character. Everything centred and fully in frame, nothing else in the picture, with a small margin, on a fully transparent background.
```

## Step 4: share picture aur game covers

Yeh poori pictures hain, transparent nahi.

### `share.png`

WhatsApp ya X par link bhejne par yeh dikhegi. Size: 1200 x 630.

```text
Three friendly bowling pin characters, each shaped like a real bowling pin: round head, narrow neck with two white stripes, wide rounded belly, flat bottom. The face is on the belly, with short round arms and tiny navy shoes. The left pin is coral with big happy eyes, the middle pin is sunny yellow and slightly taller with navy sunglasses, the right pin is sky blue with round surprised eyes. They cheer on the right two thirds of a wide banner, standing on a light wooden bowling lane while a glossy royal blue bowling ball with three navy finger holes rolls toward them. The background is sky blue #4FD2F5 with lighter sun rays spreading from behind them. The left third stays empty and calm. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character.
```

**Game covers** game ko dikhate hain, isliye inme bowling nahi hai. Yeh abhi ke 8 games ke hain. Final games tum baad mein chunoge, isliye inhe sabse aakhir mein banana, ya abhi chhod do. Kinaron ke paas kuch zaroori mat rakhna, phone par thoda kat sakta hai.

### `covers/lane-rush.png`

Lane Rush. Size: 1200 x 900.

```text
A cheerful runner in a yellow vest jumps over a coral barrier on a three-lane city street, gold coins floating ahead, seen from behind and slightly above. The scene fills the whole 4:3 frame, with one clear focus in the middle. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character.
```

### `covers/tea-stop.png`

Tea Stop. Size: 1200 x 900.

```text
A small street café counter with a red and white striped awning, a shiny steel kettle pouring tea into a row of glass cups, steam curling up. The scene fills the whole 4:3 frame, with one clear focus in the middle. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character.
```

### `covers/kite-fight.png`

Kite Fight. Size: 1200 x 900.

```text
Three diamond kites, yellow, pink and blue, twist around each other high above city rooftops in a warm orange sunset sky. The scene fills the whole 4:3 frame, with one clear focus in the middle. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character.
```

### `covers/block-party.png`

Block Party. Size: 1200 x 900.

```text
Glossy colour blocks fall into place and complete a row that bursts into confetti, deep blue background. The scene fills the whole 4:3 frame, with one clear focus in the middle. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character.
```

### `covers/five-letters.png`

Five Letters. Size: 1200 x 900.

```text
Five blank glossy tiles in lime, yellow and white bounce in a row above a navy table, with a pencil beside them. The scene fills the whole 4:3 frame, with one clear focus in the middle. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character.
```

### `covers/snake-snack.png`

Snake Snack. Size: 1200 x 900.

```text
A cute round lime green toy snake curls around a green checkered board and reaches for a golden cookie. The scene fills the whole 4:3 frame, with one clear focus in the middle. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character.
```

### `covers/three-dots.png`

Three Dots. Size: 1200 x 900.

```text
Three pill-shaped toy characters, coral, yellow and lime, each bouncing a ball of its own colour above its head, navy background. The scene fills the whole 4:3 frame, with one clear focus in the middle. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character.
```

### `covers/carrom.png`

Carrom. Size: 1200 x 900.

```text
A square wooden carrom board seen from above at an angle, black and cream discs around one red disc, and a blue striker sliding toward them with a motion trail. The scene fills the whole 4:3 frame, with one clear focus in the middle. Glossy 3D vinyl toy render, like a collectible figure from a mobile game campaign. Smooth rounded shapes, thick soft plastic, bright white highlights on the upper left, soft studio light. Saturated candy colours only from this set: coral #FF5A2B, sunny yellow #FFC21A, sky blue #12B5E5, lime #A4E32A, pink #FF4D8D, royal blue #2355DD, navy #10225A for small dark details, white. No purple, no violet, no neon glow. No text, no letters, no numbers, no logo, no watermark, no brand or existing character.
```

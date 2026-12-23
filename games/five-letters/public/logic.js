export const WORDS = "train water light music beach paper mango spice river cloud plant chair table house phone bread sugar lemon onion peach grape melon tiger horse zebra eagle snake sheep mouse camel dance smile laugh dream sleep night month clock watch glass spoon knife plate stove clean fresh sweet salty bitter green black white brown stone metal steel brick tower bridge field grass storm sunny rainy windy snowy ocean coast shore north south world earth space globe honey cream toast pasta salad onion juice apple berry olive wheat flour pearl crown queen royal guard judge court story novel write learn teach class board chalk pilot nurse actor paint brush color frame photo radio video drama piano drums flute voice sound quiet noise speak shout happy proud brave smart quick early later today never above below under front right start begin finish reach climb throw catch score match sport medal prize lucky magic trick puppy kitty chick goose shirt dress scarf boots shoes heart brain blood mouth tooth thumb elbow ankle"
  .split(" ").filter((w, i, all) => w.length === 5 && all.indexOf(w) === i);

/** Same word for everyone on the same local calendar day. */
export function wordOfDay(date) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  // 67 shares no factor with the list length, so every word comes up before one repeats.
  return { day, word: WORDS[(day * 67) % WORDS.length] };
}

/** "hit", "near" or "miss" per letter. A repeated letter is only marked as often as it occurs. */
export function check(guess, word) {
  const result = Array(5).fill("miss");
  const left = {};
  for (let i = 0; i < 5; i++) {
    if (guess[i] === word[i]) result[i] = "hit";
    else left[word[i]] = (left[word[i]] ?? 0) + 1;
  }
  for (let i = 0; i < 5; i++) {
    if (result[i] !== "hit" && left[guess[i]]) { result[i] = "near"; left[guess[i]]--; }
  }
  return result;
}

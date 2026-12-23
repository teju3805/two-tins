export type GameId = "ttt" | "c4" | "rps" | "wyr" | "know" | "likely" | "tod" | "imposter" | "draw" | "wrong" | "emoji" | "story" | "match" | "wheel" | "brain" | "scramble" | "trivia" | "maths" | "photo" | "pairs" | "meme" | "lane" | "film";
export type Cat = "Quick play" | "Know your people" | "Chaos" | "Just us" | "Brain";
export type Game = { id: GameId; name: string; cat: Cat; min: number; max: number; line: string; how: string[] };
export const GAMES: Game[] = [
  { id: "ttt", name: "Tic Tac Toe", cat: "Quick play", min: 2, max: 10, line: "Three in a row. Winner stays on.", how: ["Two people play, everyone else watches.", "Take turns placing your mark.", "If others are waiting, the loser swaps out."] },
  { id: "c4", name: "Connect Four", cat: "Quick play", min: 2, max: 10, line: "Drop discs, line up four.", how: ["Tap a column to drop your disc.", "Four in a line wins, in any direction.", "If others are waiting, the loser swaps out."] },
  { id: "rps", name: "Rock Paper Scissors", cat: "Quick play", min: 2, max: 10, line: "First to three.", how: ["Both pick in secret.", "Picks are shown together.", "First to three wins the match."] },
  { id: "wyr", name: "Would You Rather", cat: "Know your people", min: 2, max: 10, line: "Two bad options. Defend yours.", how: ["Everyone picks in secret.", "Answers appear once all are in, or time runs out.", "Then argue about it."] },
  { id: "know", name: "Know Me", cat: "Know your people", min: 2, max: 10, line: "One answers, the rest guess.", how: ["Each round is about one person, who answers honestly.", "Everyone else guesses their answer.", "A right guess is worth a point."] },
  { id: "likely", name: "Most Likely To", cat: "Know your people", min: 3, max: 10, line: "Vote on each other. Kindly.", how: ["Read the prompt and vote for someone.", "Votes stay secret until all are in.", "The most voted person gets to explain themselves."] },
  { id: "tod", name: "Truth or Dare", cat: "Know your people", min: 2, max: 10, line: "Skip anything you like.", how: ["When it's your turn, choose truth or dare.", "Done it? Take a point.", "Skipping is always fine and costs nothing."] },
  { id: "imposter", name: "Imposter", cat: "Chaos", min: 3, max: 10, line: "Everyone knows the word but one.", how: ["Take turns giving a one-word clue.", "The imposter only knows the category and has to bluff.", "Vote for who you think it is."] },
  { id: "draw", name: "Bad Drawings", cat: "Chaos", min: 2, max: 10, line: "Ninety seconds, no art degree.", how: ["The artist picks a word and draws it.", "Everyone else types guesses.", "Faster guesses score more."] },
  { id: "wrong", name: "Wrong Answers Only", cat: "Chaos", min: 3, max: 10, line: "The worst answer wins.", how: ["Everyone writes the silliest wrong answer.", "Answers are shown without names.", "Vote for your favourite."] },
  { id: "meme", name: "Meme Battle", cat: "Chaos", min: 3, max: 10, line: "One picture, many bad captions.", how: ["Everyone captions the same picture.", "Captions are shown without names.", "Vote for the funniest."] },
  { id: "emoji", name: "Emoji Decoder", cat: "Chaos", min: 2, max: 10, line: "Say what you see.", how: ["Work out the phrase, film or person.", "First right answer takes the round."] },
  { id: "story", name: "One Word Story", cat: "Chaos", min: 2, max: 10, line: "A tale, one word each.", how: ["Add one word when it's your turn.", "End it whenever it feels finished.", "Copy it to keep it."] },
  { id: "brain", name: "Same Brain", cat: "Just us", min: 2, max: 2, line: "Keep going until you say the same word.", how: ["Both say any word.", "Then find the word between your two.", "Repeat until you match."] },
  { id: "match", name: "Match My Answer", cat: "Just us", min: 2, max: 10, line: "Think alike, score together.", how: ["Everyone answers the same question.", "You score for each person who picked what you picked."] },
  { id: "lane", name: "Memory Lane", cat: "Just us", min: 2, max: 10, line: "Where was this? What happened?", how: ["Take turns sharing a photo and writing its real story.", "Everyone else guesses where, when or what.", "Whoever shared it decides who got it right."] },
  { id: "wheel", name: "Date Night Wheel", cat: "Just us", min: 2, max: 10, line: "Can't decide? Spin.", how: ["Anyone can spin.", "Do what it says. Those are the rules."] },
  { id: "trivia", name: "Trivia Battle", cat: "Brain", min: 2, max: 10, line: "Ten quick questions.", how: ["Pick the right answer before time runs out.", "One point each."] },
  { id: "scramble", name: "Word Scramble", cat: "Brain", min: 2, max: 10, line: "Untangle it first.", how: ["Rearrange the letters into a word.", "First right answer takes the round."] },
  { id: "pairs", name: "Memory Match", cat: "Brain", min: 2, max: 10, line: "Find two the same.", how: ["Turn over two cards on your go.", "A match is a point and another go.", "Most pairs wins."] },
  { id: "film", name: "Badly Described Films", cat: "Brain", min: 2, max: 10, line: "Technically accurate plots.", how: ["Read the terrible summary and name the film.", "First right answer takes the round."] },
  { id: "maths", name: "Speed Maths", cat: "Brain", min: 2, max: 10, line: "Small sums, big panic.", how: ["Solve the sum and type the answer.", "First right answer takes the round."] },
];
export const CATS: Cat[] = ["Quick play", "Know your people", "Chaos", "Just us", "Brain"];
/** Games that reach an ending by themselves, so they can be part of a Game Night. */
export const NIGHT: GameId[] = ["rps", "wyr", "know", "likely", "imposter", "draw", "wrong", "meme", "emoji", "match", "trivia", "scramble", "pairs", "film", "maths"];
export const gameOf = (id: string) => GAMES.find((g) => g.id === id);

/** Roughly how long a round of each game takes, in minutes. */
export const MINS: Record<string, number> = { ttt: 2, c4: 4, rps: 2, wyr: 5, know: 6, likely: 5, tod: 10, imposter: 6, draw: 8, wrong: 6, meme: 7, emoji: 5, story: 5, brain: 4, match: 5, lane: 10, wheel: 1, trivia: 5, scramble: 4, pairs: 5, film: 5, maths: 3 };

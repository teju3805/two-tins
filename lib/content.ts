export type Pack = "friends" | "couples";
export type Q = { q: string; o: string[]; p?: Pack };

// {n} becomes the name of the person the question is about.
export const KNOW: Q[] = [
  { q: "What does {n} order at 1am?", o: ["Instant noodles", "Something sweet", "A full meal", "Just water, asleep by 11"] },
  { q: "{n} gets a surprise day off. What happens?", o: ["Sleeps through it", "Makes a plan with people", "Cleans everything", "Scrolls until dinner"] },
  { q: "What annoys {n} the most?", o: ["Being late", "Loud chewing", "Slow replies", "Being told to calm down"] },
  { q: "{n} finds money on the road. Then what?", o: ["Looks for the owner", "Buys snacks", "Donates it", "Pockets it and tells nobody"] },
  { q: "Which superpower would {n} pick?", o: ["Teleporting", "Reading minds", "Flying", "Pausing time"] },
  { q: "How does {n} handle a scary film?", o: ["Hides behind a hand", "Laughs at it", "Refuses to watch", "Fine now, awake at 3am"] },
  { q: "What is {n} like in the morning?", o: ["Cheerful, sadly", "Silent for an hour", "Five alarms deep", "Fine after tea or coffee"] },
  { q: "What would {n} save first in a fire?", o: ["Phone", "Photos", "A favourite piece of clothing", "Food"] },
  { q: "{n} is losing an argument. What next?", o: ["Goes quiet", "Brings up 2019", "Admits it", "Makes a joke"] },
  { q: "Where would {n} go tomorrow if it were free?", o: ["Mountains", "Beach", "A huge city", "Home"] },
  { q: "What is {n}'s job on a group trip?", o: ["The planner", "The photographer", "The one who is lost", "The one asking about food"] },
  { q: "What would {n} do with one million rupees?", o: ["Save it, boringly", "Travel", "Spoil family and friends", "Gone in a week"] },
  { q: "What is {n}'s biggest fear?", o: ["Bugs", "Public speaking", "Being forgotten", "Phone at 1%"] },
  { q: "What is {n} secretly proud of?", o: ["Cooking", "Memory for tiny things", "Giving advice", "Being funny"] },
  { q: "Which school kid was {n}?", o: ["Front bench", "Back bench", "Always at the canteen", "Absent"], p: "friends" },
  { q: "{n} is asked to keep a secret. How long does it last?", o: ["Forever", "A week", "Until dinner", "Already told someone"], p: "friends" },
  { q: "What would get {n} arrested?", o: ["Stealing a dog", "Arguing with police", "A dare", "Something you suggested"], p: "friends" },
  { q: "What is {n}'s most used excuse?", o: ["\"On my way\"", "\"Phone was on silent\"", "\"I'm not feeling well\"", "\"I forgot\""], p: "friends" },
  { q: "What would {n} be famous for?", o: ["A cooking show", "Bad singing", "A strange invention", "One viral meme"], p: "friends" },
  { q: "What does {n} say when lost?", o: ["\"I know a shortcut\"", "\"Let's ask someone\"", "\"This is your fault\"", "Nothing, walks faster"], p: "friends" },
  { q: "What did {n} notice about you first?", o: ["Smile", "Voice", "Sense of humour", "Eyes"], p: "couples" },
  { q: "What does {n} miss most when you're apart?", o: ["Hugs", "Eating together", "Just sitting around", "Annoying you in person"], p: "couples" },
  { q: "What is {n}'s idea of a perfect date?", o: ["Long walk", "Cooking at home", "Fancy dinner", "Film and a blanket"], p: "couples" },
  { q: "How does {n} say sorry?", o: ["Says it straight", "Sends food", "Acts extra sweet", "Waits for you to go first"], p: "couples" },
  { q: "The first thing {n} will do when you next meet?", o: ["Run at you", "Cry a little", "Ask what's for dinner", "Pretend to be calm"], p: "couples" },
  { q: "Which goodnight does {n} like best?", o: ["A long call", "A voice note", "One sweet text", "Falling asleep on call"], p: "couples" },
  { q: "Which gift would {n} keep forever?", o: ["A handwritten letter", "Your hoodie", "A photo album", "Something you made"], p: "couples" },
];

export const WYR: [string, string][] = [
  ["Only whisper for a week", "Only shout for a week"], ["Fight one horse-sized duck", "Fight a hundred duck-sized horses"], ["Always be 10 minutes late", "Always be 2 hours early"],
  ["Lose all your photos", "Lose all your chats"], ["Live by the sea", "Live in the mountains"], ["Never eat rice again", "Never eat bread again"], ["Know how you die", "Know when you die"],
  ["Have a personal chef", "Have a personal driver"], ["Read everyone's mind", "Have everyone read yours"], ["Travel to the past", "Travel to the future"], ["Give up music", "Give up films"],
  ["Be famous and broke", "Be rich and unknown"], ["Redo your school years", "Skip ahead five years"], ["Sing everything you say", "Dance everywhere you go"], ["Tell your best friend a hard truth", "Keep quiet and keep the peace"],
  ["Have one friend for life", "Make a new friend every year"], ["Only eat street food", "Only eat home food"], ["Live without a phone for a month", "Live without friends for a month"], ["Teleport, but arrive with no shoes", "Fly, but only at walking speed"],
  ["Have a pause button for life", "Have a rewind button for life"], ["Get a text from your future self", "Send one to your past self"], ["Explore space", "Explore the deep sea"],
];
export const LIKELY = ["get lost while travelling", "become famous by accident", "take three days to reply", "survive a zombie apocalypse", "cry at an advert", "fall asleep in the middle of a call", "spend a whole salary in one day", "adopt six cats", "laugh at the worst possible moment", "forget their own birthday", "start a business from one bad idea", "eat your food without asking", "win a reality show", "text the wrong person", "become a teacher", "move to another country without telling anyone", "be late to their own wedding", "talk their way out of a fine"];
export const MATCH: Q[] = [
  { q: "Pick a snack for the road.", o: ["Chips", "Chocolate", "Fruit", "Something fried"] }, { q: "The best season?", o: ["Summer", "Monsoon", "Autumn", "Winter"] }, { q: "It's raining. You...", o: ["Go out in it", "Make tea", "Sleep", "Complain"] },
  { q: "Best way to spend a Sunday?", o: ["In bed", "Out all day", "Cooking", "Watching something"] }, { q: "Pick a pet.", o: ["Dog", "Cat", "Bird", "Absolutely not"] }, { q: "Pick a time to be awake.", o: ["Sunrise", "Noon", "Sunset", "2am"] },
  { q: "The house needs one thing.", o: ["More plants", "Better lights", "A bigger bed", "A games corner"] }, { q: "Window or aisle?", o: ["Window", "Aisle", "Middle, I'm brave", "I'll drive"] }, { q: "How spicy?", o: ["None", "A little", "A lot", "Make me cry"] },
  { q: "Pick a colour for the walls.", o: ["Green", "Blue", "White", "Yellow"] }, { q: "One app stays. Which?", o: ["Messages", "Maps", "Camera", "Music"] }, { q: "Pick a first stop on holiday.", o: ["Food", "The view", "The hotel bed", "The shops"] },
];
/** c is the index of the right answer. */
export const TRIVIA: (Q & { c: number })[] = [
  { q: "Which planet has the shortest day?", o: ["Earth", "Jupiter", "Mars", "Venus"], c: 1 }, { q: "How many hearts does an octopus have?", o: ["One", "Two", "Three", "Eight"], c: 2 }, { q: "What is the largest ocean?", o: ["Atlantic", "Indian", "Arctic", "Pacific"], c: 3 },
  { q: "Which of these is a fruit, botanically?", o: ["Carrot", "Tomato", "Potato", "Spinach"], c: 1 }, { q: "How many squares are on a chessboard's edge row?", o: ["6", "8", "10", "12"], c: 1 }, { q: "What gas do plants take in to make food?", o: ["Oxygen", "Nitrogen", "Carbon dioxide", "Helium"], c: 2 },
  { q: "Which animal's fingerprints look a lot like ours?", o: ["Koala", "Panda", "Otter", "Fox"], c: 0 }, { q: "Which metal is liquid at room temperature?", o: ["Tin", "Mercury", "Silver", "Lead"], c: 1 }, { q: "What is the capital of Australia?", o: ["Sydney", "Melbourne", "Canberra", "Perth"], c: 2 },
  { q: "How many bones does an adult human have?", o: ["186", "206", "226", "256"], c: 1 }, { q: "Which bird can fly backwards?", o: ["Hummingbird", "Owl", "Penguin", "Crow"], c: 0 }, { q: "What does a cricket umpire signal with both arms raised?", o: ["Out", "Four", "Six", "Wide"], c: 2 },
  { q: "Which country has the city of Marrakesh?", o: ["Egypt", "Morocco", "Turkey", "Tunisia"], c: 1 }, { q: "Honey is made by which insects?", o: ["Wasps", "Ants", "Bees", "Moths"], c: 2 }, { q: "Which is the longest river in India?", o: ["Yamuna", "Godavari", "Ganga", "Narmada"], c: 2 },
  { q: "What do you call a group of crows?", o: ["A murder", "A parade", "A school", "A pride"], c: 0 }, { q: "At sea level, water boils at what temperature?", o: ["90°C", "100°C", "110°C", "120°C"], c: 1 }, { q: "Which shape has five sides?", o: ["Hexagon", "Octagon", "Pentagon", "Heptagon"], c: 2 },
];
export const EMOJI: [string, string, string][] = [
  ["🌧️🐱🐶", "raining cats and dogs", "a phrase"], ["🍎👁️", "apple of my eye", "a phrase"], ["🎂🚶", "piece of cake|cakewalk", "a phrase"], ["🐘🛋️", "elephant in the room", "a phrase"], ["⏰✈️", "time flies", "a phrase"], ["🧊🔨", "break the ice", "a phrase"],
  ["🦁👑", "lion king|the lion king", "a film"], ["🚢🧊💔", "titanic", "a film"], ["🕷️🧍", "spiderman|spider man", "a film"], ["🔍🐠", "finding nemo", "a film"], ["🧸🚀🤠", "toy story", "a film"], ["🏠🎈👴", "up", "a film"], ["🦖🏝️", "jurassic park", "a film"],
  ["☕🫖🌧️", "chai|tea", "a mood"], ["🥔🛋️", "couch potato", "a phrase"], ["🔥🦊", "firefox", "an app"], ["🌙🚶", "moonwalk", "a move"], ["🧠⛈️", "brainstorm", "a phrase"], ["🐝🏠", "beehive", "a thing"], ["👑🏏", "king of cricket|virat kohli|kohli", "a personality"], ["⭐🐟", "starfish", "an animal"], ["🌊🐴", "seahorse", "an animal"],
];
/** Films, described badly. Answers can have alternatives, split by |. */
export const FILMS: [string, string][] = [
  ["A rich man and a poor woman meet on a boat. It goes badly for the boat.", "titanic"], ["A clownfish father has serious separation anxiety.", "finding nemo"], ["A theme park ignores every safety rule about lizards.", "jurassic park"], ["Toys panic whenever a child leaves the room.", "toy story"],
  ["A lion cub avoids responsibility by eating bugs.", "lion king|the lion king"], ["An old man moves house without calling a moving company.", "up"], ["A rat pulls a man's hair until dinner is good.", "ratatouille"], ["Two sisters have a cold family argument.", "frozen"],
  ["An engineer student tells everyone that all is well.", "3 idiots|three idiots"], ["A father trains his daughters to wrestle, whether they like it or not.", "dangal"], ["A village settles its tax bill with a cricket match.", "lagaan"], ["A man asks who killed someone for an entire sequel.", "baahubali|bahubali"],
  ["A boy goes to a school with terrible health and safety and a hat that sorts people.", "harry potter"], ["A robot tidies up alone for 700 years, then falls in love.", "wall e|walle"], ["A chocolate factory tour loses most of its children.", "charlie and the chocolate factory|willy wonka"], ["A panda gets a job he has no experience for.", "kung fu panda"], ["A very tall ape visits New York and hates it.", "king kong"], ["A man lives the same day until he becomes nicer.", "groundhog day"],
];
export const PAIRS = ["🍓", "🌙", "🐸", "☂️", "🎈", "🍄", "🐚", "🪴", "🧁", "⛵", "🦆", "🍋"];
export const SCRAMBLE = "blanket,window,journey,monsoon,lantern,picture,holiday,kitchen,whisper,garden,balcony,station,rainbow,pillow,letter,evening,mountain,festival,bicycle,harbour,weekend,notebook,sunrise,umbrella".split(",");
export const WRONG = ["Why do cats stare at walls?", "What is the moon made of?", "Why did the chicken really cross the road?", "What does the red button on the remote do?", "How were mountains made?", "Why do we have eyebrows?", "What is inside a black hole?", "What do teachers do in the staff room?", "Why is the sea salty?", "What does Wi-Fi stand for?", "Who invented Mondays?", "Why do socks go missing?", "What are clouds for?", "How do planes stay up?"];
export const IMPOSTER: [string, string[]][] = [
  ["Food", ["pizza", "biryani", "ice cream", "popcorn", "mango", "noodles"]], ["Places", ["airport", "beach", "hospital", "cinema", "library", "temple"]], ["Things at home", ["pillow", "fridge", "mirror", "umbrella", "ladder", "remote"]],
  ["Animals", ["penguin", "elephant", "parrot", "crocodile", "camel", "octopus"]], ["Jobs", ["dentist", "pilot", "chef", "teacher", "detective", "barber"]], ["Events", ["wedding", "birthday", "exam", "concert", "road trip", "picnic"]],
];
export const TRUTHS: Q[] = ["What's the last lie you told?", "Who here would you call at 3am?", "What's a song you'd be embarrassed to be caught playing?", "What's the silliest thing you've cried about?", "What have you never told your parents?", "What's a habit you hope nobody notices?", "What was your worst haircut?", "What's something you're looking forward to?"].map((q) => ({ q, o: [] }))
  .concat(["What did you think of me the first time we met?", "When did you last want to call me and didn't?", "What small thing I do makes you happy?", "What should we do more of?"].map((q) => ({ q, o: [], p: "couples" as Pack })) as any)
  .concat(["What's the best thing about this friendship?", "Which one of us would you trust with your phone unlocked?", "What's a memory of us you think about often?"].map((q) => ({ q, o: [], p: "friends" as Pack })) as any);
export const DARES: Q[] = ["Do your best impression of someone here.", "Show the last photo you took, if you're happy to.", "Talk like a news reader until your next turn.", "Sing the last message you sent.", "Balance something on your head for 20 seconds.", "Describe your day using only sounds.", "Let someone choose your next tin colour.", "Draw a self-portrait in 15 seconds and show it."].map((q) => ({ q, o: [] }))
  .concat(["Say three things you love about them, without laughing.", "Plan our next meal together, out loud, in detail.", "Send them a good morning message for tomorrow, right now."].map((q) => ({ q, o: [], p: "couples" as Pack })) as any)
  .concat(["Give everyone here a new nickname.", "Tell the group's most embarrassing story, starring you."].map((q) => ({ q, o: [], p: "friends" as Pack })) as any);
export const WHEEL = ["Watch a film together", "Ask a deep question", "Play one more game", "Plan a future trip", "Recreate an old memory", "Send a surprise message", "Do a silly challenge", "Cook the same dish tonight"];
export const WORDS = "umbrella,giraffe,birthday cake,airport,rainbow,snowman,pizza,octopus,guitar,haircut,traffic jam,lighthouse,sleeping,kite,volcano,ice cream,elephant,bicycle,headphones,moustache,campfire,penguin,rickshaw,cricket,mango,peacock,wedding,toothbrush,spider,treasure,rocket,sandcastle,skateboard,cactus,ghost,dinosaur,popcorn,camera,mermaid,ladder,butterfly,suitcase,teapot,robot,crocodile,balloon,swimming,video call,snail,crown,windmill,earthquake,burger,monkey,fishing,telescope,scarecrow,hot air balloon,pillow fight,dentist,astronaut,waterfall,hedgehog,sunglasses,bridge,love letter,jellyfish,parachute,chef,selfie".split(",");

// All game data. The loop: pick a job, your letter sets the starting odds, then talk your way up
// in the interview and decide when to stop. Classic script that also loads in Node for tests.
(function (root) {
const C = {};
// ---------- Things people hire for ----------
C.TAG = { numbers: 'Numbers', people: 'People', grit: 'Grit', lead: 'Leadership', polish: 'Polish', links: 'Connections' };
// ---------- Your résumé. Every line counts towards what a job wants (tags) and most of them do something (d).
// f changes an answer: w = { y, g, n, o, r } shares plus gain, lose, shrug; c = { s style, letter, q, I, r, card }
// l = how it reads in a letter; h / s / b = the honest, stretched and bullshit way to say it. r = rarity, null = never offered ----------
C.LINE = {
  coffee: { n: "Makes coffee", tags: ["grit"], r: null, l: "I make coffee. People have finished it.", h: "I make coffee.", s: "I run beverage operations.", b: "I took hydration from cost centre to culture." },
  email: { n: "Answers emails", tags: ["people"], r: null, l: "I answer emails, some of them twice.", h: "I answer emails.", s: "I manage global correspondence.", b: "I am the reason people still open things." },
  sofa: { n: "Moved a sofa", tags: ["lead"], r: null, l: "I once helped a neighbour move a sofa.", h: "I helped move a sofa.", s: "I led a relocation.", b: "I scaled a living room across two postcodes." },
  swim: { n: "Swimming certificate", tags: ["polish"], r: null, l: "I hold a swimming certificate (25 metres).", h: "I can swim. A bit.", s: "I perform under pressure. And under water.", b: "I disrupt lanes." },
  plates: { n: "Carries four plates", tags: ["grit"], r: null, l: "I can carry four plates. Five, if I am angry.", h: "I waited tables.", s: "I juggled competing stakeholders at speed.", b: "I have never dropped a client. Or a soup." },
  sheet: { n: "Spreadsheet", tags: ["numbers"], r: 0, l: "I have opened a spreadsheet, and closed it again.", h: "I can use a spreadsheet.", s: "I do data science.", b: "I trained an AI. It is a spreadsheet. It is very well trained.", d: "Honest answers add 3% more.", f: (w, c) => { if (c.s === 'h') w.gain += 3; } },
  meeting: { n: "Attends meetings", tags: ["lead"], r: 0, l: "I have sat through meetings and looked awake.", h: "I go to the meetings.", s: "I drive alignment.", b: "I once ended a meeting early. They still talk about it.", d: "A shrug still adds 3%.", f: (w) => { w.shrug += 3; } },
  shake: { n: "Firm handshake", tags: ["people"], r: 0, l: "My handshake is firm, but not weird.", h: "I am good with people.", s: "I build strategic partnerships.", b: "I shook hands with a man and he bought the company.", d: "You start every interview with 1 vibe.", vibe0: 1 },
  pizza: { n: "Ran a pizza party", tags: ["people"], r: 0, l: "I organised a pizza party instead of a raise.", h: "I ordered pizza for the team.", s: "I designed an employee retention programme.", b: "Turnover fell to zero. The doors were locked, but still.", d: "Awkward answers do not cost you any vibe.", keep: 1 },
  course: { n: "Half an online course", tags: ["numbers"], r: 0, l: "I completed half of an online course on leadership.", h: "I did half a course.", s: "I am finishing my leadership education.", b: "I left the course early. There was nothing left to teach me.", d: "Every line in a letter adds 2% more.", f: (w, c) => { if (c.letter) w.gain += 2; } },
  stapler: { n: "Own stapler", tags: ["grit"], r: 0, l: "I bring my own stapler. Do not look under it.", h: "I have a stapler.", s: "I manage physical assets.", b: "Everything in your office that is attached to something else, that was me.", d: "+$30K every year.", year: 3 },
  tie: { n: "Power tie", tags: ["polish"], r: 0, l: "I own a tie that has closed deals.", h: "I dress for work.", s: "I have executive presence.", b: "People stand up when I walk in. Even in lifts.", d: "Half as much yellow again.", f: (w) => { w.y *= 1.5; } },
  degree: { n: "Degree", tags: ["numbers","polish"], r: 1, l: "I have a degree, and will have paid for it by 2061.", h: "I have a degree.", s: "I am an academic, really.", b: "My professor cried when I left. I assume about that.", d: "Counts for two things. That is what you paid for." },
  kpi: { n: "Moved a KPI", tags: ["numbers"], r: 1, l: "I moved a KPI. It has kept moving.", h: "The number went up while I was there.", s: "I own growth.", b: "I doubled everything. Do not ask what everything was.", d: "Every answer adds 1% more for each job you have landed since, up to 4%.", f: (w, c) => { w.gain += Math.min(4, c.r.hires - (c.card.at || 0)); } },
  axe: { n: "Led a restructuring", tags: ["lead"], r: 1, l: "I led a restructuring. There were survivors.", h: "I had to let people go.", s: "I made us leaner.", b: "I fired the department, then its problem, in that order.", d: "Awkward answers cost you nothing.", f: (w) => { w.lose = 0; } },
  buzz: { n: "Synergy", tags: ["numbers","people","grit","lead","polish","links"], r: 2, l: "I leverage synergy across verticals.", h: "I say synergy a lot.", s: "I leverage synergy.", b: "I am synergy.", d: "Counts as one of everything." },
  golf: { n: "Plays golf", tags: ["links","links"], r: 2, l: "I play golf, badly, with the right people.", h: "I play golf.", s: "I close outdoors.", b: "I let your chairman win last Sunday. He does not know yet.", d: "Whatever you have above 100% counts double for your salary.", over: 1 },
  board: { n: "Sits on a board", tags: ["lead","links"], r: 2, l: "I sit on a board. Nobody has asked which.", h: "I am on a board. A small one.", s: "I advise boards.", b: "They asked me to run it. I said I would think about you first.", d: "You always count as having one more thing they want.", meet: 1 },
  nepo: { n: "Knows someone", tags: ["links","links","links"], r: 3, l: "I believe you know my uncle.", h: "You know my uncle.", s: "Our families go back.", b: "He says hello. He also says Thursday.", d: "Every interview starts 20% higher.", start: 20 },
  water: { n: "Drinks water", tags: ["grit"], r: 0, l: "I drink two litres of water a day.", h: "I drink water.", s: "I have a wellness practice.", b: "I have not been thirsty since 2016. Ask me how.", d: "Questions get tougher a third more slowly.", slow: .33 },
  early: { n: "Up at five", tags: ["grit"], r: 0, l: "I get up at five. Nobody asked me to.", h: "I get up early.", s: "I own my mornings.", b: "By the time you woke up, I had already forgiven you for it.", d: "Your first answer in every interview adds twice as much.", f: (w, c) => { if (!c.letter && c.q === 0) w.gain *= 2; } },
  volun: { n: "Volunteers", tags: ["people"], r: 0, l: "I volunteer. I mention it quite often.", h: "I help out on Saturdays.", s: "I give back at scale.", b: "The homeless know me by name. I made them learn it.", d: "Honest answers that land give 1 extra vibe.", hvibe: 1 },
  glasses: { n: "Wears glasses", tags: ["numbers"], r: 0, l: "I wear glasses. They are real.", h: "I need them to read.", s: "I look closely at things.", b: "I do not need these. I wear them so people feel safe.", d: "Tricky questions are just questions.", calm: 1 },
  book: { n: "Read a negotiation book", tags: ["polish"], r: 1, l: "I have read a book about negotiation. Most of it.", h: "I read the first half.", s: "I am trained in negotiation.", b: "I talked the author down to half price. It was a library.", d: "Stretching it adds 2% more.", f: (w, c) => { if (c.s === 's') w.gain += 2; } },
  mic: { n: "Hosts a podcast", tags: ["lead"], r: 1, l: "I host a podcast. My mother is a listener.", h: "I have a microphone.", s: "I have an audience.", b: "We are number one in our category. We are the category.", d: "Bullshit adds 4% more.", f: (w, c) => { if (c.s === 'b') w.gain += 4; } },
  poker: { n: "Plays poker", tags: ["links"], r: 1, l: "I play poker on Thursdays, with people who matter.", h: "I play cards.", s: "I manage risk socially.", b: "You have a tell. I will not say what it is. You just did it again.", d: "Bullshit has half as much red.", f: (w, c) => { if (c.s === 'b') w.r *= .5; } },
  shoe: { n: "Ran a marathon", tags: ["grit"], r: 1, l: "I ran a marathon. I will bring it up again.", h: "I finished. It took a while.", s: "I finish what I start.", b: "At kilometre thirty I closed a deal. With my knees.", d: "The first time you would be thrown out of an interview, it is only awkward.", save: 1 },
  globe: { n: "Speaks Spanish", tags: ["people","links"], r: 1, l: "I speak Spanish (restaurant).", h: "I can order.", s: "I am multilingual.", b: "I dream in Spanish. I do not understand the dreams.", d: "You always have a fourth answer to choose from.", four: 1 },
  author: { n: "Wrote a book", tags: ["lead","polish"], r: 2, l: "I wrote a book. It is available.", h: "I self-published.", s: "I am an author.", b: "It is about you, in a way. Everyone who reads it says so.", d: "Every piece of bullshit that lands makes the next one add 3% more, up to 9%.", f: (w, c) => { if (c.s === 'b' && c.I) w.gain += 3 * Math.min(3, c.I.bs || 0); } },
  hop: { n: "Changes jobs a lot", tags: ["links"], r: 2, l: "I have worked in many places, briefly.", h: "I get bored.", s: "I bring fresh perspectives.", b: "I leave when it is perfect. You will know.", d: "You can leave a new job after 4 years instead of 6.", stay: -2 },
  zen: { n: "Good listener", tags: ["people","polish"], r: 2, l: "I am a good listener. Go on.", h: "I listen.", s: "I practise active listening.", b: "I heard what you did not say. We should not discuss it here.", d: "When you are vibing, answers add twice as much instead of half again.", zen: 1 },
  therapy: { n: "Goes to therapy", tags: ["people"], r: 0, l: "I go to therapy. We agree it is the job.", h: "I am working on myself.", s: "I invest in my resilience.", b: "My therapist takes notes. For herself. She says I help.", d: "Every awkward answer makes the rest of the interview add 2% more.", awk: 2 },
  fail: { n: "Failed startup", tags: ["grit","lead"], r: 1, l: "I founded a company. It is resting.", h: "My startup failed.", s: "I am a founder.", b: "We pivoted nine times. The tenth was into the ground, at speed.", d: "After an awkward answer, your next answer adds double.", sore: 1 },
  ted: { n: "Gave a talk", tags: ["lead","people"], r: 2, l: "I gave a talk. There was a red circle on the floor.", h: "I spoke at a conference.", s: "I am a keynote speaker.", b: "They gave me eighteen minutes. I took the room.", d: "Every answer that lands in a row makes the next one add a quarter more.", row: .25 },
  agent: { n: "Has an agent", tags: ["links","polish"], r: 3, l: "My agent will be in touch. He is in touch now.", h: "Someone negotiates for me.", s: "I have representation.", b: "Do not look at me. Look at him. He takes ten per cent of this eye contact.", d: "Past 100%, answers still count in full, and they can offer up to eight times as much.", full: 1 },
  door: { n: "Apologised to a door", bag: 1, tags: [], r: null, l: "I once apologised to a door.", h: "I say sorry to furniture.", s: "I practise radical accountability.", b: "I have never met an obstacle I could not make peace with.", d: 'Worth nothing when you are honest. As bullshit it adds 4% more.' },
  play: { n: "The school play", bag: 1, tags: [], r: null, l: "I still bring up the school play.", h: "I was a tree.", s: "I have a background in live performance.", b: "I held a room for two hours without moving. That is leadership.", d: 'Worth nothing when you are honest. As bullshit it adds 4% more.' },
  wave: { n: "Waved at a stranger", bag: 1, tags: [], r: null, l: "I waved at a man who was waving at someone else.", h: "He was not waving at me.", s: "I am proactive with new contacts.", b: "I network with people who do not know it yet.", d: 'Worth nothing when you are honest. As bullshit it adds 4% more.' },
  oven: { n: "Checks the oven", bag: 1, tags: [], r: null, l: "I always check the oven. I do not own an oven.", h: "I worry about ovens.", s: "I am detail-oriented.", b: "I run risk for assets that do not exist. So does your bank.", d: 'Worth nothing when you are honest. As bullshit it adds 4% more.' },
  bee: { n: "Lost a spelling bee", bag: 1, tags: [], r: null, l: "I peaked at a spelling bee. The word was “rhubarb.”", h: "I lost. It was rhubarb.", s: "I have competed nationally.", b: "I failed fast, at nine, in public, with an H.", d: 'Worth nothing when you are honest. As bullshit it adds 4% more.' },
  dad: { n: "“We’ll see”", bag: 1, tags: [], r: null, l: "My father said “we’ll see” in 2009. We are still seeing.", h: "My father is not sure about me.", s: "I have a demanding mentor.", b: "My earliest investor asked hard questions. I am the answer.", d: 'Worth nothing when you are honest. As bullshit it adds 4% more.' },
};
C.BAGS = Object.keys(C.LINE).filter(k => C.LINE[k].bag);
C.START = ['coffee', 'email', 'sofa', 'swim', 'plates', 'door'];
C.RAR = ['Common', 'Uncommon', 'Rare', 'Unfair'];

// ---------- The five things an answer can do, in the order they sit on the bar ----------
C.OUT = { y: { n: 'Brilliant', d: 'adds double' }, g: { n: 'Good', d: 'adds what it says' }, n: { n: 'Shrug', d: 'nothing happens' }, o: { n: 'Awkward', d: 'you lose some' }, r: { n: 'Out', d: 'the interview is over' } };
// ---------- Three ways to answer ----------
C.STYLE = { h: { t: 'Honest', y: 10, g: 54, n: 26, o: 9, r: 1, gain: 4, lose: 4 }, s: { t: 'Stretch it', y: 14, g: 52, n: 15, o: 15, r: 4, gain: 8, lose: 7 }, b: { t: 'Bullshit', y: 20, g: 42, n: 8, o: 19, r: 11, gain: 13, lose: 10 } };
C.LETTER = { y: 14, g: 48, n: 38, o: 0, r: 0, gain: 4, lose: 3 };
// ---------- How well you fit: things you have out of the three they want ----------
C.FIT = [
  { n: 'Out of your league', y: .5, n_: 1.6, r: 2, pay: 1.6, up: 2, d: 'Half the chance of a brilliant answer, twice the chance of being thrown out. But it pays 60% more, and you learn something rare.' },
  { n: 'Underqualified', y: .75, n_: 1.3, r: 1.5, pay: 1.25, up: 1, d: 'Fewer brilliant answers and more risk of being thrown out. Pays 25% more, and you learn something uncommon or better.' },
  { n: 'Qualified', y: 1, n_: 1, r: 1, pay: 1, up: 0, d: 'The usual odds, the usual pay.' },
  { n: 'Overqualified', y: 1.6, n_: .7, r: .5, pay: .9, up: 0, d: 'More brilliant answers, half the risk of being thrown out. But they pay you 10% less.' },
];
C.JUMP = .4; // how often one of the openings is two or three steps up instead of one
C.WANTS = [1, 1, 2, 3, 3, 4, 5, 6, 7, 8, 10, 12]; // how much of each thing a job wants
// ---------- The vibe, 0 to 5: every step is more yellow and less orange and red ----------
C.VIBE = ['Polite', 'Friendly', 'Warm', 'Laughing', 'Finishing your sentences', 'Vibing'];
C.TOUGH = .4; // orange and red grow by this much with every question
// Some questions bend the colours.
C.QKIND = { open: { t: '', w: 6 }, fact: { t: 'They can check this: twice the red on bullshit.', w: 2, f: (w, c) => { if (c.s === 'b') w.r *= 2; } }, trap: { t: 'Trick question: twice the orange when honest.', w: 2, f: (w, c) => { if (c.s === 'h') w.o *= 2; } }, warm: { t: 'They like you: half the orange and red.', w: 2, f: w => { w.o *= .5; w.r *= .5; } }, hard: { t: 'All eyes on you: everything adds half as much again.', w: 2, f: w => { w.gain *= 1.5; } } };
C.Q = {
  open: ['Walk me through your résumé, slowly, while I read it for the first time.', 'What makes you different from the pile?', 'Tell me about a time you did more than you were paid for. Assume it continues.', 'What does our company do? Asking for all of us.', 'How would your friends describe you? Do not say “tired.”', 'If you were a kitchen appliance, would you unionise?', 'What would you do in your first ninety days? We usually do layoffs.', 'Sell me this pen. It is out of ink. So are we.'],
  fact: ['Which of these did you actually do?', 'And if I called them, what would they say?', 'What was the exact number?', 'Whose idea was that, really?'],
  trap: ['What is your greatest weakness?', 'Why did you leave your last job? The real reason.', 'Where do you see yourself in five years, and is it my chair?', 'Why is there a gap here? Was it joy?'],
  warm: ['Sorry about the chair. Everyone gets the chair. Anyway, tell me about you.', 'You remind me of me. Go on.', 'I have a good feeling about this. Say anything.'],
  hard: ['Impress me. You have until my coffee is finished.', 'Eleven people have sat there today. Why should I remember you?', 'My boss is listening on the phone. Say it again, but bigger.', 'Convince me I should not just give this to Greg.'],
};
C.LAND = ['They write something down. It has an exclamation mark.', 'A nod. A real one.', '“Interesting.” The good kind.', 'They stop looking at the clock.', 'They repeat it quietly, to remember it.'];
C.BRIL = ['They put the pen down. They forgot the pen.', '“Where have you BEEN?”', 'They call someone in from the corridor to hear it again.', 'Somebody claps. It might be you.'];
C.AWK = ['A silence with corners.', '“Right.” They underline “right.”', 'They ask if you would like some water. You have water.', 'They laugh. You were not joking.', '“Moving on.” Nobody moves.'];
C.CAUGHT = ['They turn the laptop around. It is your old profile.', '“I was there,” they say. “In that year. In that room.”', '“That was me,” they say. “I did that. That is my story.”', 'They slide your own résumé back to you. The word “allegedly” is circled.', 'They thank you for coming in, while you are still talking.'];

// ---------- The ladder ----------
C.JOBS = ['Unpaid intern', 'Temp', 'Junior associate', 'Associate', 'Senior associate', 'Team lead', 'Middle manager', 'Director', 'Vice president', 'Senior vice president', 'Chief of staff', 'Chief executive'];
C.ENDLESS = ['Chairman', 'Chairman emeritus', 'Founder in residence', 'Advisor to several wars', 'Name of a stadium', 'Voice in the elevator', 'Head in a jar', 'Index fund'];
C.PAY = [1, 2, 3, 4, 6, 8, 11, 15, 20, 27, 36, 50]; // $ a year

// ---------- Who is hiring. f bends every answer there ----------
C.CO = {
  plain: { n: ['Dobbs & Son', 'Pruitt Brothers', 'Harkness Ltd', 'Meridian Desk'], k: 'Ordinary company', pay: 1, d: 'Beige, but honest about it.' },
  start: { n: ['Blorply', 'Hummn', 'Zestify', 'Snackr'], k: 'Startup', pay: .8, d: 'Loves bullshit: it adds 5% more here.', f: (w, c) => { if (c.s === 'b') w.gain += 5; } },
  ngo:   { n: ['Hearts & Minutes', 'The Caring Fund', 'Hope Logistics'], k: 'Nonprofit', pay: .5, d: 'Honest answers add 3% more. Pays in meaning.', f: (w, c) => { if (c.s === 'h') w.gain += 3; } },
  gov:   { n: ['Bureau of Forms', 'Dept. of Departments', 'Ministry of Lanyards'], k: 'Government', pay: 1, slow: .5, d: 'Nobody is in a hurry. Questions get tougher half as fast.' },
  bank:  { n: ['Grift & Sterling', 'Pillar Capital', 'Mammon Partners'], k: 'Bank', pay: 2, d: 'Pays double. Half as much red again.', f: w => { w.r *= 1.5; } },
  fam:   { n: ['Old Man Harkness', 'Uncle Pim’s Pumps', 'Vander Family Doors'], k: 'Family business', pay: .9, vibe: 2, d: 'You are practically family: start with 2 vibe.' },
  agency:{ n: ['Loud Ideas', 'Studio Studio', 'The Kerning Room'], k: 'Agency', pay: .9, d: 'Excitable. Half as much yellow again, and twice the orange.', f: w => { w.y *= 1.5; w.o *= 2; } },
  coin:  { n: ['MoonLedger', 'TrustMeCoin', 'Bagholdr'], k: 'Crypto firm', pay: 1.3, coin: 1, start: 15, d: 'Hires almost anyone: +15% to start with. 30% chance it is gone within the year.' },
  cons:  { n: ['Deckard Slide & Co', 'McBland', 'Bain-Adjacent'], k: 'Consultancy', pay: 1.4, d: 'Appreciates a stretch: it adds 4% more here.', f: (w, c) => { if (c.s === 's') w.gain += 4; } },
};

C.MET = ['You meet none of the qualifications.', 'You meet one of the three qualifications.', 'You meet two of the three qualifications.', 'You meet all the qualifications.'];
// What a company says about itself in the advert. One line each: it has to fit
C.ABOUT = {
  'Dobbs & Son': 'We are mostly the son.', 'Pruitt Brothers': 'The brothers no longer speak.', 'Harkness Ltd': 'We make forms for other forms.', 'Meridian Desk': 'We have desks. Several.',
  Blorply: 'Like a bank, but for soup.', Hummn: 'We removed a letter. And lunch.', Zestify: 'We put the fun in funding.', Snackr: 'The office is a beanbag.',
  'Hearts & Minutes': 'We care, in shifts.', 'The Caring Fund': 'We raise awareness of raising.', 'Hope Logistics': 'We deliver hope. Allow ten days.',
  'Bureau of Forms': 'Please take a number.', 'Dept. of Departments': 'We decide who decides.', 'Ministry of Lanyards': 'Wear yours at all times.',
  'Grift & Sterling': 'Your money, our lifestyle.', 'Pillar Capital': 'We are very sorry about 2008.', 'Mammon Partners': 'We value people. At $40 each.',
  'Old Man Harkness': 'He is still here. Say hello.', 'Uncle Pim’s Pumps': 'Family-run. You will meet them.', 'Vander Family Doors': 'We have been closing since 1931.',
  'Loud Ideas': 'WE THINK QUIETLY.', 'Studio Studio': 'A studio for studios.', 'The Kerning Room': 'We noticed your spacing.',
  MoonLedger: 'It is going up. Do not check.', TrustMeCoin: 'It is in the name.', Bagholdr: 'We are all in this together.',
  'Deckard Slide & Co': 'We repeat what clients tell us.', McBland: 'We have a framework for that.', 'Bain-Adjacent': 'You were thinking of the others.',
};
// What you would be doing all day, per rung
C.DUTY = [
  ['Make coffee. Gain exposure.', 'Learn a lot. Mostly the printer.', 'Be paid in experience.'], ['Be called by the last one’s name.', 'Sit where Karen sat.', 'Do not unpack.'], ['Take notes about the notes.', 'Associate, but smaller.', 'Say “great question.”'], ['Associate, five days a week.', 'Reply all.', 'Update the update.'],
  ['Same work, but with a sigh.', 'Forward emails, with authority.', 'Remember how it used to be.'], ['Lead four people. Two exist.', 'Ask people how it is going.', 'Own the birthday card.'], ['Pass things down, sometimes up.', 'Have a door. Keep it open.', 'Be in the middle of it.'], ['Direct. Nobody asks what.', 'Take things offline.', 'Ask for it on one slide.'],
  ['Be one of nineteen like you.', 'Fly somewhere to say hello.', 'Preside, vicely.'], ['Nod last.', 'Have someone who has someone.', 'Be copied in.'], ['Know everything. Say little.', 'Guard a calendar with your life.', 'Say “let me check.”'], ['Take the blame, in theory.', 'Be on the cover of our magazine.', 'Have a vision by Thursday.'],
];
C.DUTYX = ['Have a longer chair.', 'Attend your own portrait.', 'Found things, from an armchair.', 'Advise. Do not ask on what.', 'Be cheered at by strangers.', 'Say “fourth floor.”', 'Blink for yes.', 'Go up, on average.'];

// ---------- Humblr: thrilled to announce. {job}, {co} and {n} are filled in ----------
C.VIRAL = 1 / 6; // never shown to the player
C.POSTS = [
  ['Six years ago I was told no. Today that same person asked me to move my bike.', 'Nobody talks about this.'],
  ['I did not have connections. I did not have a plan. I had a laptop, and a mother who would not stop calling.', 'Read that again.'],
  ['The interviewer asked me one question. I answered it. That was the interview.', 'Agree?'],
  ['I turned down the chair they offered me. I said: I will stand.', 'I got the job. My legs hurt.'],
  ['My daughter asked me what a {job} does. I do not have a daughter.', 'But the question stayed with me.'],
  ['This morning I held a door open for a stranger. He was the CEO. Of a different company.', 'Always hold the door.'],
  ['Success is 1% talent and 99% telling people about it.', 'So I am telling you.'],
  ['I want to thank everyone who believed in me. You know who you are. I would also like to know.', 'My inbox is open.'],
  ['I cried in the lift. The lift cried too. We are both in a better place now.', 'It is called growth.'],
  ['People see the title. They do not see the 5 a.m. alarm I turned off.', 'Hustle is a mindset.'],
  ['They said: “We will be in touch.” And then they were.', 'Let that sink in.'],
  ['What losing at bowling taught me about {co}:', 'Nothing. But I got the job.'],
  ['A homeless man once gave me career advice. He was my manager. It was a difficult year.', 'Be kind.'],
  ['I am not special. I am just someone who wakes up, and is a {job}.', 'You could be too. There is one opening. It was this one.'],
];
C.TAGLINE = ['Dreamer', 'Doer', 'Human', 'Ex-intern', 'Coffee person', 'Storyteller', 'Father of none', 'Lifelong learner', 'Opinions are my mother’s', 'Open to work', 'Closed to work'];
C.COMMENT = [['mum', 'So proud of my little treasure. Is this the one with the parking?'], ['mum', 'You look thin in the photo.'], ['mum', 'Call me when you see this. It is not urgent. It is a bit urgent.'], ['greg', 'Congrats! Took me two years less but everyone has their own journey'], ['greg', 'I remember when I had that job'], ['mate', 'you still owe me for the electricity'], ['land', 'Good news. We should talk about the rent.'], ['Kim Vance', 'Hiring someone who can say YES to growth? DM me “GROWTH”'], ['Pat Lindqvist', 'This.'], ['Jo Castellan', 'Congratulations on your work anniversary!'], ['Lee Abernathy', 'Interested. How much is it?'], ['Toni Marsh', 'Who is this']];
C.VCOMMENT = [['Alex Pruitt', 'I am crying at the airport. Agree?'], ['Robin Achterberg', 'Hi FIRSTNAME, I loved your post about TOPIC.'], ['greg', 'I taught them this.'], ['Sam Okafor', 'I have printed this out and framed it.'], ['Dana Harmon', 'We are using this in onboarding.'], ['mum', 'The neighbours have seen it. I sent it to them.'], ['Chris Bloom', 'As a father of three, I also have a job.'], ['Kim Vance', 'I would like to turn this into a course.']];
C.MEH = ['Reach limited: insufficient humility', 'The algorithm prefers Tuesdays', 'Your post was shown to your mother', 'Try crying next time', 'Too many verbs', 'You did not say “journey”', 'Boost this post for $400?', 'A bot liked this, then thought about it', 'Posted eleven minutes too early', 'The algorithm was at lunch', 'Not enough line breaks'];
C.WOW = ['You are viral. Nobody knows why.', 'The algorithm has chosen you.', 'A man in Ohio has your face as his banner.', 'You are a thought leader now. Think.', 'It was the second comma.'];

// ---------- Half-life crisis, and again at retirement: buy one big thing, and put money away for the kids ----------
// $ = price (1 is $10K), fx = what it does for your child, for one life. d says so in words
C.THINGS = {
  bike:   { n: 'Racing bike, and the outfit', $: 1.5, d: 'Every interview starts 4% higher.', fx: { start: 4 } },
  guitar: { n: 'Electric guitar', $: 6, d: 'Starts every interview with 1 vibe.', fx: { vibe: 1 } },
  camper: { n: 'Camper van', $: 18, d: 'Retires 2 years later.', fx: { years: 2 } },
  club:   { n: 'Club membership', $: 40, d: 'Starts life with Plays golf.', fx: { give: 'golf' } },
  car:    { n: 'Red sports car', $: 90, d: 'Every employer offers 25% more.', fx: { offer: .25 } },
  horse:  { n: 'Half a racehorse', $: 250, d: 'They are 8% less likely to walk out of salary talks.', fx: { doom: 8 } },
  vine:   { n: 'Vineyard', $: 800, d: 'Starts life with $1M, and no baggage.', fx: { cash: 100, clean: 1 } },
  yacht:  { n: 'Yacht', $: 3000, d: 'Starts life with Knows someone.', fx: { give: 'nepo' } },
  island: { n: 'Private island', $: 1e4, d: 'Every job asks for two less of everything.', fx: { want: 2 } },
  rocket: { n: 'Seat on a rocket', $: 4e4, d: 'Never picks up anything common, and every employer offers 50% more.', fx: { rare: 1, offer: .5 } },
  tower:  { n: 'A tower with your name on it', $: 12e4, d: 'Every interview starts 15% higher, and every employer offers twice as much.', fx: { start: 15, offer: 1 } },
  nfl:    { n: 'An NFL team', $: 4e5, d: 'Everything on the desk is worth four times as much in salary talks.', fx: { desk: 3 } },
};
C.KIDS = { mid: 8, end: 1 }; // what money in the kids’ fund grows to before they get it
C.SPLURGE = {
  mid: { t: 'Half-life crisis', l: ['You are exactly halfway between your first day and your last. You notice this at a traffic light.', 'You have {cash}. Everyone your age is buying something.'] },
  end: { t: 'You retire', l: ['There is a watch. You will finally have time to look at it.', 'You have {cash} left, and nobody to impress. That has never stopped anyone.'] },
};

// What happens in a year at work. One line each
C.YEARS = [
  'You learn where the good stapler is.', 'You attend a meeting about meetings.', 'Someone says “let us circle back.” Nobody does.', 'You are given a plant. It is a test.', 'The coffee machine is replaced by an app.', 'You reply all. Once.',
  'There is a reorganisation. You sit two metres to the left.', 'You go to a birthday. You do not know whose.', 'Your chair stops going up.', 'You say “per my last email” and mean it.', 'You finish a project. It is cancelled the next day.', 'The fire alarm goes off. People bring their laptops.',
  'You are on mute for the best thing you ever said.', 'A consultant asks what you do. You ask him the same.', 'You take a holiday. It has Wi-Fi.', 'Greg gets a bigger monitor.', 'The company has new values. One of them is a typo.', 'You eat lunch at your desk. The desk eats some too.',
  'You are asked for feedback. You give it. You are not asked again.', 'They rename your department. The door still says the old one.', 'You print something. It is your finest hour.', 'Someone leaves. There is cake. Someone joins. There is no cake.', 'You learn a colleague’s name. It has been years.', 'You update a password. Then you forget who you are.',
  'There is a team-building day. The team is not built.', 'You are cc’d on something important, by accident.', 'The lift is out of order. So is Martin.', 'You start saying “bandwidth” at home.', 'You win a mug.', 'The mug is recalled.',
  'You have an idea in the shower. It stays there.', 'Your screen saver is a beach. You have never been.', 'They install a ping-pong table. Nobody dares.', 'You nod in a meeting. You have agreed to something.', 'Your mother asks what it is you do. You draw it for her.', 'You find a grey hair, and give it a deadline.',
  'You work through a power cut. Nobody can tell.', 'The intern asks you for advice. You both regret it.', 'You are Employee of the Month. It is February.', 'A spreadsheet has your name on it. You do not open it.', 'The office gets a slide. For the presentation, it turns out.', 'You bring your own milk now.',
];
C.GONE = 'The company turns out to be a website.';

// ---------- References: one per application, just before they decide. p = % it goes well, up / down = % of your chance ----------
C.REF = {
  mum:   { n: 'Your mother', p: 80, up: 12, down: 10, d: 'Uses a different surname. Cries a little.' },
  mate:  { n: 'Former flatmate', p: 65, up: 22, down: 15, d: 'Does a voice.' },
  land:  { n: 'Your landlord', p: 50, up: 40, down: 20, d: 'Wants you employed more than anyone.' },
  greg:  { n: 'Greg', p: 70, up: 35, down: 30, $: 8, d: 'Says you report to him. You do not. Yet.' },
  prof:  { n: 'A professor', p: 90, up: 20, down: 5, $: 10, d: 'Remembers a student. Possibly you.' },
  actor: { n: 'A hired actor', p: 55, up: 80, down: 45, $: 10, d: 'Improvises.' },
  club:  { n: 'Someone from the club', p: 85, up: 45, down: 15, $: 18, d: 'Has never met you. Thinks you are terrific.' },
  twin:  { n: 'Your twin', p: 80, up: 30, down: 20, d: 'Answers to your name.' },
  uncle: { n: 'Your godfather, a chairman', p: 92, up: 50, down: 5, d: 'Inherited.' },
  dad:   { n: 'Your father, who owns the building', p: 99, up: 100, down: 0, d: 'Inherited.' },
};
// ---------- The other side of every line: salary talks ----------
// v = what it is worth, in % of their opening offer. Then one thing it does to the lines around it (8 directions):
// eat: takes baggage off the desk, + for each | give: + for them | self: + for itself | mul: multiplies them | grow: more every time it lands
// to = which neighbours: colours, 'all', 'bag' or 'one'. s = the label on the desk ({colour} becomes a tag, #n becomes money), d = in words
C.DEAL = {
  coffee: { v: 2, mul: 2, to: ['people'], s: '×2 {people}', d: 'People next to it are worth double.' }, email: { v: 3, self: c => c.near, s: '+#1 per line', d: 'Worth +1% for every line next to it.' }, sofa: { v: 3, eat: 5, s: 'Takes {bag} +#5', d: 'Carries off the baggage next to it, and gets +5% for each.' },
  swim: { v: 3, self: c => 4 * c.empty, s: '+#4 per empty spot', d: 'Worth +4% for every empty spot next to it.' }, plates: { v: 3, give: 3, to: ['grit'], s: '+#3 {grit}', d: 'Grit next to it gets +3%.' },
  stapler: { v: 5, give: 4, to: ['grit'], s: '+#4 {grit}', d: 'Grit next to it gets +4%.' }, sheet: { v: 5, mul: 2, to: ['numbers'], s: '×2 {numbers}', d: 'Numbers next to it are worth double.' }, pizza: { v: 3, give: 2, to: 'all', s: '+#2 everyone', d: 'Every line next to it gets +2%.' }, meeting: { v: 3, self: c => 4 * c.col('people'), s: '+#4 per {people}', d: 'Worth +4% for every People next to it.' },
  tie: { v: 4, mul: 2, to: ['lead'], s: '×2 {lead}', d: 'Leadership next to it is worth double.' }, shake: { v: 4, mul: 2, to: 'one', s: '×2 one line', d: 'Grabs one line next to it, which is then worth double.' }, course: { v: 0, coin: 16, s: '+#16 or nothing', d: 'Worth 16% or nothing. Even odds.' }, water: { v: 4, calm: 6, s: 'Calms them', d: 'They are 6% less likely to walk out.' },
  volun: { v: 3, give: 9, to: 'bag', s: '+#9 {bag}', d: 'Baggage next to it gets +9%.' }, glasses: { v: 4, mul: 2, to: ['polish'], s: '×2 {polish}', d: 'Polish next to it is worth double.' }, early: { v: 5, mul: 2, to: ['grit'], s: '×2 {grit}', d: 'Grit next to it is worth double.' }, shoe: { v: 5, self: c => 8 * c.tr, s: '+#8 per ask', d: 'Worth +8% for every time you asked before.' },
  kpi: { v: 5, grow: 2, s: 'Grows +#2', d: 'Gets +2% forever, every time it lands.' }, degree: { v: 13, s: 'Just expensive', d: 'Does nothing to anyone. It cost enough already.' }, globe: { v: 4, self: c => 5 * c.colours, s: '+#5 per colour', d: 'Worth +5% for every different colour next to it.' }, book: { v: 3, mul: 2, to: 'all', s: '×2 everyone', d: 'Every line next to it is worth double.' },
  mic: { v: 2, copy: 1, s: 'Repeats the best', d: 'Adds what the best line next to it is worth.' }, poker: { v: 0, coin: 36, s: '+#36 or nothing', d: 'Worth 36% or nothing. Even odds.' }, axe: { v: 6, fire: 6, s: 'Lets one go +#6', d: 'Lets go of one line next to it, off your résumé for good. Gets +6% forever.' },
  golf: { v: 8, mul: 3, to: ['links'], s: '×3 {links}', d: 'Connections next to it are worth triple.' }, zen: { v: 6, eat: 12, calm: 8, s: 'Takes {bag} +#12', d: 'Takes in the baggage next to it, +12% for each. They are 8% less likely to walk out.' }, board: { v: 8, mul: 2, to: ['lead', 'links'], s: '×2 {lead}{links}', d: 'Leadership and Connections next to it are worth double.' },
  therapy: { v: 3, eat: 8, s: 'Takes {bag} +#8', d: 'Works through the baggage next to it, and gets +8% for each.' }, fail: { v: 0, coin: 24, s: '+#24 or nothing', d: 'This time it could work. Worth 24% or nothing. Even odds.' }, ted: { v: 6, give: 3, to: 'all', s: '+#3 everyone', d: 'Every line next to it gets +3%.' }, agent: { v: 10, calm: 10, s: 'Calms them', d: 'Does the talking. They are 10% less likely to walk out.' },
  author: { v: 5, grow: 5, s: 'Grows +#5', d: 'Gets +5% forever, every time it lands.' }, hop: { v: 5, self: c => 6 * c.jobs, s: '+#6 per job', d: 'Worth +6% for every job you ever had.' }, buzz: { v: 7, s: 'Every colour', d: 'Counts as every colour, so everything helps it.' }, nepo: { v: 6, mul: 3, to: 'all', s: '×3 everyone', d: 'Every line next to it is worth triple.' },
};
C.DEALBAG = { v: 0, give: -1, to: 'all', s: '−#1 everyone', d: 'Awkward. Every line next to it gets −1%.' };
C.DEALFLOOR = .7; C.DOOM = [0, 15, 30, 45, 60, 73, 84, 91, 95]; // how likely they are to walk out, per time you ask
C.BOSS = {
  tired: { n: 'Someone tired', d: 'Wants to go home. No tricks.', w: 4 }, hr: { n: 'Human Resources', d: 'Does not believe in Grit. It is worth nothing here.', no: 'grit', w: 2 }, saver: { n: 'Procurement', d: 'Two spots on the desk are taken by their paperwork.', block: 2, w: 2 },
  founder: { n: 'The founder', d: 'Moves fast: +8% to walk out, but every + is half as big again.', doom: 8, am: 1.5, w: 2 }, uncle: { n: 'A friend of the family', d: 'Very patient: −12% to walk out.', doom: -12, w: 1 }, robot: { n: 'An online portal', d: 'Only really reads the middle. That spot is worth triple.', mid: 3, w: 2 },
};
C.DEALSAY = [['“So. You have seen the number.”', '“We think it is very fair.”', '“There is some flexibility. Not much.”'], ['“Hm.” They write something down.', '“Is that… relevant?”', '“And you brought all of this?”'], ['They look at the clock.', '“We have a budget, you know.”'], ['They close the laptop.', '“I have another meeting.” They do not.'], ['They stand up.', '“Last chance,” says their face.'], ['They have one hand on the door.', 'They are putting on a coat.']];
C.DEALWOW = [[12, 'Illegal in some countries'], [6, 'Unhinged'], [3, 'Outrageous'], [1.4, 'Bold']];

// ---------- Birth conditions. w = weight, g = good/mixed/bad (family tilts it) ----------
C.COND = {
  tall:   { n: 'Tall', w: 9, g: 1, d: 'Every answer adds 1% more.', q: 'There are studies. This is all they say.', f: w => { w.gain += 1; } },
  middle: { n: 'Middle child', w: 9, g: 1, d: 'Awkward answers cost you half as much.', q: 'You are used to people not quite listening.', f: w => { w.lose *= .5; } },
  looks:  { n: 'Good-looking', w: 8, g: 1, d: 'Start every interview with 1 vibe.', q: 'People assume you are also kind.', vibe: 1 },
  gifted: { n: 'Gifted child', w: 8, g: 0, d: 'Start with a Degree and an extra piece of baggage.', q: 'Read at three. Done by nine.', add: ['degree'], bags: 1 },
  first:  { n: 'Firstborn', w: 8, g: 1, d: 'Start working at 20.', q: 'They had a plan for you. It was laminated.', age: -2 },
  slump:  { n: 'Born in a recession', w: 9, g: -1, d: 'A quarter less yellow, always.', q: 'Nobody expected much, and the crib was leased.', f: w => { w.y *= .75; } },
  monday: { n: 'Born on a Monday', w: 9, g: -1, d: 'Two extra pieces of baggage, and $80K.', q: 'They came with the hospital bracelet.', bags: 2, cash: 8 },
  late:   { n: 'Two weeks overdue', w: 7, g: 0, d: 'Start working at 26. Every interview starts 6% higher.', q: 'You had a deadline and chose drama.', age: 4, start: 6 },
  twin:   { n: 'Twin', w: 6, g: 1, need: 'refs', d: 'Your twin is a reference.', q: 'Has pretended to be you. Did better.', ref: 'twin' },
  liar:   { n: 'Born liar', w: 7, g: 1, need: 'bull', d: 'Bullshit has a third less red.', q: 'Your first word was “allegedly.”', f: (w, c) => { if (c.s === 'b') w.r *= .67; } },
  honest: { n: 'Raised by honest people', w: 7, g: -1, need: 'bull', d: 'You cannot bullshit. Honest answers add 4% more.', q: 'They meant well. That was the problem.', nobull: 1, f: (w, c) => { if (c.s === 'h') w.gain += 4; } },
  swap:   { n: 'Switched at birth', w: 5, g: 1, max: 1, d: 'Start with a Power tie and $80K.', q: 'Somewhere a banker’s real child is good with engines.', add: ['tie'], cash: 8 },
  course: { n: 'Born on the ninth hole', w: 8, g: 1, min: 2, d: 'Start with Plays golf.', q: 'Your father finished the round.', add: ['golf'] },
  chair:  { n: 'Born in a boardroom', w: 7, g: 1, min: 3, d: 'Start with Sits on a board.', q: 'The motion to name you passed unanimously.', add: ['board'] },
  tower:  { n: 'Named after the building', w: 7, g: 1, min: 4, d: 'Every interview starts 15% higher.', q: 'Or the building after you. The lawyers are checking.', start: 15 },
};
C.CLASS = [
  { n: 'Nobody', fa: 0, par: 'Two tired people' }, { n: 'Respectable', fa: 5, par: 'A dental hygienist and a man with a van' }, { n: 'Comfortable', fa: 10, par: 'An orthodontist and a landlord' },
  { n: 'Well connected', fa: 17, par: 'A judge and someone who “sits on things”' }, { n: 'Old money', fa: 27, par: 'A surname and a slightly older surname' }, { n: 'Dynasty', fa: 42, par: 'A holding company' },
];
C.INH = {
  family: { n: 'A better family', max: 5, c: [12, 30, 65, 130, 240], d: 'Every interview starts with a higher chance, because of who your father is.', e: l => C.CLASS[l].n + ', +' + C.CLASS[l].fa + '%' },
  trust:  { n: 'Trust fund', max: 5, c: [5, 12, 25, 50, 90], d: 'Start each life with $50K more.', e: l => '$' + l * 50 + 'K' },
  school: { n: 'Good school', max: 3, c: [10, 35, 90], d: 'Start with a better résumé.', e: l => ['', 'a tie', 'a tie and a degree', 'a tie, a degree and a handshake'][l] },
  years:  { n: 'A desk job for life', max: 3, c: [20, 55, 130], runs: 2, d: 'Retire 3 years later. It is not like you lift things.', e: l => 'at ' + (65 + 3 * l) },
  calm:   { n: 'Unearned confidence', max: 3, c: [18, 50, 120], runs: 2, d: 'Questions get tougher more slowly.', e: l => '−' + l * 12 + '%' },
  fund:   { n: 'Index fund', max: 10, c: [15, 30, 60, 110, 190, 300, 460, 700, 1000, 1500], runs: 2, d: 'Wealth grows by itself, even while the game is closed (up to 24 hours).', e: l => C.FUND[l] + ' an hour' },
  god:    { n: 'Family references', max: 2, c: [25, 90], runs: 2, need: 'refs', d: 'A godfather who is a chairman. Then a father who owns the building.', e: l => l > 1 ? 'both' : 'godfather' },
  waive:  { n: 'They were expecting you', max: 6, c: [20, 35, 60, 100, 160, 260], runs: 3, d: 'Your first jobs need no interview. Someone called ahead.', e: l => l + (l === 1 ? ' job' : ' jobs') },
  taste:  { n: 'Moves in better circles', max: 2, c: [40, 130], runs: 3, d: 'Choose from one more thing after every job.', e: l => '1 of ' + (3 + l) },
  estate: { n: 'Estate planning', max: 5, c: [30, 65, 130, 240, 420], runs: 4, d: 'Leave 15% more behind.', e: l => '+' + l * 15 + '%' },
  spoon:  { n: 'Silver spoon', max: 1, c: [220], runs: 5, d: 'Start with Knows someone on your résumé. It was always there.', e: () => 'in mouth' },
};
C.FUND = [0, 3, 6, 11, 18, 28, 42, 60, 85, 120, 170];
C.ECO = [
  { n: 'Golden age', t: 1, w: 1, d: 'One salary bought a house. Enjoy it.' }, { n: 'Soft landing', t: 1.3, w: 1.5, d: 'Questions get tougher 30% faster.' }, { n: 'Hiring freeze', t: 1.4, n1: 1, w: 2.2, d: '40% faster, and one opening fewer every year.' },
  { n: 'Headwinds', t: 1.6, n1: 1, want: 1, w: 3.2, d: '60% faster, one opening fewer, and every job wants one more of everything.' }, { n: 'Recession', t: 1.9, n1: 1, want: 1, w: 5, d: '90% faster. As above.' }, { n: 'Unprecedented times', t: 2.3, n1: 1, want: 2, w: 8, d: '130% faster, and every job wants two more of everything. This has all happened before.' },
];

// ---------- One new thing at a time ----------
// at = how far you are: applications sent (a) or jobs landed (j) before it exists
C.UNLOCK = { bull: { a: 1 }, resume: { j: 1 }, shop: { j: 2 }, raise: { j: 3 }, refs: { j: 4 } };
// ---------- Story. Each scene is shown once per save, and introduces at most one new thing ----------
C.PROLOGUE = [
  { art: 'birth', t: 'You are born', l: ['It is a Tuesday. Your parents are tired.', 'The nurse asks what you have to your name. Your mother checks. Nothing.'], b: 'Grow up' },
  { art: 'table', t: 'Twenty-two years later', l: ['You have a chair, a kettle, and forty-three years until retirement.', 'You may as well see how far up it goes.'], b: 'Buy a newspaper' },
];
C.STORY = {
  bull: { art: 'greg', t: 'You meet Greg in the waiting room', l: ['He is relaxed. He has a folder. There is nothing in the folder.', '“You are not answering <i>honestly</i>, are you?” he says, and goes in, and gets the job.'], b: 'Consider bullshit' },
  resume: { art: 'office', t: 'You have a job', l: ['It pays almost nothing. They mention this twice.', 'But you did pick something up here, and it can go on your résumé. Everything on it does something for you. And the more of what a job wants is on there, the easier they are to impress.'], b: 'See what you learned' },
  shop: { art: 'phone', t: 'Your mother asks what you do with your money', l: ['You tell her you are investing in yourself.', '“In shoes?” she says. Also in shoes.'], b: 'Look better' },
  deal: { art: 'office', t: 'They slide a number across the desk', l: ['It is a small number. It is facing you, so you can see how small.', 'You can ask for more. Your résumé goes on their desk, and lines that land next to each other do things to each other. Ask once too often, and they walk out.'], b: 'Look at the number' },
  raise: { art: 'office', t: 'You have been here a while', l: ['Nobody has mentioned your salary. You realise that nobody ever will.', 'If you have been somewhere for two years, you can sit your boss down too. Once per job. They already have you, so everything is worth half.'], b: 'Clear your throat' },
  refs: { art: 'refs', t: 'They start asking for references', l: ['People who will say you are good. You go through your phone. It does not take long.', 'You can have one of them called, right before they decide.'], b: 'Write down all three' },
  5: { art: 'greg', t: 'Greg is your boss now', l: ['He says it is weird for him too.', 'He still has the folder. There is still nothing in it.'], b: 'Look for something else' },
  6: { art: 'phone', t: 'Your landlord calls', l: ['He saw you in the trade press. He has always believed in you, he says, and raises the rent.', 'You could buy the building. It is a strange thought. You keep it.'], b: 'Keep it' },
  7: { art: 'greg', t: 'Greg reports to you', l: ['Neither of you mentions it. He brings you a coffee.', 'It is a very good coffee. You wonder what he wants.'], b: 'Drink it anyway' },
  8: { art: 'greg', t: 'You let Greg go', l: ['It took nine minutes. He asked if you would be a reference.', 'You said of course. You have already forgotten the question.'], b: 'Keep the folder' },
  old: { art: 'phone', t: 'A brochure arrives', l: ['Two people with white teeth are laughing at a boat. It is about retirement.', 'Ten years left. One rung at a time will not get you there. Now and then the paper has a job two or three steps up. You will not be qualified. Neither was anyone else.'], b: 'Put it in a drawer' },
  retire: { art: 'office', t: 'There is a cake', l: ['It has your name on it, almost spelled right. Greg sends a card with the price still on.', 'You leave something behind. Not much. More than you were given.'], b: 'Take a slice for the road' },
  rebirth: { art: 'birth', t: 'Your child is born', l: ['They have your eyes, and slightly more than nothing.', 'This is how it works, it turns out. Not in one life.'], b: 'Begin again' },
  father: { art: 'phone', t: 'They have heard of your father', l: ['Your interviews now start with a chance before you have opened your mouth.', 'You will tell everyone you got here on your own. You will half believe it.'], b: 'Believe it' },
};
C.HINTS = {
  board: 'Every job asks for three things, love. The colours match what is on your résumé. Point at one and I will not say another word.',
  letter: 'That is your letter. They react to every line. It decides where you start.',
  colours: 'See the coloured bar? Green and yellow are good, orange is awkward, red and you are out. The needle stops somewhere on it, and it does not care about you. Point at an answer to see what each colour does.',
  leave: 'You can shake hands and leave whenever you like the number. Every question is a bit tougher than the last, so there is more orange and red each time.',
  vibe: 'They are starting to like you! The better the vibe, the more yellow and the less red. If you are really vibing, they cannot throw you out.',
  bull: 'Bullshit adds the most and has the most red. I did not raise a liar, but I did raise a realist.',
  over: 'Past 100% the job is yours! Anything on top goes into your salary. The more they want you, the more they offer.',
  skip: 'You do not have to apply. You can just work, and get paid, and see who is hiring next year.',
  learn: 'Take one. Each of them does something different. And look at what they count for: jobs ask for that.',
  shop: 'You can buy one thing for your résumé a year. It stays with you. If none of it is you, look around some more.',
  raise: 'Look who lands next to whom, love. The label on each one says what it does to the ones around it. You can lead with one: it goes in the middle. And do not get greedy. Your father got greedy.',
  refs: 'Pick me! Or do not have anyone called at all, if you like the number.',
  born: 'Everyone is dealt one of these at birth. You do not get to choose. You get to live with it.',
  will: 'Spend what you were left. It stays in the family, so every next life starts a bit further up.',
};
C.SHRUG = ['“Hm.”', '“Sure.” They do not write it down.', 'They nod, at something behind you.', '“Okay.” It is not a good okay. It is not a bad okay.'];
C.PEOPLE = ['Dana Harmon', 'Pat Lindqvist', 'Robin Achterberg', 'Sam Okafor', 'Alex Pruitt', 'Kim Vance', 'Jo Castellan', 'Chris Bloom', 'Toni Marsh', 'Lee Abernathy'];
// ---------- Things that happen. on = fail / year / mid (during an interview). Every chance is printed.
// Outcomes: cash, line (rarity), bag, pay (times), prac, up (% of your chance), add (% points), doubt, roll, word (what you hear)
// owe = a promise that comes due at your next interview: at the start, or just before they decide ----------
C.EVENTS = {
  mate:   { on: 'fail', first: 1, who: 'mate', t: 'Your old flatmate calls', l: ['“How is the job thing going?”', 'Pretty bad, you say.', '“Next time they want a reference, let them call me. I do a great voice.”'], o: [{ b: 'Agree', d: '60%: he is wonderful, your chance goes up by half. 40%: he butchers it, and you lose a third.', owe: { at: 'end', who: 'mate', t: 'They call your flatmate', p: 60, y: { up: 50, word: '“Best manager I ever had,” he says, in a voice you have never heard. They believe every word.' }, n: { up: -33, word: 'He does the voice. Halfway through, he does a different voice. Then both voices disagree.' } } }, { b: 'Say you will manage', d: 'Nothing happens. He sounds hurt, in his own voice.' }] },
  jumper: { on: 'fail', who: 'mum', t: 'A parcel from your mother', l: ['It is a jumper. She knitted it for your next interview.', 'There is a reindeer on it. The reindeer is wearing a tie.'], o: [{ b: 'Wear it', d: '65%: they love it, +15%. 35%: they do not mention it, for an hour, and you lose 2 vibe.', owe: { at: 'start', who: 'mum', t: 'You are wearing the reindeer', p: 65, y: { add: 15, word: '“Is that… handmade?” They touch the sleeve. You are in.' }, n: { vibe: -2, word: 'They speak to the reindeer throughout.' } } }, { b: 'Put it in a drawer', d: 'She will ask.' }] },
  gregword:{ on: 'fail', who: 'greg', t: 'Greg heard', l: ['“Tough one,” he says. “I know people at the next place. I could put in a word.”', 'He does not say which word.'], o: [{ b: 'Let him', d: '50%: a good word, +20%. 50%: the word is “unstable.” −12%.', owe: { at: 'start', who: 'greg', t: 'Greg has been here before you', p: 50, y: { add: 20, word: '“Greg speaks very highly of you.” You did not know Greg could speak highly.' }, n: { add: -12, word: '“Greg told us about the crying,” they say. There was no crying. There is now.' } } }, { b: 'Say no thank you, Greg', d: 'He puts in a word anyway, about himself.' }] },
  suit:   { on: 'fail', who: 'land', t: 'Your landlord has a suit', l: ['It belonged to the previous tenant. He does not say where the previous tenant went.', '“Fits everyone,” he says.'], o: [{ b: 'Borrow it', d: 'Your next interview starts with +8%. 25%: the owner is in the room.', owe: { at: 'start', who: 'land', t: 'You are wearing the suit', p: 75, y: { add: 8, word: 'It fits. In the pocket is a ticket for a play from 1994.' }, n: { add: -15, word: '“That is my suit,” says the interviewer, quietly.' } } }, { b: 'Wear your own', d: 'Your own has a stain that looks like Portugal.' }] },
  mirror: { on: 'fail', who: 'mum', t: 'You cannot sleep', l: ['You replay it in the shower, and win. You are magnificent in the shower.'], o: [{ b: 'Rehearse until morning', d: '70%: you walk in with 3 vibe. 30%: you walk in exhausted, −8%.', owe: { at: 'start', who: 'you', t: 'You have been up since four', p: 70, y: { vibe: 3, word: 'You have said all of this before, to shampoo.' }, n: { add: -8, word: 'You say “goodbye” when you mean “hello.”' } } }, { b: 'Go to bed', d: 'You lie there, professionally.' }] },
  coach:  { on: 'fail', who: 'coach', need: 'shop', cash: 5, t: 'A career coach finds you online', l: ['“You did not make coffee,” she says. “You owned the coffee vertical.”', 'The first call is free. It is about the price of the second call.'], o: [{ b: 'Pay her $50K', d: 'One thing on your résumé counts for one more thing jobs want.', cost: 5, y: { tag: 1, word: 'She changes one word and closes the laptop.' } }, { b: 'Hang up', d: 'She sends you an invoice for the hello.' }] },
  hunter: { on: 'year', who: 'hunter', t: 'A recruiter slides in', l: ['“Hi FIRSTNAME, your background in FIELD is a perfect fit.”'], o: [{ b: 'Call back', d: '50%: a job two rungs up that is half as hard to get. 50%: it is about essential oils, and costs you $40K.', p: 50, y: { lead: 1, word: 'It is real. You check twice. It is in the paper this year.' }, n: { cash: -4, word: 'You now own four litres of lavender.' } }, { b: 'Mark as read', d: 'They will be back. They are always back.' }] },
  credit: { on: 'year', job: 1, who: 'greg', t: 'Greg took credit for your work', l: ['The slide had your typo in it. They applauded the typo.'], o: [{ b: 'Confront him', d: '45%: you get something better for your résumé. 55%: you cry a little, and carry that around.', p: 45, y: { line: 1, word: '“Fine,” he says, and forwards you the applause.' }, n: { bag: 1, word: 'He pats your shoulder. He says it is brave to show emotion.' } }, { b: 'Let it go, badly', d: 'You steal office supplies. +$40K.', y: { cash: 4, word: 'You own nine staplers now.' } }] },
  party:  { on: 'year', job: 1, who: 'boss2', t: 'Karaoke with leadership', l: ['The CFO has chosen a nine-minute song. There is a second microphone.'], o: [{ b: 'Join in', d: '55%: you are paid 25% more. 45%: there is a video.', p: 55, y: { pay: 1.25, word: 'You hit the note. Someone from payroll is crying.' }, n: { bag: 1, word: 'It has been viewed four hundred times. There are three hundred employees.' } }, { b: 'Hold the coats', d: 'You find $30K in one.', y: { cash: 3, word: 'It was that or the mints.' } }] },
  expense:{ on: 'year', job: 1, need: 'shop', who: 'boss3', t: 'Your expense report', l: ['It says “client dinner.” The client was you.'], o: [{ b: 'Submit it', d: '75%: +$90K. 25%: they notice, and you are paid 15% less.', p: 75, y: { cash: 9, word: 'Approved by someone who also dined with themselves.' }, n: { pay: .85, word: 'They have highlighted “dessert (strategic).”' } }, { b: 'Eat the cost', d: 'It was a good dinner.' }] },
  post:   { on: 'year', who: 'you', t: 'You held a door open today', l: ['There is a leadership lesson in it. You could post about this.'], o: [{ b: 'Post it', d: '50%: you go viral and add something to your résumé. 50%: your mother comments.', p: 50, y: { line: 0, word: '“Agree?” you wrote. Eleven thousand people agreed.' }, n: { bag: 1, word: '“So proud of my little tree,” she writes. With the photo from the school play.' } }, { b: 'Keep your dignity', d: 'Nobody will ever know about the door.' }] },
  ring:   { on: 'mid', who: 'mum', t: 'Your phone rings. It is your mother', l: ['It is very loud. The ringtone is a duck.'], o: [{ b: 'Answer it', d: '55%: they find it charming, +12%. 45%: they do not, −10%.', p: 55, y: { add: 12, word: '“Is that them?” she shouts. “Tell them you are very good!” They write it down.' }, n: { add: -10, word: 'She asks if you are eating. You are asked if you are finished.' } }, { b: 'Let it quack', d: 'You lose 1 vibe.', y: { vibe: -1, word: 'It quacks for a very long time.' } }] },
  spill:  { on: 'mid', who: 'none', t: 'They spill coffee on your résumé', l: ['It spreads slowly over your education.'], o: [{ b: 'Say it improves it', d: '65%: they laugh, +2 vibe. 35%: they do not, −2 vibe.', p: 65, y: { vibe: 2, word: 'They laugh. Properly. You feel the room change.' }, n: { vibe: -2, word: '“It does,” they say.' } }, { b: 'Hand them a tissue', d: '+3%.', y: { add: 3, word: 'It is a used tissue. They do not know that.' } }] },
  alarm:  { on: 'mid', who: 'none', t: 'The fire alarm goes off', l: ['Everyone stands in the car park. It is raining. You are next to the interviewer.'], o: [{ b: 'Keep selling', d: '50%: +15%. 50%: you lose 2 vibe.', p: 50, y: { add: 15, word: 'You pitch yourself under someone else’s umbrella. They hold it over you.' }, n: { vibe: -2, word: '“Can we just stand here,” they say.' } }, { b: 'Talk about the weather', d: 'You both calm down. +1 vibe.', y: { vibe: 1, word: 'It is wet, you agree. It is the most honest thing either of you has said today.' } }] },
  gregin: { on: 'mid', who: 'greg', t: 'Greg walks past the window', l: ['He waves. He does a small thumbs up. Then he shakes his head at the interviewer.'], o: [{ b: 'Say you taught him everything', d: '60%: +14%. 40%: they ask Greg, −12%.', p: 60, y: { add: 14, word: '“You trained GREG?” They sit up.' }, n: { add: -12, word: 'Greg is asked in. Greg has a different version.' } }, { b: 'Pretend not to know him', d: 'You lose 1 vibe.', y: { vibe: -1, word: 'He knocks on the glass and says your name.' } }] },
};
C.SCORE = [[10, 'They are only seeing you because they have to see three people.'], [20, 'They have read it. They have some questions, mostly “why.”'], [32, 'They have printed it out.'], [45, 'They have underlined your name.'], [999, 'They have already told someone about you.']];
C.NO = ['Two weeks. Nothing. You did get a leaflet about gutters.', 'Nothing. The postman has stopped making eye contact.', '“It was between you and one other person. We liked the other person.”', '“You were our second choice. There was no third.”', 'They wrote “yes”, then crossed it out. You can hold it up to the light.', '“You were perfect. The role is now a cupboard.”', '“We had 340 applicants. We are as upset as you are.”', '“We have chosen someone with more experience of being chosen.”', '“Dear [FIRST NAME], we felt a real connection.”', 'You ring to check the number works. It is their number. It works.', '“Unfortunately.” That is the whole letter.', '“This decision is final, and was made before the advert.”'];
C.CLOSE = ['They had the pen out. You can feel it.', '“Honestly? It was the font.”', 'Someone in that room fought for you. They lost.', '“So close. Please do not let that keep you up.” It will.'];
C.YES = ['“Can you start Monday? Can you have started last Monday?”', '“Congratulations. The other candidate read the contract.”', '“You’re hired. Please stop writing.”', '“Come in. Bring identification and a chair.”', '“We were moved. We cannot say by which part.”'];
C.SURE = ['They never stood a chance.', '“We have cancelled the other interviews. And the other candidates.”', '“Name your price. No, lower.”', 'They framed it.'];
C.WAIVED = ['Your mother called ahead.', 'The interviewer works for your uncle.', 'They remember you from the boat.', 'Your name was already on the door.', 'They asked one question: how is your father?', 'The other candidates were thanked for their time.', 'HR described the process as “a formality, sir.”', 'You were at school with the building.', 'The chair was already warm.'];
C.MERIT = ['your 5 a.m. routine', 'cold showers', 'a firm handshake', 'your podcast', 'grit', 'never once asking for help', 'journaling', 'reading the first third of many books'];
C.ACH = {
  hired:  { n: 'Gainfully employed', d: 'Get a job.', w: 2 }, thrown: { n: 'It was your old profile', d: 'Get thrown out of an interview.', w: 2 }, liar: { n: 'Creative with dates', d: 'Get hired after 3 pieces of bullshit in one interview.', w: 6 }, saint: { n: 'Painfully honest', d: 'Get hired as a Team lead or higher without a single lie in that interview.', w: 10 },
  sure:   { n: 'It was never in doubt', d: 'Reach 100%.', w: 4 }, skip: { n: 'They would take two of you', d: 'Be hired at 200% or more.', w: 10 }, one: { n: 'Was it something I said', d: 'Get hired after a single answer.', w: 6 }, long: { n: 'Talked past the goodbye', d: 'Keep talking until they run out of time.', w: 6 }, bril: { n: 'They forgot the pen', d: 'Give two brilliant answers in a row.', w: 5 },
  odds:   { n: 'Statistically unwise', d: 'Get a job at 15% or less.', w: 8 }, robbed: { n: 'It was between you and one other person', d: 'Be turned down at 85% or more.', w: 8 }, great: { n: 'Hired on paper', d: 'Start an interview at 50% or more.', w: 8 }, vibing: { n: 'Same star sign', d: 'Really vibe with an interviewer.', w: 6 }, league: { n: 'Punching up', d: 'Get a job that was out of your league.', w: 12 },
  raise:  { n: 'Knows their worth', d: 'Talk your own boss up by half.', w: 5 }, raise2: { n: 'Knows everyone’s worth', d: 'Get your own boss to pay you three times as much.', w: 20 }, fired: { n: 'Did not know their worth', d: 'Ask your boss for more until they walk out.', w: 6 }, rich: { n: 'Comfortable, they say', d: 'Earn $1M in one year.', w: 12 },
  lead:   { n: 'People person', d: 'Become a Team lead.', w: 6 }, dir: { n: 'Leans back in chair', d: 'Become a Director.', w: 12 }, ceo: { n: 'Self-made', d: 'Become Chief executive.', w: 40 }, young: { n: '40 under 40', d: 'Become Chief executive before you are 40.', w: 40 }, births: { n: 'Seen every ceiling', d: 'Be born under 10 different conditions.', w: 20 },
};
C.MERIT = ['your 5 a.m. routine', 'cold showers', 'a firm handshake', 'your podcast', 'grit', 'never once asking for help', 'journaling', 'reading the first third of many books'];
root.C = C;
if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);

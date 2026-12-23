// All game data. The game is one slot machine: your résumé is on the reels, and every pull
// adds wow: the closer to what the job wants, the higher your chance, until three mistakes ruin the letter.
// Classic script (works from file://) that also loads in Node for tests.
(function (root) {
const C = {};
// ---------- What can be on your résumé. v = wow it adds, r = rarity (null = never found) ----------
C.SYM = {
  coffee: { n: 'Coffee', v: 3, r: null, f: 'People have finished it.' },
  email:  { n: 'Emails', v: 4, r: 0, f: 'Some of them answered twice.' },
  plates: { n: 'Four plates', v: 5, r: 0, f: 'Five, if angry.' },
  sofa:   { n: 'Moved a sofa', v: 6, r: 0, f: 'It was not your sofa.' },
  meeting:{ n: 'Meetings', v: 7, r: 0, f: 'You looked awake.' },
  sheet:  { n: 'Spreadsheet', v: 8, r: 0, f: 'final_v7_REAL_final(2)' },
  shake:  { n: 'Handshake', v: 4, r: 0, d: 'Everything else in the pull adds 3 more.', f: 'Firm, but not weird.' },
  pizza:  { n: 'Pizza party', v: 3, r: 0, d: 'Three or more: ×4 on top.', f: 'In lieu of a raise.' },
  stapler:{ n: 'Own stapler', v: 5, r: 0, d: 'Pays $1 every time it lands.', f: 'Do not look under it.' },
  course: { n: 'Online course', v: 10, r: 1, f: 'Half of it.' },
  tie:    { n: 'Power tie', v: 13, r: 1, f: 'A small leash you buy yourself.' },
  kpi:    { n: 'KPI', v: 6, r: 1, d: 'Adds 1 more for good every time it lands.', f: 'The line goes up. Nobody asks which line.' },
  axe:    { n: 'Restructuring', v: 9, r: 1, d: 'Takes away a strike.', f: 'There were survivors.' },
  degree: { n: 'Degree', v: 20, r: 1, d: 'Costs $1 every time it lands.', f: 'Paid off by 2061.' },
  buzz:   { n: 'Synergy', v: 5, r: 2, d: 'Wild. Matches anything.', f: 'Across verticals.' },
  golf:   { n: 'Golf', v: 8, r: 2, d: 'Doubles the whole pull.', f: 'Badly, with the right people.' },
  board:  { n: 'A board seat', v: 32, r: 2, f: 'Nobody has asked which board.' },
  nepo:   { n: 'Knows someone', v: 60, r: 3, f: 'Congratulations on earning this.' },
  // mistakes: each one that lands is a strike
  typo:   { n: 'Typo', bad: 1, r: null, f: 'Dear Sir or Madman.' },
  door:   { n: 'Apologised to a door', bad: 1, bag: 1, r: null, f: 'It did not accept.' },
  play:   { n: 'The school play', bad: 1, bag: 1, r: null, f: 'You were a tree. You had notes.' },
  wave:   { n: 'Waved at a stranger', bad: 1, bag: 1, r: null, f: 'He was waving at someone else. In 2014.' },
  oven:   { n: 'Checks the oven', bad: 1, bag: 1, r: null, f: 'You do not own an oven.' },
  bee:    { n: 'Lost a spelling bee', bad: 1, bag: 1, r: null, f: 'The word was “rhubarb.”' },
  dad:    { n: '“We’ll see”', bad: 1, bag: 1, r: null, f: 'Your father, 2009. You are still seeing.' },
  tired:  { n: 'Tired', bad: 1, bag: 1, r: null, f: 'In a way that sleep does not touch.' },
};
C.BAGS = Object.keys(C.SYM).filter(k => C.SYM[k].bag);
C.START = { coffee: 3, email: 3, plates: 2, sofa: 1, sheet: 1, shake: 1, door: 1, play: 1 };
C.MATCH = { 2: 2, 22: 3, 3: 4, 32: 6, 4: 10, 5: 25 }; // alike -> times the whole pull
C.MATCHN = { 2: 'Two alike', 22: 'Two pairs', 3: 'Three alike', 32: 'Full house', 4: 'Four alike', 5: 'FIVE ALIKE' };
C.RAR = ['Common', 'Uncommon', 'Rare', 'Unfair'];

// ---------- Perks ----------
C.PERK = {
  pong:   { n: 'Ping-pong table', r: 0, $: 6, d: '+5 wow every pull.', f: 'Untouched since the photo shoot.' },
  barista:{ n: 'Good coffee machine', r: 0, $: 6, d: 'Coffee adds 6 more.', f: 'Cheaper than letting you go home.' },
  reply:  { n: 'Reply-all', r: 0, $: 6, d: 'Emails add 5 more.', f: 'Please remove me from this thread.' },
  foot:   { n: 'Foot in the door', r: 0, $: 6, d: 'Every job wants 15% less.', f: 'It is bruised, but it is in.' },
  opener: { n: 'Strong opening line', r: 0, $: 6, d: 'The first pull of a letter counts double.', f: '“You do not know me, but.”' },
  side:   { n: 'Side hustle', r: 0, $: 5, d: '+$2 every year.', f: 'Passive income, actively.' },
  follow: { n: 'Follow-up email', r: 0, $: 5, d: 'Every no helps your next letter twice as much.', f: 'Just floating this to the top of your inbox.' },
  round:  { n: 'Well-rounded', r: 0, $: 6, d: '×2 when nothing in the pull matches and there is no mistake.', f: 'Bad at several things.' },
  spell:  { n: 'Spellcheck', r: 1, $: 9, d: 'The first two pulls add no typos.', f: 'It suggests “ducking.”' },
  skin:   { n: 'Thick skin', r: 1, $: 10, d: 'You get a fourth strike.', f: 'Growth mindset. Shrinking everything else.' },
  proof:  { n: 'A friend who proofreads', r: 1, $: 9, d: '25% of mistakes are caught in time.', f: 'They also have notes about your life.' },
  brand:  { n: 'Personal brand', r: 1, $: 9, d: 'Two alike and two pairs count ×1.5 more.', f: 'You are a product. Nobody has reviewed you.' },
  panic:  { n: 'Deadline panic', r: 1, $: 9, d: 'One strike from ruin, every pull counts double.', f: 'The only project management that works.' },
  imp:    { n: 'Impostor syndrome', r: 1, $: 8, d: '+8 wow every pull for each strike.', f: 'Finally, a use for it.' },
  stock:  { n: 'Seniority', r: 1, $: 8, d: '+2 wow every pull for each job you have had.', f: 'You remember when this was all fax.' },
  tongue: { n: 'Silver tongue', r: 1, $: 8, need: 'lie', d: 'Exaggerating works 15% more often.', f: 'Technically I was in the building.' },
  burner: { n: 'Burner phone', r: 1, $: 7, need: 'refs', d: 'References come through 15% more often.', f: 'Yes, this is their former manager. Hello.' },
  flow:   { n: 'Noise-cancelling headphones', r: 1, $: 8, need: 'zone', d: 'The zone comes 4 pulls sooner.', f: 'Greg is still there. But quieter.' },
  deep:   { n: 'Do not disturb', r: 1, $: 8, need: 'zone', d: 'The zone lasts 2 pulls longer.', f: 'They will disturb you to ask about it.' },
  hopper: { n: 'Job hopper', r: 1, $: 10, d: 'You leave every job a year sooner.', f: 'Loyalty is a two-way street with one lane.' },
  haggle: { n: 'Good at haggling', r: 1, $: 9, d: 'Welcome packs are bigger.', f: 'You asked for a plant. You got two.' },
  syn:    { n: 'Synergy', r: 2, $: 14, d: '×2 on three alike or better.', f: 'Nobody knows. Nobody will ask.' },
  vuln:   { n: 'Vulnerable leadership', r: 2, $: 13, d: 'Baggage still counts as a strike, but adds 25 wow.', f: 'I cried in a meeting and here is what it taught me about B2B.' },
  rubber: { n: 'Rubber stamp', r: 2, $: 14, d: 'At 100% or more, pulls add half as much again.', f: 'It says APPROVED. It does not say by whom.' },
  double: { n: 'Speaks in the plural', r: 2, $: 14, d: '×1.5 every pull.', f: 'We are pleased to be us.' },
  name:   { n: 'Famous surname', r: 3, $: 20, d: '×1.8 every pull.', f: 'No relation. (Relation.)' },
};

// ---------- The ladder ----------
C.JOBS = ['Unpaid intern', 'Temp', 'Junior associate', 'Associate', 'Senior associate', 'Team lead', 'Middle manager', 'Director', 'Vice president', 'Senior vice president', 'Chief of staff', 'Chief executive'];
C.ENDLESS = ['Chairman', 'Chairman emeritus', 'Founder in residence', 'Advisor to several wars', 'Name of a stadium', 'Voice in the elevator', 'Head in a jar', 'Index fund'];
C.NEED = [45, 80, 160, 320, 850, 1700, 3200, 6000, 14000, 28000, 55000, 105000]; // wow it takes to be 100% sure of the job
C.BASE = [15, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0]; // % everybody starts with
C.PAY = [1, 2, 2, 3, 3, 4, 5, 6, 8, 10, 12, 15]; // $ a year

// ---------- Who is hiring. want = times what the job asks for, pay = times the bonus ----------
C.CO = {
  plain: { n: ['Dobbs & Son', 'Pruitt Brothers', 'Harkness Ltd', 'Meridian Desk'], k: 'Ordinary company', want: 1, pay: 1, d: 'Beige, but honest about it.' },
  start: { n: ['Blorply', 'Hummn', 'Zestify', 'Snackr'], k: 'Startup', want: 1.15, pay: .5, chest: 1, d: 'Bigger welcome pack. The dog is on the board.' },
  ngo:   { n: ['Hearts & Minutes', 'The Caring Fund', 'Hope Logistics'], k: 'Nonprofit', want: 0.8, pay: .3, d: 'Easy to like. Pays in meaning.' },
  gov:   { n: ['Bureau of Forms', 'Dept. of Departments', 'Ministry of Lanyards'], k: 'Government', want: 1.15, pay: 1, notypo: 3, d: 'Nobody reads closely. No typos in the first three pulls.' },
  bank:  { n: ['Grift & Sterling', 'Pillar Capital', 'Mammon Partners'], k: 'Bank', want: 1.4, pay: 3, d: 'Triple bonus. Pays like it is sorry.' },
  fam:   { n: ['Old Man Harkness', 'Uncle Pim’s Pumps', 'Vander Family Doors'], k: 'Family business', want: 0.75, pay: 1, strikes: -1, d: 'Easily offended: one strike fewer.' },
  agency:{ n: ['Loud Ideas', 'Studio Studio', 'The Kerning Room'], k: 'Agency', want: 1.2, pay: 1, match: 1.5, d: 'Loves a theme. Anything that matches counts half as much again.' },
  coin:  { n: ['MoonLedger', 'TrustMeCoin', 'Bagholdr'], k: 'Crypto firm', want: 0.7, pay: 2, coin: 1, d: 'Hires anyone. 50% chance the bonus is imaginary.' },
  liar:  { n: ['Deckard Slide & Co', 'McBland', 'Bain-Adjacent'], k: 'Consultancy', want: 1.15, pay: 1.5, lie: 25, d: 'Exaggerating works 25% more often here. It is the job.' },
  bot:   { n: ['TalentSieve', 'HireBot', 'Résumatic'], k: 'Reads by robot', want: 1.1, pay: 1, flat: 8, d: 'Counts words. +8 wow every pull.' },
};

// ---------- References: each can be called once a year. p = % it goes well, y = times the wow in the letter ----------
C.REF = {
  mum:   { n: 'Your mother', p: 75, y: 1.2, d: 'Uses a different surname. Cries a little.' },
  mate:  { n: 'Former flatmate', p: 60, y: 1.35, d: 'Does a voice.' },
  land:  { n: 'Your landlord', p: 50, y: 1.5, d: 'Wants you employed more than anyone.' },
  greg:  { n: 'Greg', p: 65, y: 1.5, $: 6, d: 'Says you report to him. You do not. Yet.' },
  prof:  { n: 'A professor', p: 85, y: 1.35, $: 8, d: 'Remembers a student. Possibly you.' },
  actor: { n: 'A hired actor', p: 55, y: 2, $: 10, d: 'Improvises.' },
  priest:{ n: 'Your priest', p: 95, y: 1.4, $: 11, d: 'Very convincing. Looks at you afterwards.' },
  club:  { n: 'Someone from the club', p: 80, y: 1.8, $: 16, d: 'Has never met you. Thinks you are terrific.' },
  twin:  { n: 'Your twin', p: 80, y: 1.4, d: 'Answers to your name.' },
  uncle: { n: 'Your godfather, a chairman', p: 92, y: 1.8, d: 'Inherited.' },
  dad:   { n: 'Your father, who owns the building', p: 99, y: 3, d: 'Inherited.' },
};

// ---------- Birth conditions. w = weight, g = good/mixed/bad (family tilts it) ----------
C.COND = {
  tall:   { n: 'Tall', w: 9, g: 1, d: 'Every job wants 12% less.', f: 'There are studies. This is all they say.', want: .88 },
  middle: { n: 'Middle child', w: 9, g: 1, d: 'Start with 2 bottles of Tipp-Ex.', f: 'You are used to being corrected.', tipp: 2 },
  looks:  { n: 'Good-looking', w: 8, g: 1, d: 'Start with 2 extra Handshakes.', f: 'People assume you are also kind.', add: { shake: 2 } },
  gifted: { n: 'Gifted child', w: 8, g: 0, d: 'Start with a Degree. Also start Tired.', f: 'Read at three. Done by nine.', add: { degree: 1, tired: 1 } },
  first:  { n: 'Firstborn', w: 8, g: 1, d: 'Start working at 20.', f: 'They had a plan for you. It was laminated.', age: -2 },
  slump:  { n: 'Born in a recession', w: 9, g: -1, d: 'Every job wants 12% more. Every no helps twice as much.', f: 'Nobody expected much, and the crib was leased.', want: 1.12, pity: 2 },
  monday: { n: 'Born on a Monday', w: 9, g: -1, d: 'Two extra pieces of baggage, and $8.', f: 'They came with the hospital bracelet.', bags: 2, cash: 8 },
  late:   { n: 'Two weeks overdue', w: 7, g: 0, d: 'Start working at 26. +4 wow every pull.', f: 'You had a deadline and chose drama.', age: 4, flat: 4 },
  twin:   { n: 'Twin', w: 6, g: 1, need: 'refs', d: 'Your twin is a reference.', f: 'Has pretended to be you. Did better.', ref: 'twin' },
  liar:   { n: 'Born liar', w: 7, g: 1, need: 'lie', d: 'Exaggerating works 12% more often.', f: 'Your first word was “allegedly.”', lie: 12 },
  honest: { n: 'Raised by honest people', w: 7, g: -1, need: 'lie', d: 'You cannot exaggerate. +3 wow every pull.', f: 'They meant well. That was the problem.', flat: 3, nolie: 1 },
  minimal:{ n: 'Raised by minimalists', w: 7, g: 0, d: 'Start with 5 fewer lines on your résumé.', f: 'Your crib had no sides. It was a concept.', trim: 5 },
  swap:   { n: 'Switched at birth', w: 5, g: 1, max: 1, d: 'Start with a Power tie and $8.', f: 'Somewhere a banker’s real child is good with engines.', add: { tie: 1 }, cash: 8 },
  course: { n: 'Born on the ninth hole', w: 8, g: 1, min: 2, d: 'Start with Golf.', f: 'Your father finished the round.', add: { golf: 1 } },
  chair:  { n: 'Born in a boardroom', w: 7, g: 1, min: 3, d: 'Start with Knows someone.', f: 'The motion to name you passed unanimously.', add: { nepo: 1 } },
  tower:  { n: 'Named after the building', w: 7, g: 1, min: 4, d: 'Every job wants 40% less.', f: 'Or the building after you. The lawyers are checking.', want: .6 },
};
C.CLASS = [
  { n: 'Nobody', fa: 0, par: 'Two tired people' }, { n: 'Respectable', fa: 8, par: 'A dental hygienist and a man with a van' }, { n: 'Comfortable', fa: 15, par: 'An orthodontist and a landlord' },
  { n: 'Well connected', fa: 24, par: 'A judge and someone who “sits on things”' }, { n: 'Old money', fa: 36, par: 'A surname and a slightly older surname' }, { n: 'Dynasty', fa: 52, par: 'A holding company' },
];
C.INH = {
  family: { n: 'A better family', max: 5, c: [12, 30, 65, 130, 240], d: 'Every letter starts higher, because of who your father is.', e: l => C.CLASS[l].n + ', +' + C.CLASS[l].fa + '%' },
  trust:  { n: 'Trust fund', max: 5, c: [5, 12, 25, 50, 90], d: 'Start each life with $5 more.', e: l => '$' + l * 5 },
  pa:     { n: 'A private secretary', max: 3, c: [8, 25, 60], d: 'Start each life with a bottle of Tipp-Ex, for mistakes.', e: l => l + (l === 1 ? ' bottle' : ' bottles') },
  tutor:  { n: 'A happy childhood', max: 1, c: [15], d: 'Start without baggage.', e: () => 'nothing to work through' },
  school: { n: 'Good school', max: 3, c: [14, 40, 100], runs: 2, d: 'Start with a better résumé.', e: l => ['', 'tie', 'tie and degree', 'tie, degree and golf'][l] },
  years:  { n: 'A desk job for life', max: 3, c: [20, 55, 130], runs: 2, d: 'Retire 3 years later. It is not like you lift things.', e: l => 'at ' + (65 + 3 * l) },
  luck:   { n: 'Expensive taste', max: 3, c: [18, 50, 120], runs: 2, d: 'Welcome packs are bigger more often.', e: l => '+' + l },
  fund:   { n: 'Index fund', max: 10, c: [15, 30, 60, 110, 190, 300, 460, 700, 1000, 1500], runs: 2, d: 'Wealth grows by itself, even while the game is closed (up to 24 hours).', e: l => C.FUND[l] + ' an hour' },
  god:    { n: 'Family references', max: 2, c: [25, 90], runs: 2, need: 'refs', d: 'A godfather who is a chairman. Then a father who owns the building.', e: l => l > 1 ? 'both' : 'godfather' },
  waive:  { n: 'They were expecting you', max: 6, c: [20, 35, 60, 100, 160, 260], runs: 3, d: 'Your first jobs need no letter. Someone called ahead.', e: l => l + (l === 1 ? ' job' : ' jobs') },
  estate: { n: 'Estate planning', max: 5, c: [30, 65, 130, 240, 420], runs: 4, d: 'Leave 15% more behind.', e: l => '+' + l * 15 + '%' },
  spoon:  { n: 'Silver spoon', max: 1, c: [220], runs: 5, d: 'Start with Knows someone on your résumé. It was always there.', e: () => 'in mouth' },
};
C.FUND = [0, 3, 6, 11, 18, 28, 42, 60, 85, 120, 170];
C.ECO = [
  { n: 'Golden age', s: 1, w: 1, d: 'One salary bought a house. Enjoy it.' }, { n: 'Soft landing', s: 1.25, w: 1.5, d: 'Better jobs are 25% harder.' }, { n: 'Hiring freeze', s: 1.5, w: 2.2, n1: 1, d: '50% harder, and one opening fewer every year.' },
  { n: 'Headwinds', s: 1.9, n1: 1, w: 3.2, d: '90% harder, one opening fewer.' }, { n: 'Recession', s: 2.5, n1: 1, w: 5, d: '150% harder, one opening fewer.' }, { n: 'Unprecedented times', s: 3.4, n1: 1, w: 8, d: '240% harder, one opening fewer. This has all happened before.' },
];
C.UNLOCK = { shop: 1, lie: 2, refs: 3, zone: 4 }; // jobs landed before it appears
// ---------- Story. Each scene is shown once per save ----------
C.PROLOGUE = [
  { art: 'birth', t: 'You are born', l: ['It is a Tuesday. Your parents are tired.', 'The nurse asks what you have to your name. Your mother checks. Nothing.'], b: 'Grow up' },
  { art: 'table', t: 'Twenty-two years later', l: ['You have a chair, a kettle, and forty-three years until retirement.', 'You may as well see how far up it goes.'], b: 'Find work' },
  { art: 'resume', t: 'So you write a résumé', l: ['This is everything you have ever done, and how much it wows people.', 'The two at the bottom are also true.'], b: 'Look at the job ads' },
];
C.STORY = {
  ruin: { art: 'table', t: 'You read it back', l: ['Three mistakes, one of them about a door. You cannot send this.', 'The more you add, the more tired you get, and the more goes wrong. Knowing when to stop is most of it.'], b: 'Start on another one' },
  1: { art: 'office', t: 'You have a job', l: ['It pays almost nothing. They mention this twice.', 'Almost nothing is not nothing. Every year you can spend it on making yourself look better.'], b: 'Look better' },
  2: { art: 'greg', t: 'You meet Greg', l: ['Greg started the same day as you. Greg already has a desk.', 'He says he never gets nervous writing letters. He says he “just adds a bit.”'], b: 'Ask what he means' },
  lie: { art: 'table', t: 'You could add a bit', l: ['After any pull you can exaggerate it. If it works, it counts twice.', 'If it does not, it is a mistake like any other. Nobody checks these. That is to say, somebody might.'], b: 'Stay a good person, for now' },
  refs: { art: 'refs', t: 'The form has a box for references', l: ['People who will say you are good. You go through your phone. It does not take long.', 'You can call each of them once a year.'], b: 'Write down all three' },
  3: { art: 'phone', t: 'Your mother tells the neighbours', l: ['She says you are “in business.” You have not corrected her.', 'Your flatmate asks if you are hiring.'], b: 'Say you will see' },
  4: { art: 'greg', t: 'Greg is your boss now', l: ['He says it is weird for him too.', 'That night you write like someone who has nothing left to lose. For a moment, nothing can go wrong.'], b: 'Remember that feeling' },
  5: { art: 'office', t: 'You have a door', l: ['You close it, to see how that feels.', 'You are senior enough for people to stop talking when you walk in.'], b: 'Open it again' },
  6: { art: 'greg', t: 'Greg reports to you', l: ['Neither of you mentions it. He brings you a coffee.', 'It is a very good coffee. You wonder what he wants.'], b: 'Drink it anyway' },
  7: { art: 'phone', t: 'Your landlord calls', l: ['He saw you in the trade press. He has always believed in you, he says, and raises the rent.', 'You could buy the building. It is a strange thought. You keep it.'], b: 'Keep it' },
  8: { art: 'greg', t: 'You let Greg go', l: ['It took nine minutes. He asked if you would be a reference.', 'You said of course. You have already forgotten the question.'], b: 'Take the lift up' },
  old: { art: 'phone', t: 'A brochure arrives', l: ['Two people with white teeth are laughing at a boat. It is about retirement.', 'Ten years left. One rung at a time will not get you there. A letter that goes past 200% skips one.'], b: 'Put it in a drawer' },
  retire: { art: 'office', t: 'There is a cake', l: ['It has your name on it, almost spelled right. Greg sends a card with the price still on.', 'You leave something behind. Not much. More than you were given.'], b: 'Take a slice for the road' },
  rebirth: { art: 'birth', t: 'Your child is born', l: ['They have your eyes, and slightly more than nothing.', 'This is how it works, it turns out. Not in one life.'], b: 'Begin again' },
  father: { art: 'phone', t: 'They have heard of your father', l: ['Your letters now start with a chance before you have written a word.', 'You will tell everyone you got here on your own. You will half believe it.'], b: 'Believe it' },
};
C.HINTS = {
  board: 'Pick any of them, love. The better the job, the more they want to be wowed.',
  pull: 'Go on, give it a pull. Whatever comes up goes in the letter.',
  push: 'You could send it now. Or pull again and make it better. Three mistakes and it goes in the bin, mind.',
  over: 'Past 100% they have to say yes! Anything on top gets you a bigger welcome pack. At 200% you skip a job entirely.',
  shop: 'There is money to spend, further down. You can buy one perk a year. And do get rid of that door business.',
  lie: 'You can exaggerate what you just wrote. I did not raise a liar, but I did raise a realist.',
  refs: 'Ring me! It works out most of the time. Best to ring when there is already something good in there.',
  zone: 'That bar at the bottom fills up as you go. When it is full, you cannot put a foot wrong for a few pulls.',
  tipp: 'You have some Tipp-Ex. It takes away one mistake. Save it for a good one.',
  born: 'Everyone is dealt one of these at birth. You do not get to choose. You get to live with it.',
  will: 'Spend what you were left. It stays in the family, so every next life starts a bit further up.',
};

// ---------- What you hear back ----------
C.NO = ['Two weeks. Nothing. You did get a leaflet about gutters.', 'Nothing. The postman has stopped making eye contact.', '“It was between you and one other person. We liked the other person.”', '“You were our second choice. There was no third.”', 'They wrote “yes”, then crossed it out. You can hold it up to the light.', '“You were perfect. The role is now a cupboard.”', '“We had 340 applicants. We are as upset as you are.”', '“We have chosen someone with more experience of being chosen.”', '“Dear [FIRST NAME], we felt a real connection.”', 'You ring to check the number works. It is their number. It works.', '“Unfortunately.” That is the whole letter.', '“This decision is final, and was made before the advert.”'];
C.CLOSE = ['They had the pen out. You can feel it.', '“Honestly? It was the font.”', 'Someone in that room fought for you. They lost.', '“So close. Please do not let that keep you up.” It will.'];
C.YES = ['“Can you start Monday? Can you have started last Monday?”', '“Congratulations. The other candidate read the contract.”', '“You’re hired. Please stop writing.”', '“Come in. Bring identification and a chair.”', '“We were moved. We cannot say by which part.”'];
C.SURE = ['They never stood a chance.', '“We have cancelled the other interviews. And the other candidates.”', '“Name your price. No, lower.”', 'They framed it.'];
C.RUIN = ['You called the manager “mum.” In writing.', 'It is addressed to your ex. It has always been addressed to your ex.', 'Paragraph two is about the oven.', 'You spelled your own name wrong, twice, differently.', 'It says “sent from my bath.”', 'You attached the wrong file. It is a poem.'];
C.WOWS = [[.04, ''], [.12, 'Fine.'], [.25, 'Nice.'], [.5, 'Oh, that’s good.'], [1, 'WOW'], [2, 'VISIONARY'], [1e9, 'DISRUPTION']];
C.WAIVED = ['Your mother called ahead.', 'The interviewer works for your uncle.', 'They remember you from the boat.', 'Your name was already on the door.', 'They asked one question: how is your father?', 'The other candidates were thanked for their time.', 'HR described the process as “a formality, sir.”', 'You were at school with the building.', 'The chair was already warm.'];
C.MERIT = ['your 5 a.m. routine', 'cold showers', 'a firm handshake', 'your podcast', 'grit', 'never once asking for help', 'journaling', 'reading the first third of many books'];
C.ACH = {
  hired:  { n: 'Gainfully employed', d: 'Get a job.', w: 2 }, ruin: { n: 'Dear Sir or Madman', d: 'Ruin a letter.', w: 2 }, three: { n: 'On message', d: 'Land three alike.', w: 2 }, four: { n: 'Personal brand', d: 'Land four alike.', w: 8 }, five: { n: 'Groupthink', d: 'Land five alike.', w: 25 },
  sure:   { n: 'Overqualified', d: 'Send a letter at 100% or more.', w: 4 }, skip: { n: 'Fast track', d: 'Skip a rung with a 200% letter.', w: 8 }, big: { n: 'They framed it', d: 'Write a letter of 300%.', w: 15 }, one: { n: 'Opening line', d: 'Go from nothing to 100% in one pull.', w: 12 },
  odds:   { n: 'Statistically unwise', d: 'Get a job with a chance of 10% or less.', w: 10 }, robbed: { n: 'It was between you and one other person', d: 'Be turned down at 85% or more.', w: 8 }, pack5: { n: 'There is more?', d: 'Get five things in one welcome pack.', w: 6 }, edge: { n: 'One strike from ruin', d: 'Pull four times in one letter with one strike left.', w: 8 },
  liar:   { n: 'Creative with dates', d: 'Exaggerate successfully 3 times in one letter.', w: 8 }, clean: { n: 'Nothing to work through', d: 'Have no baggage left at all.', w: 6 }, k1: { n: 'Key contributor', d: '1,000 wow in one pull.', w: 6 }, k10: { n: 'Too big to fail', d: '10,000 wow in one pull.', w: 25 },
  lead:   { n: 'People person', d: 'Become a Team lead.', w: 6 }, dir: { n: 'Leans back in chair', d: 'Become a Director.', w: 12 }, ceo: { n: 'Self-made', d: 'Become Chief executive.', w: 40 }, young: { n: '40 under 40', d: 'Become Chief executive before you are 40.', w: 40 }, births: { n: 'Seen every ceiling', d: 'Be born under 10 different conditions.', w: 20 },
};
C.MERIT = ['your 5 a.m. routine', 'cold showers', 'a firm handshake', 'your podcast', 'grit', 'never once asking for help', 'journaling', 'reading the first third of many books'];
root.C = C;
if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);

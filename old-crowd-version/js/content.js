// All game data: résumé lines, baggage, perks, employers, handicaps, births, inheritance, story, copy.
// The whole game is one crowd of 100 people. Everything here moves people between four groups:
//   y = say yes, n = send a kind no, l = laugh at you. The rest never answer.
// Classic script (works from file://) that also loads in Node for tests.
(function (root) {
const C = {};
C.KIND = { work: 'Work', brains: 'Brains', charm: 'Charm', any: 'Anything', bag: 'Baggage' };
C.WANTS = { work: 'hard-working', brains: 'bright', charm: 'good with people' };

// ---------- Résumé lines. s = how it reads in a letter, r = rarity (null = never offered) ----------
C.LINE = {
  coffee: { n: 'Makes coffee', k: 'work', y: 3, r: null, s: 'I make *coffee*. People have finished it.' },
  email:  { n: 'Answers emails', k: 'work', y: 3, r: null, s: 'I answer *emails*, some of them twice.' },
  sofa:   { n: 'Moved a sofa', k: 'work', y: 2, n2: 6, r: 0, s: 'I once helped a neighbour move a *sofa*.' },
  sheet:  { n: 'Spreadsheet', k: 'brains', y: 6, r: 0, s: 'I have opened a *spreadsheet*, and closed it again.' },
  swim:   { n: 'Swimming certificate', k: 'brains', y: 3, r: null, s: 'I hold a *swimming certificate* (25 metres).' },
  shake:  { n: 'Firm handshake', k: 'charm', y: 2, n2: 8, r: 0, s: 'My *handshake* is firm, but not weird.' },
  plates: { n: 'Carries four plates', k: 'charm', y: 5, r: 0, s: 'I can carry *four plates*. Five, if I am angry.' },
  meeting:{ n: 'Attends meetings', k: 'work', y: 6, r: 0, s: 'I have sat through *meetings* and looked awake.' },
  course: { n: 'Half an online course', k: 'brains', y: 7, l: 1, r: 0, s: 'I completed *half of an online course* on leadership.' },
  pizza:  { n: 'Ran a pizza party', k: 'charm', y: 4, n2: 6, r: 0, s: 'I organised a *pizza party* instead of a raise.' },
  stapler:{ n: 'Own stapler', k: 'work', y: 8, l: 3, r: 0, s: 'I bring my own *stapler*. Do not look under it.' },
  tie:    { n: 'Power tie', k: 'charm', y: 9, r: 1, s: 'I own a *tie* that has closed deals.' },
  degree: { n: 'Degree', k: 'brains', y: 10, r: 1, s: 'I have a *degree*, and will have paid for it by 2061.' },
  kpi:    { n: 'Moved a KPI', k: 'work', y: 6, r: 1, grow: 1, s: 'I moved a *KPI*. It has kept moving.', d: 'Gains +1 yes for good every time you mail it.' },
  axe:    { n: 'Led a restructuring', k: 'work', y: 12, l: 4, r: 1, s: 'I led a *restructuring*. There were survivors.' },
  growth: { n: 'Personal growth', k: 'charm', y: 9, r: null, s: 'I have done a lot of *personal growth*, and will now describe it.' },
  buzz:   { n: 'Synergy', k: 'any', y: 6, r: 2, s: 'I leverage *synergy* across verticals.', d: 'Counts as every kind.' },
  golf:   { n: 'Plays golf', k: 'charm', y: 14, r: 2, s: 'I play *golf*, badly, with the right people.' },
  board:  { n: 'Sits on a board', k: 'brains', y: 14, l: 2, r: 2, s: 'I sit on a *board*. Nobody has asked which.' },
  nepo:   { n: 'Knows someone', k: 'charm', y: 24, r: 3, s: 'I believe *you know my uncle*.' },
};
// ---------- Emotional baggage ----------
C.BAG = {
  door:   { n: 'Apologised to a door', y: -4, l: 3, s: 'I once *apologised to a door*.' },
  play:   { n: 'The school play', y: -4, l: 4, s: 'I still bring up *the school play*.' },
  worry:  { n: '“No worries”', y: -6, l: 1, s: 'I say *“no worries”* while visibly worried.' },
  shower: { n: 'Rehearsed in the shower', y: -4, l: 2, iv: 8, s: 'I have *rehearsed this* in the shower.', d: 'In interviews it gives +8 yes instead.' },
  wave:   { n: 'Waved at a stranger', y: -3, l: 5, s: 'I waved at a man who was *waving at someone else*. In 2014.' },
  list:   { n: 'Keeps a list', y: -5, l: 3, per: 2, s: 'I keep a *list of people* who did not wave back.', d: '+2 yes for every time this employer has turned you down.' },
  bee:    { n: 'Peaked at a spelling bee', y: -6, l: 1, with: 'brains', s: 'I peaked at a *spelling bee*. The word was “rhubarb.”', d: '+9 yes if a Brains line is in the same letter.' },
  tall:   { n: 'Told “you’re very tall”', y: -2, l: 6, s: 'Someone once said *I was tall*, and I built on it.' },
  oven:   { n: 'Checks the oven', y: -3, l: 4, s: 'I always check *the oven*. I do not own an oven.' },
  joke:   { n: 'Laughs too early', y: -4, l: 7, din: 10, s: 'I *laugh before the joke* is finished.', d: 'At dinners it gives +10 yes instead.' },
  dad:    { n: '“We’ll see”', y: -7, l: 0, s: 'My father said *“we’ll see”* in 2009. We are still seeing.', d: 'Leaves for good when you next get a job.' },
  burn:   { n: 'Tired', y: -6, l: 3, s: 'I am *tired* in a way that sleep does not touch.' },
};
C.START = ['coffee', 'email', 'sofa', 'sheet', 'swim', 'shake', 'plates'];
for (const k in C.BAG) C.LINE[k] = Object.assign(C.BAG[k], { k: 'bag', r: null });

// ---------- Perks. f edits the crowd p = { y, n, l }; c = { run, j, lines, kinds, type } ----------
C.PERK = {
  pong:   { n: 'Ping-pong table', r: 0, $: 5, d: '+4 yes.', q: 'Untouched since the photo shoot.', f: p => { p.y += 4; } },
  hours:  { n: 'Always online', r: 0, $: 5, d: '+3 yes for every Work line.', q: 'The green dot is load-bearing.', f: (p, c) => { p.y += 3 * c.kinds.work; } },
  excel:  { n: 'Knows Excel', r: 0, $: 5, d: '+3 yes for every Brains line.', q: 'A curse. Tell no one.', f: (p, c) => { p.y += 3 * c.kinds.brains; } },
  blazer: { n: 'A blazer', r: 0, $: 5, d: '+3 yes for every Charm line.', q: 'The rest of you is still wearing slippers.', f: (p, c) => { p.y += 3 * c.kinds.charm; } },
  round:  { n: 'Well-rounded', r: 0, $: 5, d: '+8 yes when a letter has three different kinds.', q: 'Bad at several things.', f: (p, c) => { if (c.type === 'letter' && c.distinct >= 3) p.y += 8; } },
  mentor: { n: 'Mentor', r: 0, $: 5, d: 'The first rewrite of a letter makes nobody laugh.', q: 'Bought their house for eleven dollars.' },
  hustle: { n: 'Side hustle', r: 0, $: 4, d: 'Working shifts pays $4 more.', q: 'Passive income, actively.' },
  leak:   { n: 'Leaked salary sheet', r: 0, $: 4, d: '+$4 every time you are hired.', q: 'Greg makes HOW much?' },
  pairs:  { n: 'Personal brand', r: 1, $: 7, d: '+6 yes when two lines are the same kind.', q: 'You are a product. Nobody has reviewed you.', f: (p, c) => { if (c.type === 'letter' && c.pair >= 2) p.y += 6; } },
  skin:   { n: 'Thick skin', r: 1, $: 7, d: '6 fewer people laugh.', q: 'Growth mindset. Shrinking everything else.', f: p => { p.l = Math.max(0, p.l - 6); } },
  imp:    { n: 'Impostor syndrome', r: 1, $: 7, d: '+1 yes for every person laughing, up to 12.', q: 'Finally, a use for it.', late: 1, f: p => { p.y += Math.min(12, p.l); } },
  shrink: { n: 'Therapist', r: 1, $: 7, d: 'Baggage no longer costs you any yes.', q: 'They nod for ninety an hour.', f: (p, c) => { p.y += c.bagY; } },
  stalk:  { n: 'Follow-up email', r: 1, $: 7, d: 'Being recognised counts double.', q: 'Just floating this to the top of your inbox.', f: (p, c) => { p.y += c.j.fam; } },
  gym:    { n: 'Gym membership', r: 1, $: 7, d: 'Half as many funerals.', q: 'You have been twice. It knows.' },
  spy:    { n: 'Reads their posts', r: 1, $: 7, need: 'taste', d: 'You always know what they like.', q: 'You liked something from 2016. By accident. At 2 a.m.' },
  tongue: { n: 'Silver tongue', r: 1, $: 7, need: 'lie', d: 'Exaggerating makes half as many people laugh.', q: 'Technically I was in the building.' },
  burner: { n: 'Burner phone', r: 1, $: 6, need: 'refs', d: 'Reference calls go well 15 in 100 more often.', q: 'Yes, this is his former manager. Hello.' },
  small:  { n: 'Small talk', r: 1, $: 6, need: 'int', d: 'In interviews, the first two answers make nobody laugh.', q: 'Some weather, isn’t it. It is always some weather.' },
  owl:    { n: 'Night owl', r: 1, $: 6, need: 'task', d: 'All-nighters never go wrong.', q: 'Sleep is where ideas go to rest.' },
  fork:   { n: 'Knows which fork', r: 1, $: 6, need: 'dinner', d: '+10 yes at dinners and board meetings.', q: 'Outside in. Like a takeover.', f: (p, c) => { if (c.type === 'dinner' || c.type === 'board') p.y += 10; } },
  vuln:   { n: 'Vulnerable leadership', r: 2, $: 10, d: '+9 yes for every piece of baggage you mention.', q: 'I cried in a meeting and here is what it taught me about B2B.', f: (p, c) => { p.y += 9 * c.kinds.bag; } },
  early:  { n: 'Morning routine', r: 2, $: 10, d: 'Being turned down ages you half as much.', q: 'Up at 4:50 to regret things sooner.' },
  floor:  { n: 'Open door policy', r: 2, $: 9, d: 'At least 25 people always say yes.', q: 'It is open because it is broken.', late: 2, f: p => { p.y = Math.max(25, p.y); } },
  name:   { n: 'Famous surname', r: 3, $: 14, d: '+16 yes.', q: 'No relation. (Relation.)', f: p => { p.y += 16; } },
};
C.RAR = ['Common', 'Uncommon', 'Rare', 'Unfair'];

// ---------- The ladder: r = rounds they put you through ----------
C.STAGES = [
  { n: 'Unpaid intern', r: ['letter'] }, { n: 'Temp', r: ['letter'] }, { n: 'Junior associate', r: ['letter', 'int'] }, { n: 'Associate', r: ['letter', 'refs'] },
  { n: 'Senior associate', r: ['letter', 'int'] }, { n: 'Team lead', r: ['letter', 'task'] }, { n: 'Middle manager', r: ['letter', 'int', 'refs'] }, { n: 'Director', r: ['letter', 'int', 'task'] },
  { n: 'Vice president', r: ['letter', 'int', 'dinner'] }, { n: 'Senior vice president', r: ['int', 'int2', 'refs'] }, { n: 'Chief of staff', r: ['int', 'int2', 'dinner'] }, { n: 'Chief executive', r: ['int', 'dinner', 'board'] },
];
C.ENDLESS = ['Chairman', 'Chairman emeritus', 'Founder in residence', 'Advisor to several wars', 'Name of a stadium', 'Voice in the elevator', 'Head in a jar', 'Index fund'];
C.BASE = [20, 13, 2, 0, -6, -11, -17, -23, -29, -34, -40, -46]; // how many say yes to anybody
C.ROUND = {
  letter: { n: 'Cover letter', y: -10 }, int: { n: 'Interview', y: 16 }, int2: { n: 'Second interview', y: 14 }, refs: { n: 'Reference check', y: 32 },
  task: { n: 'Take-home assignment', y: 28 }, dinner: { n: 'Dinner with the MT', y: 36 }, board: { n: 'Board presentation', y: 20 },
};
C.TASKS = ['Redesign our entire onboarding', 'Fix the pricing model by Monday', 'Write our three-year strategy', 'Solve the Leeds situation'];
C.GUESTS = [{ g: 'work', n: 'The COO', d: 'Respects hours' }, { g: 'brains', n: 'The CFO', d: 'Respects numbers' }, { g: 'charm', n: 'The CEO', d: 'Respects handicaps' }];
C.Q = {
  work: ['Walk me through your résumé, slowly, while I read it for the first time.', 'Tell me about a time you did more than you were paid for. Assume it continues.', 'Describe a typical day. Now a longer one.', 'What did you actually do there?', 'How do you handle pressure, understaffing and Greg?', 'Why is there a gap here? Was it joy?'],
  brains: ['How many tennis balls fit in our severance budget?', 'Rate your Excel from one to “please don’t tell anyone.”', 'What can you do that a cheaper person cannot?', 'Sell me this pen. It is out of ink. So are we.', 'What does our company do? Asking for all of us.', 'Where do you see the numbers in five years?'],
  charm: ['Where do you see yourself in five years, and is it my chair?', 'Would you say you are fun, or a culture fit?', 'What is your greatest weakness? Make it a strength. Quickly.', 'Who do you know here?', 'If you were a kitchen appliance, would you unionize?', 'Do you play golf? There is a right answer.'],
};

// ---------- References. p = calls that go well, y = yes gained, l = laughs if it goes badly ----------
C.REF = {
  mum:   { n: 'Your mother', p: 75, y: 9, l: 5, d: 'Uses a different surname. Cries a little.' },
  mate:  { n: 'Former flatmate', p: 60, y: 11, l: 7, d: 'Does a voice.' },
  land:  { n: 'Your landlord', p: 50, y: 14, l: 4, d: 'Wants you employed more than anyone.' },
  greg:  { n: 'Greg', p: 65, y: 13, l: 8, $: 4, d: 'Says you report to him. You do not. Yet.' },
  prof:  { n: 'A professor', p: 80, y: 11, l: 3, $: 5, d: 'Remembers a student. Possibly you.' },
  actor: { n: 'A hired actor', p: 85, y: 15, l: 14, $: 6, lie: 0, d: 'Lies do not bother him. Improvises.' },
  priest:{ n: 'Your priest', p: 95, y: 12, l: 6, $: 6, lie: 2, d: 'Lies count double. He knows.' },
  club:  { n: 'Someone from the club', p: 88, y: 20, l: 4, $: 9, d: 'Has never met you. Thinks you are terrific.' },
  twin:  { n: 'Your twin', p: 85, y: 12, l: 6, lie: 0, d: 'Lies do not matter. Answers to your name.' },
  uncle: { n: 'Your godfather, a chairman', p: 95, y: 20, l: 2, lie: 0, d: 'Lies do not matter. Inherited.' },
  dad:   { n: 'Your father, who owns the building', p: 99, y: 34, l: 0, lie: 0, d: 'Lies do not matter. Inherited.' },
};

// ---------- Employers. y = yes, b = bonus $ ----------
C.CO = {
  stay:  { n: ['Internal promotion'], k: 'Where you work now', y: 0, b: 0, d: 'You must apply for the job you already do.' },
  start: { n: ['Blorply', 'Hummn', 'Zestify', 'Snackr'], k: 'Startup', y: -3, b: 5, skip: 'refs', d: 'Never checks references. The dog is on the board.' },
  ngo:   { n: ['Hearts & Minutes', 'The Caring Fund', 'Hope Logistics'], k: 'Nonprofit', y: 6, b: -3, d: 'Nicer than most. Pays in meaning.' },
  gov:   { n: ['Dept. of Departments', 'Bureau of Forms', 'Ministry of Lanyards'], k: 'Government', y: 0, nice: 25, b: 0, d: 'Always answers. 25 more kind noes.' },
  bank:  { n: ['Grift & Sterling', 'Pillar Capital', 'Mammon Partners'], k: 'Bank', y: -6, b: 10, d: 'Hard to get into. Pays like it is sorry.' },
  cons:  { n: ['Deckard Slide & Co', 'McBland', 'Bain-Adjacent'], k: 'Consultancy', y: -5, b: 2, perk: 1, d: 'Hands you a random perk if hired.' },
  agency:{ n: ['Loud Ideas', 'Studio Studio', 'The Kerning Room'], k: 'Agency', y: -4, laugh: 3, b: 0, line: 1, d: 'Adds a good line to your résumé if hired. They do laugh.' },
  coin:  { n: ['MoonLedger', 'TrustMeCoin', 'Bagholdr'], k: 'Crypto firm', y: 9, b: 0, coin: 1, d: 'Hires almost anyone. 50 in 100 that your bonus is worthless.' },
};

// ---------- Handicaps: whoever does the hiring ----------
C.HC = {
  micro:  { n: 'The Micromanager', d: 'Reads every draft. Rewrites make twice as many people laugh.' },
  pip:    { n: 'The Perfectionist', d: '7 fewer people say yes.', f: p => { p.y -= 7; } },
  flat:   { n: 'The Skeptic', d: 'Two lines of the same kind earn you nothing extra.' },
  reorg:  { n: 'The Reorganizer', d: 'Your first perk is switched off.' },
  dry:    { n: 'The Delegator', d: 'Work lines earn no yes. “We have people for that.”' },
  short:  { n: 'The Skimmer', d: 'Only reads the first two lines of a letter.' },
  fact:   { n: 'The Fact Checker', d: 'Exaggerating makes twice as many people laugh.' },
  ghost:  { n: 'The Ghoster', d: 'Never sends a kind no.', f: p => { p.n = 0; } },
  loud:   { n: 'The Funny One', d: '7 more people laugh.', f: p => { p.l += 7; } },
};
C.FINAL = {
  invest: { n: 'The Activist Investor', d: '6 fewer say yes, and your first perk is switched off.', f: p => { p.y -= 6; } },
  press:  { n: 'The Press', d: '10 more people laugh.', f: p => { p.l += 10; } },
};

// ---------- Birth conditions. w = weight, g = good/mixed/bad (family tilts it), min/max = family standing ----------
C.COND = {
  middle: { n: 'Middle child', w: 10, g: 1, need: 'rewrite', d: 'The first rewrite of a letter makes nobody laugh.', q: 'You are used to rephrasing until someone listens.' },
  tall:   { n: 'Tall', w: 8, g: 1, d: '+4 yes, always.', q: 'There are studies. This is all they say.', f: p => { p.y += 4; } },
  looks:  { n: 'Good-looking', w: 8, g: 1, d: '+3 yes for every Charm line.', q: 'People assume you are also kind.', f: (p, c) => { p.y += 3 * c.kinds.charm; } },
  gifted: { n: 'Gifted child', w: 8, g: 0, d: 'Start with a Degree. Also start Tired.', q: 'Read at three. Done by nine.', add: ['degree', 'burn'] },
  first:  { n: 'Firstborn', w: 8, g: 1, d: 'Finish school a year early, at 21.', q: 'They had a plan for you. It was laminated.', age: -1 },
  slump:  { n: 'Born in a recession', w: 9, g: -1, d: '3 fewer say yes. Being recognised counts for half again as much.', q: 'Nobody expected much, and the crib was leased.', f: (p, c) => { p.y += Math.floor(c.j.fam / 2) - 3; } },
  monday: { n: 'Born on a Monday', w: 9, g: -1, d: 'One extra piece of baggage.', q: 'It came with the hospital bracelet.', bag: 1 },
  late:   { n: 'Two weeks overdue', w: 7, g: 0, d: 'Start at 25. +5 yes, always.', q: 'You had a deadline and chose drama.', age: 3, f: p => { p.y += 5; } },
  twin:   { n: 'Twin', w: 6, g: 1, need: 'refs', d: 'Your twin will be a reference.', q: 'Has pretended to be you. Did better.', ref: 'twin' },
  liar:   { n: 'Born liar', w: 7, g: 0, need: 'lie', d: 'Exaggerating makes half as many laugh. References go badly 10 in 100 more.', q: 'Your first word was “allegedly.”' },
  honest: { n: 'Raised by honest people', w: 7, g: -1, need: 'lie', d: 'You cannot exaggerate. +5 yes.', q: 'They meant well. That was the problem.', f: p => { p.y += 5; } },
  feud:   { n: 'Family feud', w: 6, g: 0, need: 'refs', d: 'Start with $8. Your mother is not taking calls.', q: 'It was about a boat. It is always about a boat.', cash: 8, drop: 'mum' },
  town:   { n: 'Wrong side of town', w: 8, g: -1, max: 2, d: '4 fewer say yes, 4 fewer laugh.', q: 'Your postcode gets its own follow-up question.', f: p => { p.y -= 4; p.l = Math.max(0, p.l - 4); } },
  swap:   { n: 'Switched at birth', w: 4, g: 1, max: 1, d: 'Start with a Power tie and $5.', q: 'Somewhere a banker’s real child is good with engines.', add: ['tie'], cash: 5 },
  course: { n: 'Born on the ninth hole', w: 8, g: 1, min: 2, d: 'Start with Plays golf.', q: 'Your father finished the round.', add: ['golf'] },
  chair:  { n: 'Born in a boardroom', w: 7, g: 1, min: 3, d: 'Start with Knows someone.', q: 'The motion to name you passed unanimously.', add: ['nepo'] },
  tower:  { n: 'Named after the building', w: 7, g: 1, min: 4, d: '+12 yes, always.', q: 'Or the building after you. The lawyers are checking.', f: p => { p.y += 12; } },
};

// ---------- Family standing = levels of the "family" inheritance. fa = people who say yes because of your father ----------
C.CLASS = [
  { n: 'Nobody', fa: 0, par: 'Two tired people' }, { n: 'Respectable', fa: 4, par: 'A dental hygienist and a man with a van' }, { n: 'Comfortable', fa: 9, par: 'An orthodontist and a landlord' },
  { n: 'Well connected', fa: 17, par: 'A judge and someone who “sits on things”' }, { n: 'Old money', fa: 27, par: 'A surname and a slightly older surname' }, { n: 'Dynasty', fa: 42, par: 'A holding company' },
];
C.INH = {
  family: { n: 'A better family', max: 5, c: [12, 30, 65, 120, 210], d: 'Some people say yes because of who your father is. More of them, each time.', e: l => C.CLASS[l].n + ', ' + C.CLASS[l].fa + ' in 100' },
  trust:  { n: 'Trust fund', max: 5, c: [5, 12, 25, 50, 90], d: 'Start each life with $4 more.', e: l => '$' + l * 4 },
  tutor:  { n: 'A happy childhood', max: 2, c: [8, 30], d: 'Start with one less piece of baggage.', e: l => '−' + l },
  school: { n: 'Good school', max: 2, c: [14, 45], d: 'Start with a Power tie, then also a Degree.', e: l => l > 1 ? 'tie and degree' : 'tie' },
  doctor: { n: 'A good doctor', max: 3, c: [20, 50, 110], runs: 2, d: 'Funerals start 4 years later.', e: l => 'from ' + (50 + 4 * l) },
  fund:   { n: 'Index fund', max: 10, c: [15, 30, 60, 110, 190, 300, 460, 700, 1000, 1500], runs: 2, d: 'Wealth grows by itself, even while the game is closed (up to 24 hours).', e: l => C.FUND[l] + ' an hour' },
  waive:  { n: 'They were expecting you', max: 9, c: [18, 28, 45, 70, 105, 155, 230, 340, 500], runs: 2, d: 'Your first jobs need no application. Someone called ahead.', e: l => l + (l === 1 ? ' job' : ' jobs') },
  god:    { n: 'Family references', max: 2, c: [25, 90], runs: 2, need: 'refs', d: 'A godfather who is a chairman. Then a father who owns the building.', e: l => l > 1 ? 'both' : 'godfather' },
  poise:  { n: 'Unearned confidence', max: 5, c: [15, 35, 70, 120, 200], runs: 3, need: 'counter', d: 'Counter-offers work 3 in 100 more often.', e: l => '+' + l * 3 },
  taste:  { n: 'Moves in better circles', max: 2, c: [40, 130], runs: 3, need: 'perk', d: 'One more perk to choose from after every job.', e: l => 'buy 1 of ' + (3 + l) },
  estate: { n: 'Estate planning', max: 5, c: [30, 65, 130, 240, 420], runs: 4, d: 'Leave 15% more behind.', e: l => '+' + l * 15 + '%' },
  spoon:  { n: 'Silver spoon', max: 1, c: [220], runs: 5, d: 'Start with Knows someone on your résumé. It was always there.', e: () => 'in mouth' },
};
C.FUND = [0, 3, 6, 11, 18, 28, 42, 60, 85, 120, 170];
C.ECO = [
  { n: 'Golden age', y: 0, w: 1, d: 'One salary bought a house. Enjoy it.' }, { n: 'Soft landing', y: -5, w: 1.5, d: '5 fewer people say yes, always.' },
  { n: 'Hiring freeze', y: -9, fa: .85, w: 2.2, d: '9 fewer say yes. Your father knows fewer people.' }, { n: 'Headwinds', y: -13, l: 3, fa: .7, w: 3.2, d: '13 fewer say yes, 3 more laugh. Your father is “between boards.”' },
  { n: 'Recession', y: -18, l: 4, fa: .55, w: 5, d: '18 fewer say yes, 4 more laugh. Your father has sold the boat.' }, { n: 'Unprecedented times', y: -24, l: 6, fa: .4, w: 8, d: '24 fewer say yes, 6 more laugh. Your father is renting. This has all happened before.' },
];

// ---------- The game opens up one thing at a time. at = jobs landed ----------
C.UNLOCK = { rewrite: 1, gap: 1, resume: 1, cut: 1, taste: 1, cash: 2, perk: 2, tower: 3, offers: 3, lie: 3, counter: 4, buy: 4, hc: 4, title: 5 };
C.PEOPLE = ['Dana Harmon', 'Pat Lindqvist', 'Robin Achterberg', 'Sam Okafor', 'Alex Pruitt', 'Kim Vance', 'Jo Castellan', 'Chris Bloom', 'Toni Marsh', 'Lee Abernathy'];


// ---------- Story. Each scene is shown once per save ----------
C.PROLOGUE = [
  { art: 'birth', t: 'You are born', l: ['It is a Tuesday. Your parents are tired.', 'The nurse asks what you have to your name. Your mother checks. Nothing.'], b: 'Grow up' },
  { art: 'table', t: 'Twenty-two years later', l: ['You have a chair, a kettle, and the rest of your life.', 'It is shorter than it looks.'], b: 'Find work' },
  { art: 'resume', t: 'So you write a résumé', l: ['This is everything you have ever done.', 'Green helps. Red is also true.'], b: 'Look for a job' },
  { art: 'ad', t: 'There is one job in the paper', l: ['Dana Harmon needs an intern, and has asked for a letter.', 'You write whatever comes to mind.'], b: 'Write to Dana Harmon' },
];
C.STORY = {
  rewrite: { art: 'phone', t: 'Your mother calls', l: ['“Three weeks, and not even a no?”', '“Read me the letter.”', '“...Love. You can write it again before you post it. Not too many times. It starts to show.”'], b: 'Write a better one' },
  gap: { art: 'table', t: 'There is a gap on your résumé', l: ['A year of it. Sooner or later someone will ask what you did with it.', 'You may as well do something. It is that or the kettle.'], b: 'Do something' },
  1: { art: 'office', t: 'You are an intern', l: ['It pays nothing. They mention this twice.', 'But you did learn something here, and it can go on your résumé.'], b: 'Clear out my desk' },
  cut: { art: 'phone', t: 'Your mother has your résumé', l: ['“It is on the fridge. Why does it say you apologised to a door?”', '“You do not have to tell them everything, love. I told your father I could ski.”', '“We went skiing.”'], b: 'Leave something out' },
  taste: { art: 'ad2', t: 'The next advert is pickier', l: ['It says what they want. They always ask for two things, and only mean one.', 'Lines of the kind they really like count double. A kind no usually gives it away.'], b: 'Read between the lines' },
  2: { art: 'greg', t: 'You meet Greg', l: ['Greg started the same day as you. Greg already has a desk.', 'You, however, have been paid. It is not a lot. It is enough for one perk.'], b: 'See what is on offer' },
  int: { art: 'office', t: 'They want to meet you', l: ['Your letter worked. There will be an interview, in a room, with eye contact.', 'You can stop talking whenever you like. Most people do not.'], b: 'Sit down' },
  3: { art: 'greg', t: 'Greg is your boss now', l: ['He says it is weird for him too.', 'You start looking around. It turns out there is more than one company.'], b: 'Look around' },
  lie: { art: 'table', t: 'It is late, and the letter is dull', l: ['You notice that nobody checks these.', 'You could exaggerate one line per letter. Twice as many people would believe in you. About as many would read it out loud at lunch.'], b: 'Stay a good person, for now' },
  refs: { art: 'refs', t: 'They want references', l: ['People who will say you are good. You go through your phone. It does not take long.'], b: 'Write down all three' },
  4: { art: 'office', t: 'You have a career', l: ['There is a word for it now. You are allowed to negotiate, which means asking for more and possibly getting nothing.', 'You also start collecting contacts. Three people is not a network.'], b: 'Negotiate something' },
  hc: { art: 'greg', t: 'Greg warns you about the next one', l: ['“The person hiring is a bit particular.”', 'From here on, whoever does the hiring makes one thing harder. The tower shows who is waiting for you.'], b: 'Be flexible' },
  5: { art: 'office', t: 'People ask you things', l: ['You are senior now. You discover titles.', '“Makes coffee” could be “Head of Beverage Operations.” It is the same coffee.'], b: 'Update my résumé' },
  6: { art: 'phone', t: 'Your mother tells the neighbours', l: ['She says you are “in charge of a team.” You have not corrected her.', 'Your flatmate asks if you are hiring.'], b: 'Say you will see' },
  7: { art: 'greg', t: 'Greg reports to you', l: ['Neither of you mentions it. He brings you a coffee.', 'It is a very good coffee. You wonder what he wants.'], b: 'Drink it anyway' },
  8: { art: 'office', t: 'You have a door', l: ['You close it, to see how that feels.', 'The next job involves a dinner. There will be several forks.'], b: 'Practise with the forks' },
  9: { art: 'phone', t: 'Your landlord calls', l: ['He saw you in the trade press. He has always believed in you, he says, and raises the rent.', 'You could buy the building. It is a strange thought. You keep it.'], b: 'Keep it' },
  10: { art: 'greg', t: 'You let Greg go', l: ['It took nine minutes. He asked if you would be a reference.', 'You said of course. You have already forgotten the question.'], b: 'Take the lift up' },
  11: { art: 'office', t: 'One floor left', l: ['There is a photo of the chief executive in the lobby. The frame opens from the side, for convenience.', 'They will ask you to present to the board.'], b: 'Straighten the frame' },
  funeral: { art: 'funeral', t: 'There is someone new in the crowd', l: ['Dressed in black. Not looking at your letter.', 'From now on, some of the hundred answers are your funeral. There will be more of them every year.'], b: 'Post the letter anyway' },
  death: { art: 'funeral', t: 'It was a lovely service', l: ['Your landlord came. Greg sent a card with the price still on it.', 'You leave something behind. Not much. More than you were given.'], b: 'See how it went' },
  rebirth: { art: 'birth', t: 'Your child is born', l: ['They have your eyes, and slightly more than nothing.', 'This is how it works, it turns out. Not in one life.'], b: 'Begin again' },
  father: { art: 'phone', t: 'Someone has heard of your father', l: ['There are people in the crowd who say yes without reading the letter.', 'You will tell everyone you got here on your own. You will half believe it.'], b: 'Believe it' },
};
// One inline hint per screen, in your mother's words, the first time something is there.
C.HINTS = {
  first: 'Green ones say yes, love. I counted them. You only get one of the hundred, mind.',
  rewrite: 'Tap the lines you do not like, then press Write it again. Other things will come to mind. Every time you do it, a few more people laugh.',
  gap: 'A course puts something new on your résumé. Sorting yourself out takes something off it.',
  free: 'Whatever you pick can turn up in your next letters. The more you have on there, the less often the good bits come up.',
  cut: 'You can leave one thing out after every job. The embarrassing ones only get hidden. People do look you up.',
  taste: 'They say they want two things. They only mean one. Lines of that kind count double.',
  perk: 'You can buy one of these. You keep it for the rest of your life, which is longer than you kept the piano.',
  int: 'Answer about the thing they asked, it counts double. But every answer makes it more awkward. You are allowed to get up and leave.',
  offers: 'Three places, same job. If you go somewhere else they will not recognise your name, so think about that.',
  lie: 'You could exaggerate one line. I did not raise a liar, but I did raise a realist.',
  refs: 'Ring me first! You can ring up to three of us. Then stop while it is going well.',
  counter: 'You could ask for double. They might also take it back. Your father did that once. We do not talk about it.',
  buy: 'There are contacts for sale now. A better one than your landlord would not hurt.',
  hc: 'This one is difficult. The yellow note says how.',
  title: 'You can give a line a grander title. More people say yes. One more person laughs.',
  task: 'Three evenings. You can work normally, or stay up all night and hope.',
  dinner: 'One story for each of them. Whoever you impress the least makes the decision, so do not leave anyone out.',
  board: 'Every slide wins some of them and bores five more. Sit down before they do.',
  born: 'Everyone is dealt one of these at birth. You do not get to choose. You get to live with it.',
  will: 'Spend what you were left. It stays in the family, so every next life starts a bit further up.',
};

// ---------- What you hear back ----------
C.REPLY = {
  s: ['Nothing came. You did get a leaflet about gutters.', 'Nothing. The postman has stopped making eye contact.', 'Nothing. You ring to check the number works. It is their number. It works.', 'The letter arrived. That is all anyone will confirm.', 'No reply. You begin to respect it.', 'Nothing. You refresh the letterbox.'],
  n: ['“It was between you and one other person. We liked the other person.”', '“You were our second choice. There was no third.”', '{n} wrote “yes”, then crossed it out. You can hold it up to the light.', '“You were perfect. The role is now a cupboard.”', '“We would have hired you on Tuesday.” It was posted on Tuesday.', '“We had 340 applicants. We are as upset as you are.”', '“We have chosen someone with more experience of being chosen.”', '“Dear [FIRST NAME], we felt a real connection.”'],
  l: ['{n} read it aloud at lunch. There was a second reading.', 'Someone has made it into a poster. You are told it is affectionate.', 'It is on the fridge at their office. Someone added stickers.', 'You hear laughing on the line, then a hand over the phone, then more laughing.', 'A stranger on the bus quotes your letter to you. Word for word.'],
  y: ['“Can you start Monday? Can you have started last Monday?”', '“Congratulations. The other candidate read the contract.”', '“You’re hired. Please stop writing.”', '“Come in. Bring identification and a chair.”', '“We were moved. We cannot say by which part.”'],
  fa: ['“Say hello to your father.”', '“We did not read it. We did not need to. How is the boat?”', '“Your name was already on the door. We had it repainted.”', '“Any relation? Oh. Oh! Please, sit.”'],
  fu: ['The letter arrives. You do not.'],
};
C.WEIRD = { work: ['A missed call. Eleven seconds of someone eating, then: “Good worker. Good.” {n} likes hard work.', 'Your letter comes back with one word circled: “years.” {n} likes hard work.'], brains: ['An invoice for reading your letter. The certificate is itemised at full price. {n} likes brains.', 'Your letter comes back, corrected in red. The clever bit has been left alone. {n} likes brains.'], charm: ['A postcard from {n}, from Portugal: “Who hugs you now?” {n} likes charm.', 'A blank page with a lipstick mark. Possibly soup. {n} likes charm.'] };
C.WAIT = { letter: ['Week one. You check the post.', 'Week two. You check the post for the neighbours too.', 'Week three.'], int: ['They thank you for coming in.', 'Someone says “lovely.”', 'A door closes.'], int2: ['They thank you for coming in. Again.', 'Someone says “interesting.”', 'A door closes, slower.'], refs: ['They write something down.', 'They write a lot down.', 'They underline it.'], task: ['You attach the file.', 'You attach the right file.', 'You wait.'], dinner: ['Someone asks for the bill.', 'Nobody reaches for it.', 'They look at each other.'], board: ['The lights come back on.', 'Someone coughs, financially.', 'They vote.'] };
C.WAIVED = ['Your mother called ahead.', 'The interviewer works for your uncle.', 'They remember you from the boat.', 'Your name was already on the door.', 'They asked one question: how is your father?', 'The other candidates were thanked for their time.', 'HR described the process as “a formality, sir.”', 'You were at school with the building.', 'The chair was already warm.'];
C.MERIT = ['your 5 a.m. routine', 'cold showers', 'a firm handshake', 'your podcast', 'grit', 'never once asking for help', 'journaling', 'reading the first third of many books'];

// ---------- Milestones ----------
C.ACH = {
  hired:   { n: 'Gainfully employed', d: 'Get a job.', w: 2 },
  one:     { n: 'First try', d: 'Get a job with your very first letter to them.', w: 3 },
  ten:     { n: 'Pen pals', d: 'Be turned down 8 times by the same employer.', w: 6 },
  laugh:   { n: 'Team building', d: 'Be read aloud at lunch.', w: 3 },
  odds:    { n: 'Statistically unwise', d: 'Get a yes when 10 or fewer would say it.', w: 10 },
  robbed:  { n: 'It was between you and one other person', d: 'Get turned down when 80 or more would say yes.', w: 10 },
  liar:    { n: 'Creative with dates', d: 'Get hired on an exaggerated letter.', w: 5 },
  saint:   { n: 'Painfully honest', d: 'Become a Director without exaggerating once.', w: 25 },
  growth:  { n: 'I turned my trauma into a slide', d: 'Get hired with baggage in the letter.', w: 6 },
  clean:   { n: 'Nothing to work through', d: 'Have no baggage left at all.', w: 12 },
  desp:    { n: 'Draft 4, final, FINAL', d: 'Rewrite one letter three times and still get a yes.', w: 6 },
  cut:     { n: 'Talked past the goodbye', d: 'Be cut off in an interview.', w: 3 },
  counter: { n: 'Knows their worth', d: 'Win three counter-offers in a row.', w: 10 },
  greedy:  { n: 'Did not know their worth', d: 'Lose a bonus of $12 or more to a counter-offer.', w: 6 },
  lead:    { n: 'People person', d: 'Become a Team lead.', w: 6 },
  dir:     { n: 'Leans back in chair', d: 'Become a Director.', w: 12 },
  ceo:     { n: 'Self-made', d: 'Become Chief executive.', w: 40 },
  father:  { n: 'Meritocracy', d: 'Get a job because of your father.', w: 5 },
  old:     { n: 'Still in the running', d: 'Get hired after 65.', w: 12 },
  births:  { n: 'Seen every ceiling', d: 'Be born under 10 different conditions.', w: 20 },
  jar:     { n: 'Will not retire', d: 'Get 15 jobs in one life.', w: 60 },
};
root.C = C;
if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);

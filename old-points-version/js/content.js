// All game data: symbols, perks, companies, managers, events, inheritance, copy.
// Classic script (works from file://) that also loads in Node for tests.
(function (root) {
const C = {};
C.SEC = { exp: 'Experience', skill: 'Skills', charm: 'Charm', any: 'Fits any question', bag: 'Baggage' };

// ---------- Résumé lines (reel symbols). v = points, r = rarity (null = never offered) ----------
C.SYM = {
  reject:  { g: 'bag', up: ["Broad exposure to recruiters","Highly selective"], n: 'Rejection letter', v: 0,  r: null, d: 'Pays nothing. Never matches. Three or more at once earns a reword.', f: 'We will keep your details on file. The file is a bin.' },
  coffee:  { g: 'exp', up: ["Beverage operations","Head of hydration"], n: 'Coffee',           v: 3,  r: 0, $: 2, d: '3 substance.', f: 'Legally distinct from a personality.' },
  email:   { g: 'exp', up: ["Stakeholder comms","World affairs"], n: 'Email',            v: 4,  r: 0, $: 2, d: '4 substance.', f: 'Hope this finds you before I do.' },
  meeting: { g: 'exp', up: ["Alignment facilitation","Convening authority"], n: 'Meeting',          v: 6,  r: 0, $: 3, d: '6 substance. Matches Emails, because it could have been one.', f: 'Quick sync to align on the sync.' },
  sheet:   { g: 'skill', up: ["Data science","Artificial intelligence"], n: 'Spreadsheet',      v: 8,  r: 0, $: 3, d: '8 substance.', f: 'final_v7_REAL_final(2)' },
  shake:   { g: 'charm', up: ["Relationship management","Strategic partnerships"], n: 'Handshake',        v: 4,  r: 0, $: 4, d: '4 substance, +2 delivery.', f: 'It is not what you know.' },
  pizza:   { g: 'exp', up: ["Culture initiatives","Chief morale officer"], n: 'Pizza party',      v: 2,  r: 0, $: 3, d: '2 substance. Three or more: ×4.', f: 'In lieu of a raise.' },
  stapler: { g: 'exp', up: ["Asset recovery","Global procurement"], n: 'Stolen stapler',   v: 5,  r: 1, $: 4, d: '5 substance, +$1 every time it lands.', f: 'The only equity you will ever vest.' },
  tie:     { g: 'charm', up: ["Executive presence","Gravitas"], n: 'Power tie',        v: 13, r: 1, $: 5, d: '13 substance.', f: 'A small leash you buy yourself.' },
  degree:  { g: 'skill', up: ["Lifelong scholar","Basically a doctor"], n: 'Degree',           v: 20, r: 1, $: 4, d: '20 substance, −$1 every time it lands.', f: 'Paid off by the time you retire. If you retire.' },
  kpi:     { g: 'skill', up: ["Growth leadership","Hypergrowth"], n: 'KPI chart',        v: 4,  r: 1, $: 6, d: '4 substance. Every KPI gains +2 substance for good each time one lands.', f: 'The line goes up. Nobody asks which line.' },
  axe:     { g: 'skill', up: ["Cost optimization","Turnaround expert"], n: 'Restructuring',    v: 9,  r: 1, $: 5, d: '9 substance. Each one that lands deletes a Rejection letter from your résumé.', f: 'We are a family. Families downsize.' },
  buzz:    { g: 'any', up: ["Paradigm fluency","Vision"], n: 'Buzzword',         v: 2,  r: 2, $: 7, d: 'Wild. 2 substance. Matches anything.', f: 'Means whatever the room needs it to.' },
  golf:    { g: 'charm', up: ["Client outreach","Offsite strategy"], n: 'Golf clubs',       v: 5,  r: 2, $: 7, d: '5 substance, ×1.5.', f: 'Where the decision was already made.' },
  nepo:    { g: 'charm', up: ["Family business experience","Self-made"], n: 'Nepotism',         v: 20, r: 3, $: 10, d: '20 substance, ×2.', f: 'Congratulations on earning this.' },
  burn:    { g: 'bag', up: ["Passion","Obsessed with excellence"], n: 'Burnout',          v: 0,  r: null, d: '×0.6. Never matches.', f: 'Have you tried the meditation app?' },
};

C.HANDS = {
  none:  { n: 'Rambling', k: 'nothing alike',      m: 1 },
  pair:  { n: 'A thread', k: '2 alike',          m: 2,  up: [4, 1],  cert: 'Certified Team Player' },
  two:   { n: 'Two threads', k: '2 + 2',      m: 4,  up: [8, 2],  cert: 'Matrix Management 101' },
  three: { n: 'A theme', k: '3 alike', m: 5, up: [10, 3], cert: 'Six Sigma Beige Belt' },
  full:  { n: 'A narrative', k: '3 + 2',    m: 8,  up: [15, 4], cert: 'Agile Scrum Archduke' },
  four:  { n: 'A personal brand', k: '4 alike', m: 11, up: [20, 6], cert: 'Executive Presence (Online)' },
  five:  { n: 'A cult', k: '5 alike', m: 20, up: [30, 10], cert: 'Honorary Doctorate' },
};
C.HAND_ORDER = ['five', 'four', 'full', 'three', 'two', 'pair', 'none'];

// ---------- Perks ----------
C.PERK = {
  pong:   { n: 'Ping-pong table',     r: 0, $: 4, d: '+3 delivery.', f: 'Untouched since the photo shoot.' },
  desk:   { n: 'Standing desk',       r: 0, $: 4, d: '+15 substance.', f: 'Suffer vertically.' },
  snacks: { n: 'Free snacks',         r: 0, $: 4, d: 'Each Coffee gives +8 substance.', f: 'Cheaper than letting you go home.' },
  open:   { n: 'Open-plan office',    r: 0, $: 5, d: '+1 delivery for each different line showing.', f: 'Collaboration, or hearing Greg chew.' },
  reply:  { n: 'Reply-all',           r: 0, $: 5, d: 'Each Email or Meeting gives +4 substance for every Email or Meeting showing.', f: 'Please remove me from this thread.' },
  excel:  { n: 'Knows Excel',         r: 0, $: 5, d: 'Each Spreadsheet gives +3 delivery.', f: 'A curse. Tell no one.' },
  skin:   { n: 'Thick skin',          r: 0, $: 4, d: 'Each Rejection letter gives +5 substance and +1 delivery.', f: 'Growth mindset. Shrinking everything else.' },
  mentor: { n: 'Mentor',              r: 0, $: 5, d: '+1 reword per application.', f: 'Bought their house for eleven dollars.' },
  salary: { n: 'Leaked salary sheet', r: 0, $: 4, d: '+$3 every promotion.', f: 'Greg makes HOW much?' },
  dress:  { n: 'Dress for the job you want', r: 1, $: 6, d: '+1 delivery for every $4 you hold (max +15).', f: 'You want to be a wizard. Wear the blazer.' },
  rank:   { n: 'Stack ranking',       r: 1, $: 6, d: '×1.5 on a thread or two threads.', f: 'Someone has to be the bottom ten percent.' },
  imp:    { n: 'Impostor syndrome',   r: 1, $: 6, d: '×2.5 when you ramble.', f: 'Finally, a use for it.' },
  pto:    { n: 'Unlimited PTO',       r: 1, $: 6, d: '×3 on the first turn of every round.', f: 'Unlimited, as in undefined.' },
  panic:  { n: 'Deadline panic',      r: 1, $: 6, d: '×2.5 on the last turn of every round.', f: 'The only project management that works.' },
  k401:   { n: 'Retirement plan',     r: 1, $: 6, d: 'Every promotion: +$1 per $5 held (max $6).', f: 'Hope you like the number 71.' },
  union:  { n: 'Union card',          r: 1, $: 7, d: 'Targets are 15% lower.', f: 'Management would like a quick chat.' },
  over:   { n: 'Unpaid overtime',     r: 1, $: 5, d: '+1 turn in every round. Adds 1 Burnout every promotion.', f: 'Exposure to working more.' },
  hustle: { n: 'Hustle podcast',      r: 1, $: 5, d: 'Burnout gives ×1.5 instead of ×0.6.', f: 'Sleep is a competitor.' },
  pad:    { n: 'Padded résumé',       r: 1, $: 5, d: '+1 substance per line on your résumé.', f: 'Fluent in Spanish (restaurant).' },
  mom:    { n: 'Momentum',            r: 1, $: 6, d: '+2 delivery for each matching turn in a row before this one.', f: 'Do not look down.' },
  ai:     { n: 'AI pilot program',    r: 1, $: 6, d: 'Every promotion: deletes your worst résumé line.', f: 'It is learning so much from you.' },
  sev:    { n: 'Severance clause',    r: 1, $: 5, d: 'Fail a round but reach 70%: you pass anyway. Used up.', f: 'Failing upward, in writing.' },
  okr:    { n: 'OKR framework',       r: 1, $: 5, d: 'KPI charts grow twice as fast.', f: 'Objective: have objectives.' },
  syn:    { n: 'Synergy',             r: 2, $: 8, d: '×2 on a theme or better.', f: 'Nobody knows. Nobody will ask.' },
  stock:  { n: 'Stock options',       r: 2, $: 8, d: '×1.0, growing by ×0.25 every promotion.', f: 'Priced at yesterday’s optimism.' },
  thought:{ n: 'Thought leadership',  r: 2, $: 8, d: 'Each Buzzword gives ×1.5.', f: 'My toddler taught me B2B sales.' },
  lean:   { n: 'One-page résumé',     r: 2, $: 8, d: '×2 while your résumé has 12 lines or fewer.', f: 'White space communicates confidence.' },
  consult:{ n: 'Consultant',          r: 2, $: 8, d: '×1.4 for each empty perk slot.', f: 'Borrows your watch, bills you the time.' },
  club:   { n: 'Club membership',     r: 2, $: 8, d: 'Handshakes and Golf clubs each give ×1.3.', f: 'You had to be there. You could not be there.' },
  form:   { n: 'Form letter',         r: 0, $: 4, d: '×1.6 on cover letters.', f: 'Dear [COMPANY], you are my only love.' },
  listen: { n: 'Good listener',       r: 0, $: 5, d: 'Lines that answer the question give ×3 substance instead of ×2.', f: 'So what I am hearing is money.' },
  tongue: { n: 'Silver tongue',       r: 1, $: 6, d: 'Exaggerating works 15% more often.', f: 'Technically I was in the building.' },
  burner: { n: 'Burner phone',        r: 1, $: 5, d: 'Every reference is 15% more likely to vouch.', f: 'Yes, this is his former manager. Hello.' },
  owl:    { n: 'Night owl',           r: 1, $: 5, d: 'All-nighters never crash.', f: 'Sleep is where ideas go to rest.' },
  fork:   { n: 'Knows which fork',    r: 1, $: 5, d: '×1.6 at dinners and in the boardroom.', f: 'Outside in. Like a takeover.' },
  name:   { n: 'Famous surname',      r: 3, $: 11, d: '×2.5.', f: 'No relation. (Relation.)' },
};
C.RAR = ['Common', 'Uncommon', 'Rare', 'Unfair'];

// ---------- The ladder: the job you are trying to get, and what they put you through ----------
C.STAGES = [
  { n: 'Unpaid intern', r: ['letter'], memo: 'Entry level. Five years of experience required.' },
  { n: 'Temp', r: ['letter'], memo: 'Your badge would say VISITOR. It would say that for eight months.' },
  { n: 'Junior associate', r: ['letter', 'int'], memo: 'They would like to meet you. They have confused you with someone else.' },
  { n: 'Associate', r: ['letter', 'int', 'refs'], memo: 'They will call your references. You should probably get references.' },
  { n: 'Senior associate', r: ['letter', 'int', 'task'], memo: 'There is a short take-home assignment. It is their actual work.' },
  { n: 'Team lead', r: ['letter', 'int', 'refs'], memo: 'You would no longer do the work. You would ask how it is going.' },
  { n: 'Middle manager', r: ['letter', 'int', 'int2'], memo: 'A second interview, with the people who missed the first one.' },
  { n: 'Director', r: ['int', 'task', 'refs'], memo: 'Nobody writes letters at this level. It would look like trying.' },
  { n: 'Vice president', r: ['int', 'int2', 'dinner'], memo: 'The management team would like to see you hold a fork.' },
  { n: 'Senior vice president', r: ['int', 'int2', 'task', 'refs'], memo: 'Four rounds, to be sure. They are never sure.' },
  { n: 'Chief of staff', r: ['int', 'int2', 'dinner', 'refs'], memo: 'You would carry the bag of the person with the bag.' },
  { n: 'Chief executive', r: ['int', 'int2', 'dinner', 'board'], memo: 'You will present to the board. The target rises as you speak.' },
];
C.ENDLESS = ['Chairman', 'Chairman emeritus', 'Founder in residence', 'Advisor to several wars', 'Name of a stadium', 'Voice in the elevator', 'Head in a jar', 'Index fund'];
C.TARGETS = [32, 60, 85, 130, 300, 520, 950, 1900, 4800, 10000, 20000, 38000];
// turns, t = target multiplier
C.ROUND = {
  letter: { n: 'Cover letter', turns: 4, t: 1, turn: 'letter', unit: 'stamp', go: 'Write a letter', say: 'Mail this letter', lie: 'Exaggerate, then mail it', d: 'Each letter costs a stamp. Their interest adds up.' },
  int:    { n: 'Interview', turns: 4, t: 1.25, turn: 'question', go: 'Take a seat', say: 'Give this answer', lie: 'Exaggerate', d: 'Lines that answer the question give double.' },
  int2:   { n: 'Second interview', turns: 4, t: 1.05, turn: 'question', go: 'Take a seat again', say: 'Give this answer', lie: 'Exaggerate', d: 'On-topic lines give double. Off-topic lines give half.' },
  task:   { n: 'Take-home assignment', turns: 4, t: 1.2, turn: 'evening', go: '', say: 'Save it and go to bed', d: 'Work a normal evening, or risk an all-nighter for ×2.5.' },
  refs:   { n: 'Reference check', turns: 0, t: 0, d: 'Pick who they call. Every lie you told makes everyone less convincing.' },
  dinner: { n: 'Dinner with the MT', turns: 4, t: 1.6, turn: 'course', go: '', say: 'Say this', lie: 'Exaggerate', d: 'Pick who to charm each course. Their topic gives ×3 substance, ×1.5 if you already talked to them.' },
  board:  { n: 'Board presentation', turns: 5, t: 1.5, turn: 'slide', go: 'Next slide, please', say: 'Present this slide', lie: 'Exaggerate', d: 'Every slide raises the target by 6%.' },
};
C.TASKS = ['Redesign our entire onboarding', 'Fix the pricing model by Monday', 'Write our three-year strategy', 'Solve the Leeds situation'];
C.GUESTS = [{ g: 'exp', n: 'The COO', d: 'Respects hours worked' }, { g: 'skill', n: 'The CFO', d: 'Respects numbers' }, { g: 'charm', n: 'The CEO', d: 'Respects handicaps' }];
C.Q = {
  exp: ['Walk me through your résumé, slowly, while I read it for the first time.', 'Tell me about a time you did more than you were paid for. Assume it continues.', 'Describe a typical day. Now a longer one.', 'What did you actually do there?', 'How do you handle pressure, understaffing and Greg?', 'Why is there a gap here? Was it joy?'],
  skill: ['How many tennis balls fit in our severance budget?', 'Rate your Excel from one to “please don’t tell anyone.”', 'What can you do that a cheaper person cannot?', 'Sell me this pen. It is out of ink. So are we.', 'What does our company do? Asking for all of us.', 'Where do you see the numbers in five years?'],
  charm: ['Where do you see yourself in five years, and is it my chair?', 'Would you say you are fun, or a culture fit?', 'What is your greatest weakness? Make it a strength. Quickly.', 'Who do you know here?', 'If you were a kitchen appliance, would you unionize?', 'Do you play golf? There is a right answer.'],
};
C.LETTER = ['I bring years of', 'I am passionate about', 'Colleagues often mention my', 'I once led a team through', 'In closing, please consider my'];
C.SLIDES = ['Our vision is', 'Our moat is', 'The market rewards', 'Next quarter we double', 'Any questions about'];
// ---------- References: p = chance to vouch, w = counts as, lie = how hard lies hit ----------
C.REF = {
  mum:   { n: 'Your mother', p: .75, d: 'Uses a different surname. Cries a little.' },
  mate:  { n: 'Former flatmate', p: .65, d: 'Does a voice.' },
  land:  { n: 'Your landlord', p: .55, d: 'Wants you employed more than anyone.' },
  greg:  { n: 'Greg', p: .7, $: 3, cash: 1, d: 'Pays you $1 when it works. Do not ask why.' },
  prof:  { n: 'A professor', p: .8, $: 4, d: 'Remembers a student. Possibly you.' },
  boss:  { n: 'Your old boss', p: .6, $: 5, w: 2, d: 'Counts as two references.' },
  actor: { n: 'A hired actor', p: .85, $: 5, lie: 0, cash: -1, d: 'Lies do not matter. Costs $1 when it works.' },
  priest:{ n: 'Your priest', p: .95, $: 5, lie: 2, d: 'Lies count double. He knows.' },
  club:  { n: 'Someone from the club', p: .9, $: 7, d: 'Has never met you. Thinks you are terrific.' },
  twin:  { n: 'Your twin', p: .85, lie: 0, d: 'Lies do not matter. Answers to your name.' },
  uncle: { n: 'Your godfather, a chairman', p: .95, lie: 0, d: 'Lies do not matter. Inherited.' },
  dad:   { n: 'Your father, who owns the building', p: .99, lie: 0, w: 2, d: 'Counts as two. Lies do not matter. Inherited.' },
};
C.LIE = .07;

// ---------- Employers. t = target x, p = pulls, b = bonus $, f = favors ----------
C.CO = {
  stay:  { n: ['Internal promotion'], k: 'Where you work now', t: 1, p: 0, b: 0, f: 0, d: 'You must interview for the job you already do.' },
  start: { n: ['Blorply', 'Hummn', 'Zestify', 'Snackr'], k: 'Startup', t: 1.25, p: 0, b: 5, f: 0, skip: 'refs', d: 'Never checks references. The dog is on the board.' },
  ngo:   { n: ['Hearts & Minutes', 'The Caring Fund', 'Hope Logistics'], k: 'Nonprofit', t: .85, p: 0, b: -3, f: 0, d: 'Easier to please. Pays in meaning.' },
  gov:   { n: ['Dept. of Departments', 'Bureau of Forms', 'Ministry of Lanyards'], k: 'Government', t: 1.2, p: 1, b: 0, f: 0, d: 'One more turn in every round. There is a form for it.' },
  bank:  { n: ['Grift & Sterling', 'Pillar Capital', 'Mammon Partners'], k: 'Bank', t: 1.15, p: 0, b: 9, f: 0, extra: 'int2', d: 'Adds a second interview. Pays like it is sorry.' },
  fam:   { n: ['Dobbs & Son', 'Pruitt Brothers', 'Old Man Harkness Ltd'], k: 'Family business', t: .88, p: 0, b: 2, f: -9, d: 'No rewords. You are not the son.' },
  cons:  { n: ['Deckard Slide & Co', 'McBland', 'Bain-Adjacent'], k: 'Consultancy', t: 1.05, p: 0, b: 3, f: 0, extra: 'task', perk: 1, d: 'Adds a case assignment. Hands you a random perk if hired.' },
  agency:{ n: ['Loud Ideas', 'Studio Studio', 'The Kerning Room'], k: 'Agency', t: 1.12, p: 0, b: 0, f: 0, line: 1, d: 'If hired, adds an uncommon-or-better line to your résumé.' },
  gig:   { n: ['Errandly', 'Taskrabble', 'Hustl'], k: 'Gig app', t: 1.1, p: 0, b: -2, f: 2, d: 'Two extra rewords. You will have them.' },
  coin:  { n: ['MoonLedger', 'TrustMeCoin', 'Bagholdr'], k: 'Crypto firm', t: .82, p: 0, b: 0, f: 0, coin: 1, d: 'Low bar. 50% chance your bonus is worthless on arrival.' },
};

// ---------- Handicaps: whoever runs the hiring ----------
C.BOSS = {
  micro:  { n: 'The Micromanager', d: 'No rewords.', q: 'Just checking in on my earlier check-in.' },
  rto:    { n: 'The Clock Watcher', d: 'One fewer turn in every round.', q: 'I have a hard stop. It is you.' },
  pip:    { n: 'The Perfectionist', d: 'Targets are 25% higher.', q: 'We only hire the top one percent, twice.' },
  flat:   { n: 'The Skeptic', d: 'Two alike counts as rambling.', q: 'You said that already.' },
  freeze: { n: 'The Cost Cutter', d: 'You lose $1 every turn.', q: 'Parking is at your own expense.' },
  reorg:  { n: 'The Reorganizer', d: 'Your leftmost perk is switched off.', q: 'We have reimagined this interview without it.' },
  dry:    { n: 'The Wellness Officer', d: 'Coffee and Pizza parties give nothing and never match.', q: 'Have you considered water?' },
  late:   { n: 'The Late Arrival', d: 'The first turn of every round pays half.', q: 'Sorry, sorry. Where were we? Who are you?' },
  fact:   { n: 'The Fact Checker', d: 'Exaggerating works 25% less often.', q: 'I have it open in another tab.' },
  rise:   { n: 'The Goalpost Mover', d: 'Targets rise 4% every turn.', q: 'Great. Now what would great look like?' },
};
C.FINAL = {
  board:  { n: 'The Activist Investor', d: 'Targets are 20% higher and your leftmost perk is switched off.', q: 'We have full confidence in whoever is in that chair.' },
  press:  { n: 'The Press', d: 'No rewords, and exaggerating works 25% less often.', q: 'Sources close to you say hello.' },
};

// ---------- Events: every chance is printed on the button. fx ops: add, rm, cash, perk, cert ----------
C.EVENTS = [
  { n: 'You replied all', t: 'Four thousand people now know what you think of the Q3 offsite.', o: [
    { l: 'Own it', p: .5, w: [['add', 'shake', 1]], x: [['add', 'burn', 1]] },
    { l: 'Blame the intern', p: 1, w: [['cash', -2], ['rm', 'reject', 1]] } ] },
  { n: 'A recruiter slides in', t: '“Hi FIRSTNAME, your background in FIELD is a perfect fit.”', o: [
    { l: 'Take the call', p: .3, w: [['perk', 2]], x: [['add', 'reject', 1]] },
    { l: 'Mark as read', p: 1, w: [['cash', 2]] } ] },
  { n: 'Optional weekend hackathon', t: 'Attendance is optional. Attendance is being taken.', o: [
    { l: 'Attend', p: .65, w: [['add', 'kpi', 1]], x: [['add', 'burn', 1]] },
    { l: 'Have plans', p: 1, w: [['add', 'coffee', 1]] } ] },
  { n: 'Office lottery pool', t: 'Everyone chips in $3. If you skip it and they win, you work here alone.', o: [
    { l: 'Chip in $3', p: .1, w: [['cash', 37]], x: [['cash', -3]], need: 3 },
    { l: 'Do the math', p: 1, w: [] } ] },
  { n: 'You could post about this', t: 'You held a door open today. There is a leadership lesson in it.', o: [
    { l: 'Post it', p: .4, w: [['add', 'buzz', 1]], x: [['add', 'reject', 1]] },
    { l: 'Keep your dignity', p: 1, w: [['cash', 1]] } ] },
  { n: 'The founder’s desert retreat', t: 'There is a waiver. The waiver has a waiver.', o: [
    { l: 'Drink the tea', p: .5, w: [['rm', 'burn', 9], ['rm', 'reject', 2]], x: [['add', 'burn', 2]] },
    { l: 'Fake a cold', p: 1, w: [] } ] },
  { n: 'Anonymous feedback survey', t: 'Please sign in with your employee ID to begin the anonymous survey.', o: [
    { l: 'Be honest', p: .35, w: [['rm', 'reject', 3]], x: [['cash', -4]] },
    { l: 'All fives', p: 1, w: [['cash', 2]] } ] },
  { n: 'Evening MBA', t: 'Eleven modules on the word “leverage.”', o: [
    { l: 'Enroll for $7', p: 1, w: [['cash', -7], ['add', 'degree', 1], ['cert', 1]], need: 7 },
    { l: 'Read the summary', p: .25, w: [['cert', 1]], x: [] } ] },
  { n: 'Your expense report', t: 'It says “client dinner.” The client was you.', o: [
    { l: 'Submit it', p: .75, w: [['cash', 6]], x: [['cash', -8]] },
    { l: 'Eat the cost', p: 1, w: [['cash', -1], ['add', 'pizza', 1]] } ] },
  { n: 'Greg took credit for your work', t: 'The slide had your typo in it. They applauded the typo.', o: [
    { l: 'Confront Greg', p: .35, w: [['perk', 1]], x: [['add', 'burn', 1]] },
    { l: 'Let it go, badly', p: 1, w: [['cash', 4], ['add', 'reject', 1]] } ] },
  { n: 'Karaoke with leadership', t: 'The CFO has chosen a nine-minute song.', o: [
    { l: 'Duet', p: .5, w: [['add', 'golf', 1]], x: [['add', 'burn', 1]] },
    { l: 'Hold the coats', p: 1, w: [['add', 'shake', 1], ['cash', -2]] } ] },
  { n: 'You ran into your old boss', t: 'They remember you. They are deciding how.', o: [
    { l: 'Buy them lunch for $4', p: .7, w: [['cash', -4], ['ref', 'boss']], x: [['cash', -4]], need: 4 },
    { l: 'Hide behind a plant', p: 1, w: [] } ] },
  { n: 'A résumé coach has thoughts', t: '“You did not make coffee. You owned the coffee vertical.”', o: [
    { l: 'Listen', p: .6, w: [['inflate', 1]], x: [['cash', -3]] },
    { l: 'Stay truthful', p: 1, w: [['cash', 1]] } ] },
  { n: 'The stationery cupboard is open', t: 'No one is around. The camera is a sticker of a camera.', o: [
    { l: 'Help yourself', p: .7, w: [['add', 'stapler', 1]], x: [['cash', -3]] },
    { l: 'Close the door', p: 1, w: [] } ] },
];

// ---------- Inheritance (permanent). cost(level) ----------
C.INH = {
  auto:   { n: 'Ghostwriter', max: 1, c: [6], d: 'Can play any round for you. Honest, cautious, slightly bored.', e: () => 'on staff' },
  trust:  { n: 'Trust fund', max: 6, c: [5, 12, 25, 45, 80, 140], d: 'Start each career with +$3.', e: l => '+$' + l * 3 },
  base:   { n: 'Parents’ spare room', max: 3, c: [12, 45, 140], d: 'One more month of savings. The poor call this a second chance.', e: l => '+' + l + (l === 1 ? ' month' : ' months') },
  waive:  { n: 'They were expecting you', max: 9, c: [18, 28, 45, 70, 105, 155, 230, 340, 500], d: 'The hiring process is waived for your first jobs. Someone called ahead.', e: l => l + (l === 1 ? ' job' : ' jobs') + ' waived' },
  god:    { n: 'Family references', max: 2, c: [30, 110], d: 'A godfather who is a chairman. Then a father who owns the building.', e: l => l > 1 ? 'both' : 'godfather' },
  tutor:  { n: 'Private tutors', max: 4, c: [8, 20, 45, 90], d: 'Start with one fewer Rejection letter.', e: l => '−' + l + (l === 1 ? ' letter' : ' letters') },
  friend: { n: 'Family friend', max: 3, c: [10, 30, 70], d: 'Start with an extra Handshake.', e: l => '+' + l + (l === 1 ? ' Handshake' : ' Handshakes') },
  fund:   { n: 'Index fund', max: 10, c: [15, 30, 60, 110, 190, 300, 460, 700, 1000, 1500], d: 'Wealth grows by itself, even while the game is closed (up to 24 hours).', e: l => C.FUND[l] + ' per hour' },
  build:  { n: 'Name on a building', max: 99, c: l => Math.round(12 * Math.pow(1.32, l)), d: 'Everything you say is 10% more interesting. It is the same thing you said before.', e: l => '+' + l * 10 + '%' },
  phone:  { n: 'Media training', max: 2, c: [35, 120], d: '+1 reword per application.', e: l => '+' + l },
  net:    { n: 'Safety net', max: 2, c: [90, 320], d: '+1 turn in every round. They have all day for you.', e: l => '+' + l + (l === 1 ? ' turn' : ' turns') },
  poise:  { n: 'Unearned confidence', max: 5, c: [15, 35, 70, 120, 200], d: 'Counter-offers succeed 3% more often.', e: l => '+' + l * 3 + '%' },
  school: { n: 'Good school', max: 2, c: [25, 75], d: 'Start with a Power tie.', e: l => '+' + l + (l === 1 ? ' tie' : ' ties') },
  estate: { n: 'Estate planning', max: 5, c: [30, 65, 130, 240, 420], d: 'Careers leave 15% more wealth behind.', e: l => '+' + l * 15 + '%' },
  taste:  { n: 'Moves in better circles', max: 2, c: [40, 130], d: 'One more perk to choose from after every job.', e: l => 'buy 1 of ' + (3 + l) },
  office: { n: 'Corner office', max: 1, c: [160], d: 'A sixth perk slot.', e: l => 5 + l + ' slots' },
  spoon:  { n: 'Silver spoon', max: 1, c: [220], d: 'Start with Nepotism on your résumé. It was always there.', e: () => 'in mouth' },
};
C.FUND = [0, 3, 6, 11, 18, 28, 42, 60, 85, 120, 170];

// ---------- Birth: at = total inheritance levels ----------
C.CLASS = [
  { at: 0, n: 'Nobody', par: 'Two tired people', say: 'You have your health and an email address with numbers in it.' },
  { at: 3, n: 'Respectable', par: 'A dental hygienist and a man with a van', say: 'You own a suit. It is for funerals.' },
  { at: 8, n: 'Comfortable', par: 'An orthodontist and a landlord', say: 'You have been told you can be anything. You have been told by people who checked.' },
  { at: 16, n: 'Well connected', par: 'A judge and someone who “sits on things”', say: 'You have never filled in a form. You assumed they were decorative.' },
  { at: 26, n: 'Old money', par: 'A surname and a slightly older surname', say: 'You were on the waiting list for this job before you were conceived.' },
  { at: 40, n: 'Dynasty', par: 'A holding company', say: 'You are not born so much as announced to shareholders.' },
];
C.WAIVED = ['Your mother called ahead.', 'The interviewer works for your uncle.', 'They remember you from the boat.', 'Your name was already on the door.', 'They asked one question: how is your father?', 'The other candidates were thanked for their time.', 'HR described the process as “a formality, sir.”', 'You were at school with the building.', 'The chair was already warm.'];

// ---------- The game opens up one mechanic at a time. at = jobs landed before it appears ----------
C.UNLOCK = { resume: 1, reword: 1, cash: 2, perk: 2, sum: 2, odds: 2, tower: 3, offers: 3, cut: 3, lie: 3, refs: 3, counter: 4, buy: 4, hc: 4, event: 5, inflate: 5 };
// Which inheritance is on the table. need = an unlocked mechanic, runs = careers finished
C.INHWHEN = { trust: {}, base: {}, tutor: {}, friend: {}, build: { runs: 2 }, auto: { runs: 2 }, fund: { runs: 2 }, waive: { runs: 2 }, school: { runs: 3 }, god: { runs: 2, need: 'refs' }, phone: { runs: 3 }, taste: { runs: 3, need: 'perk' }, poise: { runs: 3, need: 'counter' }, net: { runs: 4 }, estate: { runs: 4 }, office: { runs: 4, need: 'perk' }, spoon: { runs: 5 } };
C.PEOPLE = ['Dana Harmon', 'Pat Lindqvist', 'Robin Achterberg', 'Sam Okafor', 'Alex Pruitt', 'Kim Vance', 'Jo Castellan', 'Chris Bloom', 'Toni Marsh', 'Lee Abernathy'];

// ---------- Story. Shown once per save, in order of the first match. at = jobs landed. ----------
// art: birth, table, resume, ad, face:<name>, refs, office, phone
C.PROLOGUE = [
  { art: 'birth', t: 'You are born', l: ['It is a Tuesday. Your parents are tired.', 'The nurse asks what you have to your name. Your mother checks. Nothing.'], b: 'Grow up' },
  { art: 'table', t: 'Twenty-two years later', l: ['You have a chair, a kettle, and two months of savings.', 'After that, the landlord would like the room back.'], b: 'Find work' },
  { art: 'resume', t: 'So you write a résumé', l: ['This is everything you have ever done.', 'The number is how interesting it is to an employer.'], b: 'Look for a job' },
  { art: 'ad', t: 'There is one job in the paper', l: ['You can afford four stamps.', 'Get Dana Harmon interested enough before they run out, and the job is yours.'], b: 'Write to Dana Harmon' },
];
C.STORY = {
  1: { art: 'office', t: 'You are an intern', l: ['It pays nothing. They mention this twice.', 'But you did learn something here, and it can go on your résumé.'], b: 'Clear out my desk' },
  '1b': { art: 'phone', t: 'Your mother calls', l: ['“I read your letter, love. You could always cross things out.”', 'You had not thought of that. From now on you can reword a line you do not like, a couple of times per application.'], b: 'Apply for a temp job' },
  2: { art: 'greg', t: 'You meet Greg', l: ['Greg started the same day as you. Greg already has a desk.', 'You, however, have been paid. Money buys perks, and perks make everything you say land better.'], b: 'See what is on offer' },
  '2b': { art: 'phone', t: 'Someone wants to meet you', l: ['If your letter works, there will be an interview. In a room. With eye contact.', 'You also find the odds, on a printout someone left in the copier. They are real. Nobody else seems to look at them.'], b: 'Write the letter' },
  3: { art: 'greg', t: 'Greg is your boss now', l: ['He says it is weird for him too.', 'You start looking around. It turns out there is more than one company, and you can cut things from a résumé.'], b: 'Look around' },
  '3b': { art: 'refs', t: 'The form has a box for references', l: ['People who will say you are good. You go through your phone. It does not take long.', 'They will be called after the interview. They might even say yes.'], b: 'Write down all three' },
  '3c': { art: 'table', t: 'It is late, and the letter is dull', l: ['You notice that nobody checks these.', 'From now on you can exaggerate: double the interest, or get caught and get none. Lies do make your references nervous.'], b: 'Stay a good person, for now' },
  4: { art: 'office', t: 'You have a career', l: ['There is a word for it now. You are allowed to negotiate, which means asking for more and possibly getting nothing.', 'You also start collecting contacts. Three people is not a network.'], b: 'Negotiate something' },
  '4b': { art: 'greg', t: 'Greg warns you about the next one', l: ['“The person hiring is a bit particular.”', 'From here on, whoever does the hiring bends a rule against you. You can always see who is coming, on the tower.'], b: 'Be flexible' },
  5: { art: 'office', t: 'People ask you things', l: ['You are senior enough for things to happen to you.', 'You also discover titles. “Coffee” could be “Beverage operations.” It is the same coffee. It is worth more.'], b: 'Update my résumé' },
  6: { art: 'phone', t: 'Your mother tells the neighbours', l: ['She says you are “in charge of a team.” You have not corrected her.', 'Your flatmate asks if you are hiring.'], b: 'Say you will see' },
  7: { art: 'greg', t: 'Greg reports to you', l: ['Neither of you mentions it. He brings you a coffee.', 'It is a very good coffee. You wonder what he wants.'], b: 'Drink it anyway' },
  8: { art: 'office', t: 'You have a door', l: ['You close it, to see how that feels.', 'The next job involves a dinner. There will be several forks.'], b: 'Practise with the forks' },
  9: { art: 'phone', t: 'Your landlord calls', l: ['He saw you in the trade press. He has always believed in you, he says, and raises the rent.', 'You could buy the building. It is a strange thought. You keep it.'], b: 'Keep it' },
  10: { art: 'greg', t: 'You let Greg go', l: ['It took nine minutes. He asked if you would be a reference.', 'You said of course. You have already forgotten the question.'], b: 'Take the lift up' },
  11: { art: 'office', t: 'One floor left', l: ['There is a photo of the chief executive in the lobby. The frame opens from the side, for convenience.', 'They will ask you to present to the board.'], b: 'Straighten the frame' },
};
C.DEATH = { art: 'table', t: 'The savings run out', l: ['You move back in with your mother. You are tired, and then, some decades later, you are not anything.', 'But you leave something behind. Not much. More than you were given.'], b: 'See how it went' };
C.REBIRTH = { art: 'birth', t: 'Your child is born', l: ['They have your eyes, and slightly more than nothing.', 'This is how it works, it turns out. Not in one life.'], b: 'Begin again' };
// One inline hint per screen, in your mother's words, the first time something is there.
C.HINTS = {
  resume: 'Pick one, love. It goes on your résumé, so it can come up in your next letters. A bigger number is better.',
  reword: 'If a line is no good, press Reword under it. Something else will come to mind. It could be better or worse, mind.',
  perk: 'You can afford one of these, I think. Whatever you buy keeps working for the rest of your career.',
  sum: 'Substance is what you said. Delivery is how well it landed. They multiply, so you want some of both.',
  int: 'Listen to the question! Anything from the part of your résumé they ask about counts double.',
  offers: 'Three places, same job. The big number is your chance of getting it if you are honest and do not reword anything.',
  cut: 'You can throw things off your résumé now. I would start with the rejection letters.',
  lie: 'If you exaggerate and they believe it, it counts double. If they do not, it counts for nothing. I did not raise a liar, but I did raise a realist.',
  refs: 'I am at the top, look! The number is how likely each of us is to say something nice. Tap a name to swap it.',
  counter: 'You could ask for double. They might also take it back. Your father did that once. We do not talk about it.',
  buy: 'There are courses and contacts for sale now. A better contact than your landlord would not hurt.',
  hc: 'This one is difficult. The yellow note says how. It counts for the whole application.',
  task: 'A normal evening is safe. Staying up all night is worth more, unless you fall asleep on it.',
  event: 'Things happen, love. It says what the chances are on each button.',
  inflate: 'You can give things on your résumé a grander title. Every copy of it gets more interesting.',
  int2: 'Stay on the subject this time. Anything else only counts for half.',
  dinner: 'Tap who you want to talk to. Each of them cares about one thing. Do not talk to the same one all night.',
  board: 'They want more with every slide. Be quick.',
  reject: 'It happens. You can try somewhere else as long as you have savings. Getting a job earns a month back.',
  born: 'Everyone is dealt one of these at birth. You do not get to choose. You get to live with it.',
  will: 'Spend what you were left. It stays in the family, so every next life starts a bit further up.',
};
C.READS = { low: ['{n} uses it as a coaster.', '{n} reads the first line, twice, then stops.', '{n} puts it on a pile. The pile is a bin.'], mid: ['{n} reads it to the end.', '{n} reads it over lunch.', '{n} underlines something.'], high: ['{n} calls someone over to look at it.', '{n} reads it standing up.', '{n} asks who this is.'] };

// ---------- Birth conditions: one per life, drawn at random. ----------
// w = weight, g = good/mixed/bad (family standing tilts these), min/max = birth class, easy = allowed in a first life
C.COND = {
  middle: { n: 'Middle child', w: 10, g: 1, easy: 1, need: 'reword', d: '+1 reword in every application.', f: 'You are used to rephrasing until someone listens.', m: { fav: 1 } },
  tall:   { n: 'Tall', w: 8, g: 1, easy: 1, d: 'Everything you say is 15% more interesting.', f: 'There are studies. This is all they say.', m: { imp: 1.15 } },
  looks:  { n: 'Good-looking', w: 8, g: 1, easy: 1, d: 'Start with 2 extra Handshakes.', f: 'People assume you are also kind.', add: { shake: 2 } },
  gifted: { n: 'Gifted child', w: 8, g: 0, d: 'Start with 2 Degrees and 1 Burnout.', f: 'Read at three. Tired at nine.', add: { degree: 2, burn: 1 } },
  first:  { n: 'Firstborn', w: 8, g: 0, easy: 1, d: '+1 month of savings. Targets are 10% higher.', f: 'They had a plan for you. It was laminated.', life: 1, m: { tgt: 1.1 } },
  slump:  { n: 'Born in a recession', w: 9, g: -1, easy: 1, d: 'Start with $0. Targets are 10% lower.', f: 'Nobody expected much, and the crib was leased.', cash: -99, m: { tgt: .9 } },
  monday: { n: 'Born on a Monday', w: 9, g: -1, d: 'Start with 2 extra Rejection letters and +$5.', f: 'The first one was from the maternity ward.', add: { reject: 2 }, cash: 5 },
  early:  { n: 'Born early', w: 7, g: 0, d: 'The first turn of every round gives ×1.8. The last gives half.', f: 'You peak in the lobby.', m: { a: 1.8, z: .5 } },
  late:   { n: 'Two weeks overdue', w: 7, g: 0, d: 'The last turn of every round gives ×2. The first gives half.', f: 'You had a deadline and chose drama.', m: { a: .5, z: 2 } },
  twin:   { n: 'Twin', need: 'refs', w: 6, g: 1, d: 'Your twin is a reference: 85%, and lies do not matter.', f: 'Will pretend to be anyone. Has pretended to be you.', ref: 'twin' },
  liar:   { n: 'Born liar', need: 'refs', w: 7, g: 0, d: 'Exaggerating works 15% more often. References vouch 10% less.', f: 'Your first word was “allegedly.”', m: { lie: .15, ref: -.1 } },
  honest: { n: 'Raised by honest people', need: 'lie', w: 7, g: -1, d: 'You cannot exaggerate. Everything you say is 25% more interesting.', f: 'They meant well. That was the problem.', m: { nolie: 1, imp: 1.25 } },
  colic:  { n: 'Never slept', need: 'hc', w: 6, g: 0, d: 'All-nighters never crash. Start with 1 Burnout.', f: 'Your parents still flinch at doorbells.', add: { burn: 1 }, m: { owl: 1 } },
  feud:   { n: 'Family feud', need: 'refs', w: 6, g: 0, d: 'Start with +$9. Your mother will not be a reference.', f: 'It was about a boat. It is always about a boat.', cash: 9, drop: 'mum' },
  town:   { n: 'Wrong side of town', w: 8, g: -1, max: 2, d: '+2 months of savings. Start with 2 extra Rejection letters.', f: 'Your postcode gets its own follow-up question.', add: { reject: 2 }, life: 2 },
  swap:   { n: 'Switched at birth', w: 4, g: 1, max: 1, d: 'Start with +$10 and a Power tie.', f: 'Somewhere a banker’s real child is good with engines.', add: { tie: 1 }, cash: 10 },
  course: { n: 'Born on the ninth hole', w: 8, g: 1, min: 2, d: 'Start with 2 Golf clubs.', f: 'Your father finished the round.', add: { golf: 2 } },
  chair:  { n: 'Born in a boardroom', w: 7, g: 1, min: 3, d: 'Start with Nepotism, already inflated.', f: 'The motion to name you passed unanimously.', add: { nepo: 1 }, pol: 'nepo' },
  tower:  { n: 'Named after the building', w: 7, g: 1, min: 4, d: 'Everything you say is 40% more interesting.', f: 'Or the building after you. The lawyers are checking.', m: { imp: 1.4 } },
};

// ---------- Economic conditions (difficulty). Cumulative rules live in engine ----------
C.ECO = [
  { n: 'Golden age', t: 1, w: 1, d: 'One salary bought a house. Enjoy it.' },
  { n: 'Soft landing', t: 1.3, w: 1.5, d: 'Targets +30%.' },
  { n: 'Hiring freeze', t: 1.6, w: 2.2, fav: -1, d: 'Targets +60%. One fewer reword.' },
  { n: 'Headwinds', t: 2.1, w: 3.2, fav: -1, rej: 2, d: 'Targets +110%. One fewer reword. Two extra Rejection letters.' },
  { n: 'Recession', t: 3, w: 5, fav: -1, rej: 2, tax: 1, d: 'Targets ×3. As above, and everything costs $1 more.' },
  { n: 'Unprecedented times', t: 4.5, w: 8, fav: -1, rej: 2, tax: 1, burn: 1, d: 'Targets ×4.5. As above, and you start with a Burnout. This has all happened before.' },
];

// ---------- Milestones ----------
C.ACH = {
  hired:   { n: 'Gainfully employed', d: 'Get a job.', w: 2 },
  fired:   { n: 'Pursuing other opportunities', d: 'Run out of savings.', w: 3 },
  three:   { n: 'On message', d: 'Land a theme, three alike.', w: 2 },
  four:    { n: 'Personal brand', d: 'Land four alike.', w: 8 },
  five:    { n: 'Groupthink', d: 'Land five alike.', w: 20 },
  one:     { n: 'Overqualified', d: 'Clear a round in a single turn.', w: 8 },
  ten:     { n: 'Overprepared', d: 'Finish a round at 10 times its target.', w: 15 },
  last:    { n: 'Works well under pressure', d: 'Clear a round on the very last turn.', w: 4 },
  odds:    { n: 'Statistically unwise', d: 'Get a job you had under a 15% chance of getting.', w: 12 },
  liar:    { n: 'Creative with dates', d: 'Get hired after telling 4 lies.', w: 10 },
  caught:  { n: 'It was a figure of speech', d: 'Get caught exaggerating.', w: 3 },
  saint:   { n: 'Painfully honest', d: 'Become a Director without telling a single lie.', w: 25 },
  night:   { n: 'Portfolio piece', d: 'Survive two all-nighters in one assignment.', w: 8 },
  counter: { n: 'Knows their worth', d: 'Win three counter-offers in a row.', w: 10 },
  greedy:  { n: 'Did not know their worth', d: 'Lose a bonus of $10 or more to a counter-offer.', w: 6 },
  inflate: { n: 'Words mean things', d: 'Inflate one résumé line twice.', w: 5 },
  rich:    { n: 'Comfortable, they say', d: 'Hold $50 at once.', w: 10 },
  k10:     { n: 'Key contributor', d: 'Score 10,000 in one turn.', w: 10 },
  m1:      { n: 'Too big to fail', d: 'Score 1,000,000 in one turn.', w: 50 },
  lead:    { n: 'People person', d: 'Become a Team lead.', w: 6 },
  dir:     { n: 'Leans back in chair', d: 'Become a Director.', w: 12 },
  ceo:     { n: 'Self-made', d: 'Become Chief executive.', w: 40 },
  waived:  { n: 'Meritocracy', d: 'Become a Team lead without a single interview.', w: 15 },
  births:  { n: 'Seen every ceiling', d: 'Be born under 10 different conditions.', w: 20 },
  jar:     { n: 'Will not retire', d: 'Get 15 jobs in one career.', w: 60 },
};

C.POSTERS = [
  'Teamwork: a way to share the blame.', 'You miss 100% of the promotions Greg takes.', 'Hard work pays off. Consult the panel for how often.',
  'There is no “I” in “layoffs.” There is one in “severance,” if you squint.', 'Your call is important to us. Your calling is not.', 'The process is fair. It was designed by the people who passed it.',
  'You were our second choice out of two.', 'Believe in yourself. The target does not.', 'There is no daily streak. Go outside.', 'Past performance is no guarantee of anything, including the past.',
];
C.LOSE = ['They write down one word. It is short.', 'Noted, and forgotten.', 'They look at the clock, then at a second clock.', 'A long “hmm.” Not the good kind.', 'They ask if you would like some water.', 'Someone in the corridor laughs. It is unrelated. Probably.', 'They nod the way people nod at weather.'];
C.WINS = [[.12, 'Noted'], [.3, 'Meets expectations'], [.6, 'Exceeds expectations'], [1, 'Leadership material'], [3, 'Visionary'], [1e9, 'Disruption']];
C.MERIT = ['your 5 a.m. routine', 'cold showers', 'a firm handshake', 'your podcast', 'grit', 'never once asking for help', 'journaling', 'reading the first third of many books'];
C.REGRET = ['After careful consideration, which took place in a lift, we have decided to move forward with other candidates.', 'The standard of applicants was very high. You were also an applicant.', 'We will keep your résumé on file. The file is a metaphor.', 'We loved meeting you, and wish to stop.', 'We have decided to hire internally, externally, or anyone else.'];
C.CAUSE = ['Ran out of savings one interview early.', 'Moved home. The room is a gym now.', 'Was described as “a strong candidate” until the end.', 'Took a break from the job market. It did not notice.', 'Is now open to work, in green, forever.'];

root.C = C;
if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);

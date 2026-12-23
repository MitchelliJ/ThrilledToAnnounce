// All game data: symbols, perks, companies, managers, events, inheritance, copy.
// Classic script (works from file://) that also loads in Node for tests.
(function (root) {
const C = {};

// ---------- Résumé lines (reel symbols). v = points, r = rarity (null = never offered) ----------
C.SYM = {
  reject:  { n: 'Rejection letter', v: 0,  r: null, d: 'Pays nothing. Never matches. Three or more at once earns 1 favor.', f: 'We will keep your details on file. The file is a bin.' },
  coffee:  { n: 'Coffee',           v: 3,  r: 0, $: 2, d: '3 points.', f: 'Legally distinct from a personality.' },
  email:   { n: 'Email',            v: 4,  r: 0, $: 2, d: '4 points.', f: 'Hope this finds you before I do.' },
  meeting: { n: 'Meeting',          v: 6,  r: 0, $: 3, d: '6 points. Matches Emails, because it could have been one.', f: 'Quick sync to align on the sync.' },
  sheet:   { n: 'Spreadsheet',      v: 8,  r: 0, $: 3, d: '8 points.', f: 'final_v7_REAL_final(2)' },
  shake:   { n: 'Handshake',        v: 4,  r: 0, $: 4, d: '4 points, +2 mult.', f: 'It is not what you know.' },
  pizza:   { n: 'Pizza party',      v: 2,  r: 0, $: 3, d: '2 points. Three or more: ×4.', f: 'In lieu of a raise.' },
  stapler: { n: 'Stolen stapler',   v: 5,  r: 1, $: 4, d: '5 points, +$1 every time it lands.', f: 'The only equity you will ever vest.' },
  tie:     { n: 'Power tie',        v: 13, r: 1, $: 5, d: '13 points.', f: 'A small leash you buy yourself.' },
  degree:  { n: 'Degree',           v: 20, r: 1, $: 4, d: '20 points, −$1 every time it lands.', f: 'Paid off by the time you retire. If you retire.' },
  kpi:     { n: 'KPI chart',        v: 4,  r: 1, $: 6, d: '4 points. Every KPI gains +2 points for good each time one lands.', f: 'The line goes up. Nobody asks which line.' },
  axe:     { n: 'Restructuring',    v: 9,  r: 1, $: 5, d: '9 points. Each one that lands deletes a Rejection letter from your résumé.', f: 'We are a family. Families downsize.' },
  buzz:    { n: 'Buzzword',         v: 2,  r: 2, $: 7, d: 'Wild. 2 points. Matches anything.', f: 'Means whatever the room needs it to.' },
  golf:    { n: 'Golf clubs',       v: 5,  r: 2, $: 7, d: '5 points, ×1.5.', f: 'Where the decision was already made.' },
  nepo:    { n: 'Nepotism',         v: 20, r: 3, $: 10, d: '20 points, ×2.', f: 'Congratulations on earning this.' },
  burn:    { n: 'Burnout',          v: 0,  r: null, d: '×0.6. Never matches.', f: 'Have you tried the meditation app?' },
};

C.HANDS = {
  none:  { n: 'No match',      m: 1 },
  pair:  { n: 'Pair',          m: 2,  up: [4, 1],  cert: 'Certified Team Player' },
  two:   { n: 'Two pair',      m: 4,  up: [8, 2],  cert: 'Matrix Management 101' },
  three: { n: 'Three of a kind', m: 5, up: [10, 3], cert: 'Six Sigma Beige Belt' },
  full:  { n: 'Full house',    m: 8,  up: [15, 4], cert: 'Agile Scrum Archduke' },
  four:  { n: 'Four of a kind', m: 11, up: [20, 6], cert: 'Executive Presence (Online)' },
  five:  { n: 'Five of a kind', m: 20, up: [30, 10], cert: 'Honorary Doctorate' },
};
C.HAND_ORDER = ['five', 'four', 'full', 'three', 'two', 'pair', 'none'];

// ---------- Perks ----------
C.PERK = {
  pong:   { n: 'Ping-pong table',     r: 0, $: 4, d: '+3 mult.', f: 'Untouched since the photo shoot.' },
  desk:   { n: 'Standing desk',       r: 0, $: 4, d: '+15 points.', f: 'Suffer vertically.' },
  snacks: { n: 'Free snacks',         r: 0, $: 4, d: 'Each Coffee gives +8 points.', f: 'Cheaper than letting you go home.' },
  open:   { n: 'Open-plan office',    r: 0, $: 5, d: '+1 mult for each different line showing.', f: 'Collaboration, or hearing Greg chew.' },
  reply:  { n: 'Reply-all',           r: 0, $: 5, d: 'Each Email or Meeting gives +4 points for every Email or Meeting showing.', f: 'Please remove me from this thread.' },
  excel:  { n: 'Knows Excel',         r: 0, $: 5, d: 'Each Spreadsheet gives +3 mult.', f: 'A curse. Tell no one.' },
  skin:   { n: 'Thick skin',          r: 0, $: 4, d: 'Each Rejection letter gives +5 points and +1 mult.', f: 'Growth mindset. Shrinking everything else.' },
  mentor: { n: 'Mentor',              r: 0, $: 5, d: '+1 favor per job.', f: 'Bought their house for eleven dollars.' },
  salary: { n: 'Leaked salary sheet', r: 0, $: 4, d: '+$3 every promotion.', f: 'Greg makes HOW much?' },
  dress:  { n: 'Dress for the job you want', r: 1, $: 6, d: '+1 mult for every $4 you hold (max +15).', f: 'You want to be a wizard. Wear the blazer.' },
  rank:   { n: 'Stack ranking',       r: 1, $: 6, d: '×1.5 on a pair or two pair.', f: 'Someone has to be the bottom ten percent.' },
  imp:    { n: 'Impostor syndrome',   r: 1, $: 6, d: '×2.5 when nothing matches.', f: 'Finally, a use for it.' },
  pto:    { n: 'Unlimited PTO',       r: 1, $: 6, d: '×3 on the first pull of a job.', f: 'Unlimited, as in undefined.' },
  panic:  { n: 'Deadline panic',      r: 1, $: 6, d: '×2 on the last two pulls of a job.', f: 'The only project management that works.' },
  k401:   { n: 'Retirement plan',     r: 1, $: 6, d: 'Every promotion: +$1 per $5 held (max $6).', f: 'Hope you like the number 71.' },
  union:  { n: 'Union card',          r: 1, $: 7, d: 'Targets are 15% lower.', f: 'Management would like a quick chat.' },
  over:   { n: 'Unpaid overtime',     r: 1, $: 5, d: '+2 pulls per job. Adds 1 Burnout every promotion.', f: 'Exposure to working more.' },
  hustle: { n: 'Hustle podcast',      r: 1, $: 5, d: 'Burnout gives ×1.5 instead of ×0.6.', f: 'Sleep is a competitor.' },
  pad:    { n: 'Padded résumé',       r: 1, $: 5, d: '+1 point per line on your résumé.', f: 'Fluent in Spanish (restaurant).' },
  mom:    { n: 'Momentum',            r: 1, $: 6, d: '+2 mult for each matching pull in a row before this one.', f: 'Do not look down.' },
  ai:     { n: 'AI pilot program',    r: 1, $: 6, d: 'Every promotion: deletes your worst résumé line.', f: 'It is learning so much from you.' },
  sev:    { n: 'Severance clause',    r: 1, $: 5, d: 'Miss a target but reach 70%: keep climbing. Used up.', f: 'Failing upward, in writing.' },
  okr:    { n: 'OKR framework',       r: 1, $: 5, d: 'KPI charts grow twice as fast.', f: 'Objective: have objectives.' },
  syn:    { n: 'Synergy',             r: 2, $: 8, d: '×2 on three of a kind or better.', f: 'Nobody knows. Nobody will ask.' },
  stock:  { n: 'Stock options',       r: 2, $: 8, d: '×1.0, growing by ×0.25 every promotion.', f: 'Priced at yesterday’s optimism.' },
  thought:{ n: 'Thought leadership',  r: 2, $: 8, d: 'Each Buzzword gives ×1.5.', f: 'My toddler taught me B2B sales.' },
  lean:   { n: 'One-page résumé',     r: 2, $: 8, d: '×2 while your résumé has 12 lines or fewer.', f: 'White space communicates confidence.' },
  consult:{ n: 'Consultant',          r: 2, $: 8, d: '×1.4 for each empty perk slot.', f: 'Borrows your watch, bills you the time.' },
  club:   { n: 'Club membership',     r: 2, $: 8, d: 'Handshakes and Golf clubs each give ×1.3.', f: 'You had to be there. You could not be there.' },
  name:   { n: 'Famous surname',      r: 3, $: 11, d: '×2.5.', f: 'No relation. (Relation.)' },
};
C.RAR = ['Common', 'Uncommon', 'Rare', 'Unfair'];

// ---------- The ladder ----------
C.STAGES = [
  { n: 'Unemployed', memo: 'Entry level. Five years of experience required. The machine takes applications.' },
  { n: 'Unpaid intern', memo: 'You are compensated in exposure, chiefly to the photocopier.' },
  { n: 'Temp', memo: 'Your badge says VISITOR. It has said that for eight months.' },
  { n: 'Junior associate', memo: 'You now have an email signature. It is longer than your emails.' },
  { n: 'Associate', memo: 'More responsibility, meaning a fourth reel. It is not reflected in your salary.' },
  { n: 'Senior associate', memo: 'Same job. You are now also blamed.' },
  { n: 'Team lead', memo: 'You no longer do the work. You ask how the work is going.' },
  { n: 'Middle manager', memo: 'You forward things down. You forward things up. You are a pipe.' },
  { n: 'Director', memo: 'A fifth reel, and a chair that leans. You have opinions about fonts now.' },
  { n: 'Vice president', memo: 'There are 340 vice presidents. You are on the good floor.' },
  { n: 'Senior vice president', memo: 'You say “let’s take this offline” in rooms with no line.' },
  { n: 'Chief executive', memo: 'You did it alone. The memoir will say so. Someone will write the memoir.' },
];
C.ENDLESS = ['Chairman', 'Chairman emeritus', 'Founder in residence', 'Advisor to several wars', 'Name of a stadium', 'Voice in the elevator', 'Head in a jar', 'Index fund'];
C.TARGETS = [45, 85, 140, 230, 560, 1050, 1850, 3300, 9000, 18000, 36000, 75000];

// ---------- Employers. t = target x, p = pulls, b = bonus $, f = favors ----------
C.CO = {
  stay:  { n: ['Internal promotion'], k: 'Stay put', t: 1, p: 0, b: 0, f: 0, d: 'No surprises. That is the surprise.' },
  start: { n: ['Blorply', 'Hummn', 'Zestify', 'Snackr'], k: 'Startup', t: 1.35, p: 0, b: 6, f: 0, d: 'Bigger target, bigger bonus. The dog is on the board.' },
  ngo:   { n: ['Hearts & Minutes', 'The Caring Fund', 'Hope Logistics'], k: 'Nonprofit', t: .8, p: 0, b: -3, f: 0, d: 'Easier target, smaller bonus. Paid in meaning.' },
  gov:   { n: ['Dept. of Departments', 'Bureau of Forms', 'Ministry of Lanyards'], k: 'Government', t: 1.35, p: 3, b: 0, f: 0, d: 'More time to do more paperwork about the time.' },
  bank:  { n: ['Grift & Sterling', 'Pillar Capital', 'Mammon Partners'], k: 'Bank', t: 1.6, p: 0, b: 10, f: 0, d: 'You will be very rich and very awake.' },
  fam:   { n: ['Dobbs & Son', 'Pruitt Brothers', 'Old Man Harkness Ltd'], k: 'Family business', t: .85, p: 0, b: 2, f: -9, d: 'No favors. You are not the son.' },
  cons:  { n: ['Deckard Slide & Co', 'McBland', 'Bain-Adjacent'], k: 'Consultancy', t: 1.1, p: 0, b: 3, f: 0, add: ['burn', 1], perk: 1, d: 'Comes with a random perk and 1 Burnout.' },
  agency:{ n: ['Loud Ideas', 'Studio Studio', 'The Kerning Room'], k: 'Agency', t: 1.15, p: 0, b: 0, f: 0, line: 1, d: 'Adds a random uncommon-or-better line to your résumé.' },
  gig:   { n: ['Errandly', 'Taskrabble', 'Hustl'], k: 'Gig app', t: 1.5, p: 4, b: -2, f: 1, d: 'Be your own boss. Your boss is terrible.' },
  coin:  { n: ['MoonLedger', 'TrustMeCoin', 'Bagholdr'], k: 'Crypto firm', t: .75, p: 0, b: 0, f: 0, coin: 1, d: 'Low target. 50% chance your bonus is worthless on arrival.' },
};

// ---------- Managers (every third job) ----------
C.BOSS = {
  micro:  { n: 'The Micromanager', d: 'No favors. They noticed.', q: 'Just checking in on my earlier check-in.' },
  rto:    { n: 'The Office Enthusiast', d: '1 fewer pull. It is the commute.', q: 'Culture happens near me.' },
  pip:    { n: 'The Improvement Planner', d: 'Target is 30% higher.', q: 'This is a supportive document.' },
  flat:   { n: 'The Flat Hierarchist', d: 'A pair counts as no match.', q: 'There are no bosses here. Do it by Friday.' },
  freeze: { n: 'The Cost Cutter', d: 'You lose $1 on every pull.', q: 'We are all making sacrifices. You first.' },
  reorg:  { n: 'The Reorganizer', d: 'Your leftmost perk is switched off.', q: 'Your role has been reimagined without it.' },
  dry:    { n: 'The Wellness Officer', d: 'Coffee and Pizza parties pay nothing and never match.', q: 'Have you considered water?' },
  late:   { n: 'The Slow Starter', d: 'Your first two pulls pay half.', q: 'Let’s spend some time on introductions.' },
};
C.FINAL = {
  board:  { n: 'The Board', d: 'Target is 25% higher and your leftmost perk is switched off.', q: 'We have full confidence in whoever is in that chair.' },
  share:  { n: 'The Shareholders', d: 'Every pull raises the target by 6%.', q: 'And next quarter?' },
  press:  { n: 'The Press', d: 'No favors. The first two pulls pay half.', q: 'Sources close to you say hello.' },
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
  { n: 'The stationery cupboard is open', t: 'No one is around. The camera is a sticker of a camera.', o: [
    { l: 'Help yourself', p: .7, w: [['add', 'stapler', 1]], x: [['cash', -3]] },
    { l: 'Close the door', p: 1, w: [] } ] },
];

// ---------- Inheritance (permanent). cost(level) ----------
C.INH = {
  auto:   { n: 'Personal assistant', max: 1, c: [6], d: 'Unlocks auto-pull. Delegate the gambling.', e: () => 'on staff' },
  trust:  { n: 'Trust fund', max: 6, c: [5, 12, 25, 45, 80, 140], d: 'Start each career with +$3.', e: l => '+$' + l * 3 },
  tutor:  { n: 'Private tutors', max: 4, c: [8, 20, 45, 90], d: 'Start with one fewer Rejection letter.', e: l => '−' + l + (l === 1 ? ' letter' : ' letters') },
  friend: { n: 'Family friend', max: 3, c: [10, 30, 70], d: 'Start with an extra Handshake.', e: l => '+' + l + (l === 1 ? ' Handshake' : ' Handshakes') },
  fund:   { n: 'Index fund', max: 10, c: [15, 30, 60, 110, 190, 300, 460, 700, 1000, 1500], d: 'Wealth grows by itself, even while the game is closed (up to 24 hours).', e: l => C.FUND[l] + ' per hour' },
  build:  { n: 'Name on a building', max: 99, c: l => Math.round(12 * Math.pow(1.32, l)), d: 'Every pull pays 10% more.', e: l => '+' + l * 10 + '% pay' },
  phone:  { n: 'Someone to call', max: 2, c: [35, 120], d: '+1 favor per job.', e: l => '+' + l + (l === 1 ? ' favor' : ' favors') },
  net:    { n: 'Safety net', max: 2, c: [50, 180], d: '+1 pull per job. Others call it courage.', e: l => '+' + l + (l === 1 ? ' pull' : ' pulls') },
  poise:  { n: 'Unearned confidence', max: 5, c: [15, 35, 70, 120, 200], d: 'Counter-offers succeed 3% more often.', e: l => '+' + l * 3 + '%' },
  school: { n: 'Good school', max: 2, c: [25, 75], d: 'Start with a Power tie.', e: l => '+' + l + (l === 1 ? ' tie' : ' ties') },
  estate: { n: 'Estate planning', max: 5, c: [30, 65, 130, 240, 420], d: 'Careers leave 15% more wealth behind.', e: l => '+' + l * 15 + '%' },
  taste:  { n: 'Moves in better circles', max: 2, c: [40, 130], d: 'One more perk on offer at every networking event.', e: l => '+' + l + (l === 1 ? ' offer' : ' offers') },
  office: { n: 'Corner office', max: 1, c: [160], d: 'A sixth perk slot.', e: l => 5 + l + ' slots' },
  spoon:  { n: 'Silver spoon', max: 1, c: [220], d: 'Start with Nepotism on your résumé. It was always there.', e: () => 'in mouth' },
};
C.FUND = [0, 3, 6, 11, 18, 28, 42, 60, 85, 120, 170];

// ---------- Economic conditions (difficulty). Cumulative rules live in engine ----------
C.ECO = [
  { n: 'Golden age', t: 1, w: 1, d: 'One salary bought a house. Enjoy it.' },
  { n: 'Soft landing', t: 1.3, w: 1.5, d: 'Targets +30%.' },
  { n: 'Hiring freeze', t: 1.6, w: 2.2, fav: -1, d: 'Targets +60%. One fewer favor per job.' },
  { n: 'Headwinds', t: 2.1, w: 3.2, fav: -1, rej: 2, d: 'Targets +110%. One fewer favor. Two extra Rejection letters.' },
  { n: 'Recession', t: 3, w: 5, fav: -1, rej: 2, tax: 1, d: 'Targets ×3. As above, and everything costs $1 more.' },
  { n: 'Unprecedented times', t: 4.5, w: 8, fav: -1, rej: 2, tax: 1, burn: 1, d: 'Targets ×4.5. As above, and you start with a Burnout. This has all happened before.' },
];

// ---------- Milestones ----------
C.ACH = {
  hired:   { n: 'Gainfully employed', d: 'Get a job.', w: 2 },
  fired:   { n: 'Pursuing other opportunities', d: 'Get fired.', w: 3 },
  three:   { n: 'Alignment', d: 'Land three of a kind.', w: 2 },
  four:    { n: 'Overalignment', d: 'Land four of a kind.', w: 8 },
  five:    { n: 'Groupthink', d: 'Land five of a kind.', w: 20 },
  one:     { n: 'Overqualified', d: 'Beat a target with a single pull.', w: 10 },
  ten:     { n: 'Rewarded with more work', d: 'Finish a job at 10 times its target.', w: 15 },
  last:    { n: 'Works well under pressure', d: 'Hit a target on the very last pull.', w: 4 },
  odds:    { n: 'Statistically unwise', d: 'Beat a job you had under a 20% chance of surviving.', w: 12 },
  counter: { n: 'Knows their worth', d: 'Win three counter-offers in a row.', w: 10 },
  greedy:  { n: 'Did not know their worth', d: 'Lose a bonus of $10 or more to a counter-offer.', w: 6 },
  rich:    { n: 'Comfortable, they say', d: 'Hold $50 at once.', w: 10 },
  k10:     { n: 'Key contributor', d: 'Score 10,000 in one pull.', w: 10 },
  m1:      { n: 'Too big to fail', d: 'Score 1,000,000 in one pull.', w: 50 },
  lead:    { n: 'People person', d: 'Become a Team lead.', w: 6 },
  dir:     { n: 'Leans back in chair', d: 'Become a Director.', w: 12 },
  ceo:     { n: 'Self-made', d: 'Finish a career as Chief executive.', w: 40 },
  bad:     { n: 'Meritocracy', d: 'Get promoted past Associate with below-average luck.', w: 12 },
  jar:     { n: 'Will not retire', d: 'Reach job 16.', w: 60 },
};

C.POSTERS = [
  'Teamwork: a way to share the blame.', 'You miss 100% of the promotions Greg takes.', 'Hard work pays off. Consult the table for how often.',
  'There is no “I” in “layoffs.” There is one in “severance,” if you squint.', 'Your call is important to us. Your calling is not.', 'This machine does not cheat. It does not have to.',
  'Every near miss is a real miss.', 'Believe in yourself. The target does not.', 'There is no daily streak. Go outside.', 'Past performance is no guarantee of anything, including the past.',
];
C.LOSE = ['We went with another candidate.', 'The position has been filled. By the position.', 'Noted, and forgotten.', 'Let’s circle back never.', 'Not a culture fit.', 'Per my last silence.', 'We were looking for someone more you, but less.', 'Your message was read at 4:58 on a Friday.'];
C.WINS = [[.12, 'Noted'], [.3, 'Meets expectations'], [.6, 'Exceeds expectations'], [1, 'Promotion material'], [3, 'Visionary'], [1e9, 'Disruption']];
C.MERIT = ['your 5 a.m. routine', 'cold showers', 'a firm handshake', 'your podcast', 'grit', 'never once asking for help', 'journaling', 'reading the first third of many books'];
C.CAUSE = ['Position eliminated. Person included.', 'Mutual decision, made by one party.', 'Restructured into the car park.', 'Leaving to spend more time looking for work.', 'Badge stopped working before the meeting did.', 'Replaced by a shared inbox.'];

root.C = C;
if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);

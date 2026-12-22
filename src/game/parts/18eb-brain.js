// ---------- NPC brain: built in, no API. Understands requests, remembers them, and really does them ----------
const brMem = r => r.mem || (r.mem = { task: null, bought: {}, pleads: 0 });
function brPos(r) {
  if (r.vis && r.vis.pos) return r.vis.pos.clone();
  if (r.c) return r.c.pos.clone();
  if (r.car) return r.car.pos.clone();
  const b = r.st === 'work' ? r.wb : r.hb; return new V3(b.x, 0, b.z);
}
function brSay(r, t, face) { if (face && r.c) citizenSay(r.c, t); else phoneNotify(r, t); }
function brStart(r, task) {
  const pos = brPos(r); unmatRes(r);
  r.vis = { st: 'cmd', pos, h: 0, t: 0, task }; brMem(r).task = task;
}
function brainTry(r, text, face) {
  const t = ' ' + String(text).toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ') + ' ', m = brMem(r);
  const reply = s => { if (face) brSay(r, s, true); else setTimeout(() => brSay(r, s), 900); return true; };
  const please = /\b(please|pls|plz|come on|for me|i beg)\b/.test(t);
  // questions about what I was asked to do
  if (/\bdid (you|u) (buy|bought|get|do it|do that|go)\b/.test(t)) {
    const item = Object.keys(m.bought).pop();
    if (m.task && m.task.kind === 'buy') return reply(m.task.got ? 'Yes, I got the ' + m.task.item + '.' : "Not yet, I'm on my way to buy the " + m.task.item + '.');
    if (/\b(buy|bought|get|got)\b/.test(t)) {
      if (item) return reply('Yes, I bought the ' + item + '.');
      return reply("No, I haven't. You can ask me: buy bread.");
    }
    return reply(m.task ? "I'm still on it." : "I don't remember you asking me that.");
  }
  if (/\b(stop|never mind|nevermind|you can go|go home|bye)\b/.test(t)) {
    if (!r.vis) return reply('Okay, see you.');
    const from = nearestBld(brPos(r)); unmatRes(r); r.vis = { st: 'back', el: 0, rt: buildRoute(from, r.hb), dst: from, retries: 0, wait: 0 }; m.task = null;
    return reply('Okay, heading home.');
  }
  if (/\b(are (you|u) coming|(you|u) (are not|aren't|arent|r not) coming|where (are|r) (you|u)|how far)\b/.test(t) && brWhere(r)) return reply(brWhere(r));
  if (/\b(come|go|get) (to|over|and see|see|visit)\b|\bcome here\b|\bcome now\b|\bvisit me\b/.test(t) && !/\b(with me|walk|tree)\b/.test(t)) return brComeOver(r, reply, /\b(place|house|home)\b/.test(t));
  let task = null, yes = '';
  const buy = t.match(/\bbuy (?:me )?(?:a |an |some |the )?([a-z ]+?) $/);
  if (buy) {
    const shop = buildings.filter(b => b.purpose === 'market').sort((a, b) => brPos(r).distanceTo(new V3(a.x, 0, a.z)) - brPos(r).distanceTo(new V3(b.x, 0, b.z)))[0];
    if (!shop) return reply("I don't know any shop.");
    task = { kind: 'buy', item: buy[1].trim(), x: shop.x, z: shop.z, got: false }; yes = "Okay, I'll go and buy " + task.item + '.';
  } else if (/\btree\b/.test(t) && /\b(wait|go|stand|meet|be)\b/.test(t)) {
    const n = nearestNode(P.pos, 'wood'); if (!n) return reply("I don't see a tree.");
    task = { kind: 'go', x: n.pos.x + 1.5, z: n.pos.z, place: 'the tree' }; yes = "Okay, I'll wait by that tree.";
  } else if (/\b(follow me|go for a walk|take a walk|walk with me|come with me|let's go|lets go)\b/.test(t)) {
    task = { kind: 'follow' }; yes = /walk/.test(t) ? 'A walk sounds nice. Lead the way!' : 'Right behind you.';
  } else if (/\b(wait here|stay here|wait for me|stay there|wait there)\b/.test(t)) {
    task = { kind: 'go', x: P.pos.x + 1.5, z: P.pos.z, place: 'here' }; yes = "Okay, I'll wait right here.";
  }
  if (!task) { if (/\b(come|visit|meet|over here|pick me|hang out|see you)\b/.test(t)) return false; return reply(brainTalk(r, t)); }
  // they can say no: it depends on affection, the hour, work, and how nicely you ask
  const like = FAM.aff[r.id] || 0; if (please) m.pleads++;
  const score = 0.6 + like / 200 + m.pleads * 0.25 - (r.st === 'work' ? 0.35 : 0) - (dayLight < 0.25 ? 0.35 : 0);
  if (score < 0.5) return reply(r.st === 'work' ? "I'm at work right now... I can't just leave." : "It's late. I'd rather not.");
  m.pleads = 0; m.asked = task.kind === 'buy' ? 'buy ' + task.item : task.kind === 'follow' ? 'come with you' : 'wait at ' + (task.place === 'here' ? 'that spot' : task.place); if (task.kind === 'buy') delete m.bought[task.item];
  brStart(r, task); return reply(yes);
}
function brainMove(r, dt) {
  const v = r.vis, k = v.task; let x = k.x, z = k.z, near = 1.2, sp = 2.6;
  if (k.kind === 'follow') { x = P.pos.x; z = P.pos.z; near = 2.5; sp = 5; }
  const moving = !navStep(v.nav || (v.nav = {}), v.pos, { x, z }, sp, dt, near); if (moving && v.nav.h !== undefined) v.h = v.nav.h;
  visPlace(r, { x: v.pos.x, z: v.pos.z, h: v.h, m: 'walk' }, dt, !moving);
  if (moving) return;
  if (k.kind === 'buy' && !k.got) {
    k.got = true; r.mem.bought[k.item] = true; phoneNotify(r, 'Got the ' + k.item + '. Bringing it to you.'); k.kind = 'follow';
    r.mem.task = null;
  } else if (k.kind === 'go' && !k.there) { k.there = true; phoneNotify(r, "I'm at " + k.place + ', waiting.'); }
}

// talking: answer what was actually said, with the same tastes every time
function brainTalk(r, t) {
  const R = seeded('me' + r.id + r.name), of = a => a[Math.floor(R() * a.length)], m = brMem(r);
  const food = of(['rice and beans', 'chapati', 'pizza', 'matooke', 'noodles', 'grilled chicken']), hobby = of(['football', 'music', 'drawing', 'dancing', 'reading', 'swimming']);
  const job = r.role === 'student' ? "I'm a student" : r.role === 'teacher' ? "I'm a teacher" : 'I work at ' + (r.workName || 'the office');
  const has = re => re.test(t), say = (topic, s) => { m.topic = topic; return s; };
  if (has(/\b(what did i (ask|tell|say)|what i asked)\b/)) return say('task', m.asked ? 'You asked me to ' + m.asked + '.' : "You haven't asked me to do anything yet.");
  if (has(/\bwhere (are|r) (you|u)\b|\bwhat (are|r) (you|u) doing\b|\bwyd\b|\bwya\b/)) {
    const k = r.vis && r.vis.st === 'cmd' && r.vis.task;
    return say('where', k ? (k.kind === 'follow' ? "I'm following you." : k.kind === 'buy' ? "I'm going to buy " + k.item + '.' : (k.there ? "I'm at " : "I'm going to ") + k.place + '.') : "I'm " + resStatus(r) + '.');
  }
  if (has(/\b(your name|who are you|who r u)\b/)) return say('name', "I'm " + r.name + '.');
  const nm = t.match(/\b(?:my name is|call me|i am called) ([a-z]+)/); if (nm) { m.you = nm[1][0].toUpperCase() + nm[1].slice(1); return say('name', 'Nice to meet you, ' + m.you + '.'); }
  if (has(/\bmy name\b/)) return say('name', m.you ? "You're " + m.you + '.' : "You haven't told me your name.");
  if (has(/\b(how are|how r|how's|hows|what's up|whats up|wassup|how you)\b/)) return say('mood', "I'm fine, thanks. " + (r.st === 'work' ? 'Busy at work. ' : '') + 'How are you?');
  if (has(/\b(i'm|im|i am|i feel) (not (fine|good|ok|okay)|sad|tired|bad|sick|angry|bored|lonely|stressed)\b/)) return say('feel', "I'm sorry. What happened?");
  if (has(/\b(i'm|im|i am|i feel|am) (fine|good|great|ok|okay|happy|well)\b/)) return say('mood', "I'm glad. What have you been up to?");
  if (has(/\b(house|home|live|room)\b/)) return say('house', has(/\b(your|you)\b/) ? "I've got a place not far from here. It's small but I like it." : 'Houses, yes. A good one needs a comfy bed and a kitchen. What about yours?');
  if (has(/\b(job|work|school|study|class|office|career)\b/)) return say('work', has(/\b(your|you|u)\b/) ? job + '. Some days are long.' : 'Work matters. Are you enjoying yours?');
  if (has(/\b(food|eat|hungry|cook|lunch|dinner|breakfast|drink)\b/)) return say('food', 'My favourite is ' + food + '. What do you like to eat?');
  if (has(/\b(hobby|fun|free time|football|music|sing|dance|dancing|draw|read|swim|game)\b/)) return say('hobby', 'I really enjoy ' + hobby + '. Do you?');
  if (has(/\b(family|mother|father|mum|dad|sister|brother|kids|children|married|husband|wife)\b/)) return say('family', FAM.spouse && FAM.spouse.id === r.id ? "We're family now. I love our home." : "My family means a lot to me. I'm not married. Are you close to yours?");
  if (has(/\b(car|drive|driving|motor)\b/)) return say('car', has(/\b(your|you)\b/) ? 'I sometimes drive to work. Traffic can be awful.' : 'Cars are nice. Just drive carefully.');
  if (has(/\b(police|thief|steal|crime|gun)\b/)) return say('police', "That worries me. I'd rather stay out of trouble.");
  if (has(/\b(moon|space|ufo|planet|rocket|nasa|mars)\b/)) return say('space', "Space amazes me. Have you been up there?");
  if (has(/\b(weather|rain|sun|hot|cold|night|morning|today)\b/)) return say('time', dayLight < 0.25 ? "It's dark out. I like quiet nights." : "It's a good day to be outside.");
  if (has(/\b(love|like me|miss|cute|beautiful|handsome|pretty|date|kiss)\b/)) return say('love', (FAM.aff[r.id] || 0) > 50 ? 'I like you too. I enjoy being with you.' : "That's sweet, but we're still getting to know each other.");
  if (has(/\b(sorry)\b/)) return say('sorry', "It's okay.");
  if (has(/\b(thanks|thank you|thx)\b/)) return say(m.topic, "You're welcome.");
  if (has(/^ (hi|hey|hello|yo|sup)\b/)) return say('hi', 'Hi' + (m.you ? ' ' + m.you : '') + '.');
  if (has(/^ (why|how come) /)) return say(m.topic, m.topic === 'food' ? 'I grew up eating it.' : m.topic === 'hobby' ? 'It helps me relax.' : m.topic === 'work' ? 'It pays the bills, and I like the people.' : "I'm not sure. It's just how I feel.");
  if (has(/^ (yes|yeah|yep|no|nope|me too|ok|okay|sure) $/)) return say(m.topic, m.topic === 'feel' ? "I'm here if you want to talk." : 'I see. Tell me more.');
  if (m.topic === 'feel') return say('feel', "That sounds hard. I'm listening.");
  return say('unknown', has(/^ (what|who|where|when|how|do|does|can|is|are) /) ? "I don't know the answer to that one." : "I'm not sure I understand. Can you say it another way?");
}
// ---------- coming over: real travel by road, progress on request, and a night-time pick-up ----------
const brHome = () => myHomeB() || nearestBld(P.pos);
const brFar = p => Math.max(1, Math.round(Math.hypot(p.x - P.pos.x, p.z - P.pos.z)));
function brWhere(r) {
  const v = r.vis; if (!v) return null;
  if (v.st === 'go') return "I'm coming. About " + brFar(brPos(r)) + 'm from you, ' + (v.rt.mode === 'car' ? 'driving.' : 'walking.');
  if (v.st === 'wait') return "I'm here, about " + brFar(v.pos) + 'm from you.';
  if (v.st === 'pickup') return "I'm waiting outside my house, " + brFar(v.pos) + 'm from you. Follow the pink dot.';
  if (v.st === 'riding') return "I'm in the car with you!";
  return null;
}
function brComeOver(r, reply, home) {
  const v = r.vis;
  if (v && v.st === 'go') return reply("I'm already coming! " + brFar(brPos(r)) + 'm to go.');
  if (v && (v.st === 'wait' || v.st === 'pickup' || v.st === 'riding')) return reply(brWhere(r));
  if (dayLight < 0.25) {
    unmatRes(r); const d = doorPt(r.hb); r.vis = { st: 'pickup', pos: new V3(d.x, 0, d.z), h: 0 };
    return reply("It's dark and I'm scared to walk. Can you pick me up? Drive to my house, follow the pink dot.");
  }
  const from = v || r.c ? nearestBld(brPos(r)) : r.st === 'work' ? r.wb : r.hb, dst = home ? brHome() : nearestBld(P.pos, from);
  if (!from || !dst) return reply("Sorry, I can't find the way.");
  const rt = buildRoute(from, dst); if (rt.T > 240) return reply("That's too far for me. Can you pick me up later?");
  unmatRes(r); r.vis = { st: 'go', el: 0, rt, dst, retries: home ? 2 : 0, wait: 0 }; brMem(r).task = null; brMem(r).asked = 'come to your place';
  return reply("I'm coming now! About " + Math.max(10, Math.round(rt.T / 10) * 10) + ' seconds by ' + (rt.mode === 'car' ? 'car.' : 'foot.'));
}
function brPickup(r, dt, car = inCar) {
  const v = r.vis;
  if (v.st === 'pickup') {
    visPlace(r, { x: v.pos.x, z: v.pos.z, h: Math.atan2(P.pos.x - v.pos.x, P.pos.z - v.pos.z), m: 'walk' }, dt, true);
    if (car && Math.hypot(car.pos.x - v.pos.x, car.pos.z - v.pos.z) < 14 && Math.abs(car.speed) < 2) { unmatRes(r); v.st = 'riding'; v.car = car; if (car.body) { car.keepOcc = true; setOccupants(car, [{ seat: 1, name: r.name, seed: r.id + r.name }]); } phoneNotify(r, "Thanks for coming! I'm in. Let's go to your place."); }
    return;
  }
  const b = brHome(); v.pos.set(P.pos.x, 0, P.pos.z);
  if (b && Math.hypot(b.x - P.pos.x, b.z - P.pos.z) < 30 && (!car || Math.abs(car.speed) < 1)) { if (v.car && v.car.body) setOccupants(v.car, []); v.st = 'wait'; v.wait = 100; v.pos.x += 3; v.h = 0; phoneNotify(r, "We're home. Thanks for the ride!"); }
}

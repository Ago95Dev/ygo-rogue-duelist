"""Run timelines from mods (timeline.json; user 2026-12-13: "allow players to edit the structure of runs with their mods,
essentially allow them to choose what happens in a run from screen to screen, how many duels it takes to finish, and
which decks and duelists can be encountered in each duel ... a way to edit each point in the timeline and create their
own timeline").

mod-merge.js writes mods/timeline.json: [{"mod": name, "id": mod id, "data": {...timeline.json...}, "lua": {path: text}}]
in load order ("lua" holds timeline/*.lua|py and rules/*.lua|py of trusted mods only). timeline.json:

  {"timelines": [{"id", "name", "description", "endless", "unlocks", "stops": [stop, ...]}], "default": "<id>"}

A stop is one point of the run, in order:
  {"type": "duel", "name", "boss", "tier", "curses", "shop", "heal",
   "opponents", "add", "remove", "count", "fill", "reveal", "rewards", "decks",   (run.json "duels" format)
   "start", "won", "lost"}                                                          (run.json "do" of duel_start,
                                                                                     duel_won and duel_lost)
  {"type": "event", "do": [event actions]}   between duels: a banner, a sound, a picture, rewards (events.json actions)
  {"type": "menu", "menu": "<menu id>"}      between duels: one of the mod's menus.json windows (choices, a trader...)

"default" is the timeline of every run (Normal and Easy, and modes without one); a mode picks its own with
modes.json "timeline": "<id>". The run keeps the shape of the timeline it plays as run['journey']:
  {"src": "<mod id>:<timeline id>", "name", "endless", "unlocks",
   "duels": [{"boss", "tier", "name", "shop", "stops": [indexes of the stops before this duel]}], "end": [indexes]}
so the game and its screens know the run's length, its bosses and each duel's tier without the mod (a run whose mod is
turned off keeps its shape). Stops between duels and the rewards they give are read from the mod itself.

The game's own run is 9 duels with a boss every third one: with no timeline every function here answers that. A duel
of a timeline plays the opponents and decks of its tier (0 the opening duel's tutorial opponents, 1-3 the game's tiers;
Endless loops play Tier 4 as usual): tier_round() is the game round with that tier, which picks the opponent pool, the
decks and the opponent's LP."""
import json, re
from pathlib import Path

ROOT = Path(__file__).parent
RUN_LENGTH = 9
BOSS_EVERY = 3
MAX_DUELS = 60
MAX_STOPS = 200
TIMELINE_ID = re.compile(r'^[a-z0-9][a-z0-9_-]{0,39}$')
STOP_TYPES = ('duel', 'event', 'menu')
DUEL_KEYS = ('type', 'name', 'boss', 'tier', 'curses', 'shop', 'heal', 'opponents', 'add', 'remove', 'count', 'fill',
             'reveal', 'rewards', 'decks', 'start', 'won', 'lost')
TIMELINE_KEYS = ('id', 'name', 'description', 'endless', 'unlocks', 'stops')
# The game round whose opponents, decks and LP a duel of each tier uses (ordinary duel, boss duel).
TIER_ROUNDS = {0: (0, 0), 1: (1, 2), 2: (3, 5), 3: (6, 8)}
_data = None


def _problem(text):
    import mod_hooks
    if text not in mod_hooks.problems:
        mod_hooks.problems.append(text)


def reset():
    """Forget the loaded timelines (tests and the Mod Maker's test runs load new mods)."""
    global _data
    _data = None


def default_tier(index):
    """The tier of the duel at this place when the timeline names none: the game's own (0, 1, 1, 2, 2, 2, 3...)."""
    return 0 if index == 0 else min(3, index // BOSS_EVERY + 1)


def _int(value, where, lo, hi):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or int(value) != value or not lo <= int(value) <= hi:
        raise ValueError(f'{where} must be a whole number from {lo} to {hi}')
    return int(value)


def _check_duel(raw, where, index):
    unknown = [k for k in raw if k not in DUEL_KEYS and not str(k).startswith('_')]
    if unknown:
        raise ValueError(f'{where} has unknown fields: {", ".join(map(str, unknown))}')
    out = {k: v for k, v in raw.items() if not str(k).startswith('_')}
    out['type'] = 'duel'
    out['boss'] = bool(raw.get('boss', False))
    out['tier'] = _int(raw['tier'], f'{where} "tier"', 0, 3) if raw.get('tier') is not None else default_tier(index)
    if raw.get('curses') is not None:
        out['curses'] = _int(raw['curses'], f'{where} "curses"', 0, 10)
    if raw.get('count') is not None:
        out['count'] = _int(raw['count'], f'{where} "count"', 1, 8)
    if raw.get('heal') is not None:
        out['heal'] = _int(raw['heal'], f'{where} "heal"', -100000, 100000)
    for key in ('shop', 'fill', 'reveal'):
        if key in raw and not isinstance(raw[key], bool):
            raise ValueError(f'{where} "{key}" is true or false')
    for key in ('opponents', 'add', 'remove'):
        if key in raw and not isinstance(raw[key], list):
            raise ValueError(f'{where} "{key}" is a list of opponents')
    for key in ('rewards', 'decks', 'start', 'won', 'lost'):
        if key in raw and not isinstance(raw[key], dict):
            raise ValueError(f'{where} "{key}" is an object')
    if 'name' in raw:
        out['name'] = str(raw['name'] or '').strip()[:40]
    return out


def _check_stop(raw, where, duels):
    if not isinstance(raw, dict):
        raise ValueError(f'{where} is not an object')
    kind = raw.get('type', 'duel')
    if kind not in STOP_TYPES:
        raise ValueError(f'{where} has the unknown "type" "{kind}" (duel, event or menu)')
    if kind == 'duel':
        return _check_duel(raw, where, duels)
    if kind == 'event':
        actions = raw.get('do')
        actions = actions if isinstance(actions, list) else [actions] if isinstance(actions, dict) else None
        if not actions or not all(isinstance(a, dict) for a in actions):
            raise ValueError(f'{where} (an event) needs "do": a list of actions')
        return dict(type='event', do=actions, **({'name': str(raw['name'])[:40]} if raw.get('name') else {}))
    if not isinstance(raw.get('menu'), str) or not raw['menu'].strip():
        raise ValueError(f'{where} (a menu) needs "menu": the id of one of the mod\'s menus')
    return dict(type='menu', menu=raw['menu'].strip(), **({'name': str(raw['name'])[:40]} if raw.get('name') else {}))


def check(raw, mod='a mod'):
    """A timeline of timeline.json, checked and filled in. Raises ValueError with what is wrong."""
    if not isinstance(raw, dict):
        raise ValueError('a timeline is an object')
    tid = str(raw.get('id', ''))
    if not TIMELINE_ID.match(tid):
        raise ValueError(f'a timeline needs an "id" of 1-40 lowercase letters, digits, "-" or "_" (got "{tid}")')
    where = f'the timeline "{tid}"'
    unknown = [k for k in raw if k not in TIMELINE_KEYS and not str(k).startswith('_')]
    if unknown:
        raise ValueError(f'{where} has unknown fields: {", ".join(map(str, unknown))}')
    stops = raw.get('stops')
    if not isinstance(stops, list) or not stops:
        raise ValueError(f'{where} needs "stops": a list of duels, events and menus')
    if len(stops) > MAX_STOPS:
        raise ValueError(f'{where} has more than {MAX_STOPS} stops')
    out, duels = [], 0
    for n, stop in enumerate(stops):
        stop = _check_stop(stop, f'{where} stop {n + 1}', duels)
        duels += stop['type'] == 'duel'
        out.append(stop)
    if not duels:
        raise ValueError(f'{where} needs at least one duel')
    if duels > MAX_DUELS:
        raise ValueError(f'{where} has more than {MAX_DUELS} duels')
    for key in ('endless', 'unlocks'):
        if key in raw and not isinstance(raw[key], bool):
            raise ValueError(f'{where} "{key}" is true or false')
    return dict(id=tid, mod=mod, name=str(raw.get('name') or tid).strip()[:60], description=str(raw.get('description') or '')[:600],
                endless=raw.get('endless', True), unlocks=raw.get('unlocks', True), stops=out)


def data():
    """{"timelines": {src: timeline}, "default": src or None, "lua": {src: {path: text}}}, read once."""
    global _data
    if _data is not None:
        return _data
    _data = dict(timelines={}, default=None, lua={})
    import mod_hooks
    path = ROOT / 'mods/timeline.json'
    try:
        entries = json.loads(path.read_text(encoding='utf8')) if path.exists() and mod_hooks.enabled() else []
    except (OSError, ValueError):
        entries = []
        _problem('mods/timeline.json could not be read.')
    for entry in entries:
        mod, mid, raw = entry.get('mod') or '', entry.get('id') or entry.get('mod') or '', entry.get('data') or {}
        for timeline in raw.get('timelines') or []:
            try:
                t = check(timeline, mod)
            except ValueError as error:
                _problem(f'{mod}: {error}. This timeline is left out (runs that would play it play the game\'s own run).')
                continue
            src = f'{mid}:{t["id"]}'
            t.update(src=src, mod_id=mid)
            _data['timelines'][src] = t
            _data['lua'][src] = entry.get('lua') or {}
        if raw.get('default'):
            src = f'{mid}:{raw["default"]}'
            if src in _data['timelines']:
                _data['default'] = src  # the last mod in load order wins
            else:
                _problem(f'{mod}: timeline.json "default" names "{raw["default"]}", which is not one of its timelines')
    return _data


def find(ref, mod_name=None):
    """A timeline's src from a reference: "<mod id>:<id>", or an id (the mod named first, then any mod)."""
    timelines = data()['timelines']
    ref = str(ref or '')
    if ref in timelines:
        return ref
    matches = [src for src, t in timelines.items() if t['id'] == ref]
    own = [src for src in matches if timelines[src]['mod'] == mod_name]
    return (own or matches or [None])[0]


def shape(t):
    """run['journey'] for a timeline: its duels' shape and which stops come before each one."""
    duels, waiting = [], []
    for n, stop in enumerate(t['stops']):
        if stop['type'] != 'duel':
            waiting.append(n)
            continue
        duels.append(dict(boss=stop['boss'], tier=stop['tier'], name=stop.get('name', ''), shop=stop.get('shop', True),
                          stops=waiting, index=n))
        waiting = []
    return dict(src=t['src'], name=t['name'], endless=bool(t['endless']), unlocks=bool(t['unlocks']), duels=duels, end=waiting)


def start(run):
    """new_run: the run plays its mode's timeline, or the mods' default one. Tag and Draft keep the game's run."""
    run.pop('journey', None)
    if run.get('history_mode') == 'tag' or run.get('secret_challenge'):
        return run
    import mod_modes
    mode = mod_modes.spec(run)
    src = None
    if mode and mode.get('timeline'):
        src = find(mode['timeline'], mode.get('mod'))
        if not src:
            _problem(f'{mode.get("mod")}: the mode "{mode["id"]}" names the timeline "{mode["timeline"]}", which no mod has')
    src = src or data()['default']
    if src:
        run['journey'] = shape(data()['timelines'][src])
    return run


def journey(run):
    j = (run or {}).get('journey')
    return j if isinstance(j, dict) and isinstance(j.get('duels'), list) and j['duels'] else None


def length(run):
    """How many duels the run has (the game's 9)."""
    j = journey(run)
    return len(j['duels']) if j else RUN_LENGTH


def _rd(run, rd):
    return int((run or {}).get('round', 0) if rd is None else rd)


def duel(run, rd=None):
    """The shape of the duel at round rd (0-based), or None past the end or without a timeline."""
    j, rd = journey(run), _rd(run, rd)
    return j['duels'][rd] if j and 0 <= rd < len(j['duels']) else None


def is_boss(run, rd=None):
    rd = _rd(run, rd)
    j = journey(run)
    if not j:
        return (rd + 1) % BOSS_EVERY == 0
    d = duel(run, rd)
    return bool(d and d['boss'])


def tier(run, rd=None):
    rd = _rd(run, rd)
    d = duel(run, rd)
    if d:
        return d['tier']
    return default_tier(rd) if journey(run) else (0 if rd == 0 else min(3, rd // BOSS_EVERY + 1))


def tier_round(run, rd=None):
    """The game round whose opponents, decks and LP this duel uses (the round itself without a timeline)."""
    rd = _rd(run, rd)
    if not journey(run):
        return rd
    d = duel(run, rd)
    if not d:
        return min(rd, RUN_LENGTH - 1)
    return TIER_ROUNDS[d['tier']][1 if d['boss'] else 0]


def boss_number(run, rd=None):
    """How many boss duels the run has up to and including round rd (the game's: (rd+1)//3)."""
    rd = _rd(run, rd)
    j = journey(run)
    if not j:
        return (rd + 1) // BOSS_EVERY
    return sum(1 for d in j['duels'][:rd + 1] if d['boss'])


def next_boss_round(run, rd=None):
    """The round of the next boss duel from round rd on (rd itself when it is one), or None when no boss is left."""
    rd = _rd(run, rd)
    j = journey(run)
    if not j:
        return rd - rd % BOSS_EVERY + BOSS_EVERY - 1
    return next((i for i in range(rd, len(j['duels'])) if j['duels'][i]['boss']), None)


def timeline(run):
    """The full timeline the run plays, from its mod (None without one, or when the mod is off)."""
    j = journey(run)
    return data()['timelines'].get(j['src']) if j else None


def stop(run, rd=None):
    """The full duel stop of round rd (its opponents, decks, rewards, start / won / lost), or {}."""
    t, d = timeline(run), duel(run, rd)
    if not t or not d or d.get('index', -1) >= len(t['stops']) or t['stops'][d['index']]['type'] != 'duel':
        return {}
    return t['stops'][d['index']]


def shop_open(run):
    """False when the duel ahead has no shop before it ("shop": false): only the deck and the opponent choice."""
    d = duel(run)
    return not d or d.get('shop', True) is not False


def curses(run, rd=None):
    """The curse count a boss stop sets ("curses"), or None for the game's count."""
    value = stop(run, rd).get('curses')
    return None if value is None else int(value)


def endless_allowed(run):
    j = journey(run)
    return not j or j.get('endless', True) is not False


def no_progress(run):
    j = journey(run)
    return bool(j and j.get('unlocks', True) is False)


def matches(cond, run):
    """The rule condition {"timeline": "<id>" | "<mod id>:<id>" | [...]}: the run plays that timeline."""
    j = journey(run)
    if not j:
        return False
    wanted = cond if isinstance(cond, list) else [cond]
    return any(j['src'] == str(w) or j['src'].endswith(':' + str(w)) for w in wanted)


# ---- What a duel stop changes ----------------------------------------------------------------------------------------
def route_override(run, choices):
    """mod_hooks.route_override: the stop's own opponents / add / remove, after run.json's."""
    spec = stop(run)
    if not spec:
        return choices
    import mod_hooks
    return mod_hooks._route_spec(spec, choices) if spec.keys() & {'opponents', 'add', 'remove'} else choices


def route_screen(run, out):
    """mod_hooks.route_screen: the stop's count, reveal, fill and fixed rewards go over run.json's."""
    spec = stop(run)
    if not spec:
        return out
    import mod_hooks
    if 'count' in spec:
        out['count'] = spec['count']
    for flag in ('reveal', 'fill'):
        if flag in spec:
            out[flag] = bool(spec[flag])
    for ref, reward in (spec.get('rewards') or {}).items():
        i = mod_hooks._ref_id(ref)
        if isinstance(reward, dict) and i is not None:
            out.setdefault('rewards', {})[i] = dict(out.get('rewards', {}).get(i, {}), **reward, mod=timeline(run)['mod'])
    return out


_deck_run = None


def note(run):
    """content.deck_round: remembers the run whose duel's decks are being read (opponent_record has no run)."""
    global _deck_run
    _deck_run = run if journey(run) else None


def duel_round(round_index):
    """content.opponent_record: the noted run's own duel (0-based) for run.json \"duels\" decks, which name duels by number."""
    run = _deck_run
    return int(run.get('round', 0)) if run and tier_round(run) == round_index else round_index


def deck_for(round_index, opponent):
    """content.opponent_record: the deck the noted run's duel stop gives this opponent ("decks": {"<opponent>": deck})."""
    run = _deck_run
    if not run or tier_round(run) != round_index or run.get('loop'):
        return None
    decks = stop(run).get('decks') or {}
    import mod_hooks
    for ref, deck in decks.items():
        if mod_hooks._ref_id(ref) == opponent or ref == 'all':
            return deck
    return None


def rules():
    """Run rules for the duel stops' "start", "won" and "lost" (mod_hooks._rule_files adds them): each holds only in
    its own timeline and duel."""
    out = []
    for src, t in data()['timelines'].items():
        lua = data()['lua'].get(src) or {}
        duel_number = 0
        for spec in t['stops']:
            if spec['type'] != 'duel':
                continue
            duel_number += 1
            for key, when in (('start', 'duel_start'), ('won', 'duel_won'), ('lost', 'duel_lost')):
                do = spec.get(key)
                if not isinstance(do, dict) or not do:
                    continue
                rule = dict(when=when, do=do, mod=t['mod'], lua_text=lua.get(do.get('lua')), py_text=lua.get(do.get('python')),
                            **{'if': {'timeline': src, 'duel': duel_number}})
                for k, text, name in (('lua', 'lua_text', 'Lua'), ('python', 'py_text', 'Python')):
                    if do.get(k) and rule[text] is None:
                        _problem(f'{t["mod"]}: the {name} {do[k]} of the timeline "{t["id"]}" is missing, or the mod is not trusted')
                out.append(rule)
    return out


def stop_heal(run):
    """finish_duel, after a won duel: the next duel stop's "heal" (LP before it; below 0 takes LP, never below 1)."""
    value = stop(run).get('heal')
    if not value or run.get('stage') == 'complete':
        return 0
    before = int(run['lp'])
    run['lp'] = max(1, before + int(value))
    return run['lp'] - before


# ---- Stops between duels ---------------------------------------------------------------------------------------------
def between(run, ref):
    """The event stop a 'mod-event' reward names ("stop:<n>", n its place in the timeline), for mod_events.reward."""
    t = timeline(run)
    parts = str(ref).split(':')
    if not t or len(parts) != 2 or parts[0] != 'stop' or not parts[1].isdigit():
        return None
    n = int(parts[1])
    j = journey(run)
    # Only a stop the run has reached: one before the duel ahead, or the end of a finished run.
    rd = int(run.get('round', 0))
    reached = set(j['end']) if run.get('stage') == 'complete' else set()
    for d in j['duels'][:rd + 1]:
        reached.update(d['stops'])
    if n not in reached or n >= len(t['stops']) or t['stops'][n]['type'] != 'event':
        return None
    return t['stops'][n]


def ui_data():
    """The run timelines for the New run window and the run strip: [{src, name, description, duels, bosses}]."""
    return [dict(src=src, name=t['name'], description=t['description'], duels=sum(s['type'] == 'duel' for s in t['stops']),
                 bosses=sum(1 for s in t['stops'] if s['type'] == 'duel' and s['boss']), default=src == data()['default'])
            for src, t in data()['timelines'].items()]

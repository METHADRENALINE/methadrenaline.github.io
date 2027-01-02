import { roleColor } from '../lib/model';

const svg = <K extends keyof SVGElementTagNameMap>(tag: K) =>
  document.createElementNS('http://www.w3.org/2000/svg', tag);
const layer = document.getElementById('chase')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];

function lane(d: string) {
  const path = svg('path');
  path.setAttribute('d', d);
  return { path, length: path.getTotalLength() };
}

const four = [
  lane('M116 116H36Q26 116 26 106V24'),
  lane('M116 116V24'),
  lane('M116 116V184'),
  lane('M116 116H146'),
];
const zero = [lane('M328 132V49L305 26H235L212 49V159L235 182H305L328 159Z')];

type Role = 'Scp939' | 'ClassD' | 'Scientist' | 'NtfPrivate' | 'ChaosRifleman';
type Start = [role: Role, branch: number, position: number, direction: number];

function encounter(offset: number, lanes: typeof four, starts: Start[]) {
  const loop = lanes === zero;
  const group = svg('g');
  group.setAttribute('transform', `translate(${offset} 0)`);
  layer.append(group);
  function door(branch: number, position: number, d: string) {
    const panel = svg('path');
    panel.setAttribute('d', d);
    panel.setAttribute('stroke', '#fff');
    panel.setAttribute('stroke-width', '3');
    panel.style.visibility = 'hidden';
    group.append(panel);
    return { branch, position, panel, closed: 0 };
  }
  const doors = loop
    ? [
        door(0, 56, 'M320 76h16'),
        door(0, 56 + lanes[0].length / 2, 'M204 132h16'),
      ]
    : [
        door(0, 52, 'M64 108v16'),
        door(1, 58, 'M108 58h16'),
        door(2, 44, 'M108 160h16'),
      ];
  const actors = starts.map(([role, branch, position, direction]) => {
    const marker = svg('use');
    marker.setAttribute('href', '#' + role);
    marker.style.color = roleColor(role);
    marker.setAttribute('fill', 'currentColor');
    const shot = svg('path');
    shot.setAttribute('stroke', '#fff4bd');
    shot.setAttribute('stroke-width', '1.4');
    group.prepend(shot);
    group.append(marker);
    return {
      role,
      branch,
      position,
      direction,
      marker,
      shot,
      scp: role === 'Scp939',
      armed: role === 'NtfPrivate' || role === 'ChaosRifleman',
      speed: 0,
      pace: 0.9 + Math.random() * 0.2,
      cooldown: 0,
      flash: 0,
      rest: 0,
      dead: 0,
      damage: 0,
    };
  });
  type Actor = (typeof actors)[number];
  type Position = Pick<Actor, 'branch' | 'position'>;
  const point = (a: Actor) => lanes[a.branch].path.getPointAtLength(a.position);
  function gap(a: Position, b: Position) {
    if (a.branch !== b.branch) return -a.position - b.position;
    const delta = b.position - a.position;
    const length = lanes[0].length;
    return loop && Math.abs(delta) > length / 2
      ? delta - Math.sign(delta) * length
      : delta;
  }
  function draw(a: Actor) {
    const p = point(a);
    a.marker.setAttribute('transform', `translate(${p.x} ${p.y})`);
  }
  function down(a: Actor) {
    a.dead = 2.5 + Math.random() * 2;
    a.marker.setAttribute('href', '#fallen');
  }
  function respawn(a: Actor) {
    const others = actors.filter((b) => a !== b && !b.dead);
    const enemy = others.find((b) => b.scp !== a.scp);
    a.branch = loop
      ? 0
      : pick([0, 1, 2].filter((i) => others.every((b) => b.branch !== i)));
    const length = lanes[a.branch].length;
    a.position = loop
      ? ((enemy?.position ?? 0) + length * (0.35 + Math.random() * 0.3)) %
        length
      : length;
    if (loop && others.some((b) => Math.abs(gap(a, b)) < 36))
      a.position = (a.position + 78) % length;
    a.direction = -1;
    a.dead = a.speed = a.damage = a.rest = 0;
    a.marker.setAttribute('href', '#' + a.role);
  }
  function advance(a: Actor, dt: number) {
    if (a.flash > 0 && (a.flash -= dt) <= 0) a.shot.removeAttribute('d');
    if (a.dead) {
      a.dead -= dt;
      if (a.dead <= 0) respawn(a);
      return;
    }
    a.cooldown -= dt;
    a.rest -= dt;
    let target: Actor | undefined;
    let delta = 115;
    let friend: Actor | undefined;
    for (const other of actors) {
      if (other === a || other.dead) continue;
      if (other.scp === a.scp) {
        friend = other;
        continue;
      }
      const d = gap(a, other);
      if (Math.abs(d) < Math.abs(delta)) {
        target = other;
        delta = d;
      }
    }
    const range = Math.abs(delta);
    if (target) {
      const blocked = doors.some(
        (door) =>
          door.closed &&
          Math.abs(gap(a, door)) + Math.abs(gap(door, target)) <= range + 0.001,
      );
      const toward = Math.sign(delta) || 1;
      a.direction = a.scp ? toward : -toward;
      if (!blocked && a.scp && range < 12 && a.cooldown <= 0) {
        down(target);
        a.rest = 0.55;
        a.cooldown = 1;
      } else if (!blocked && a.armed && range < 95 && a.cooldown <= 0) {
        const from = point(a),
          to = point(target);
        if (Math.hypot(from.x - to.x, from.y - to.y) > range - 1) {
          a.shot.setAttribute('d', `M${from.x} ${from.y}L${to.x} ${to.y}`);
          a.flash = 0.075;
          a.cooldown = 0.32 + Math.random() * 0.55;
          if (++target.damage >= 6) down(target);
        }
      }
    }
    const pace = target ? (a.scp ? 52 : 42) : 20;
    const speed = a.rest > 0 ? 0 : pace * a.pace;
    a.speed += (speed - a.speed) * Math.min(1, dt * 10);
    const previous = a.position;
    let step = a.speed * dt;
    if (
      friend &&
      friend.branch === a.branch &&
      friend.direction === a.direction
    ) {
      const ahead = gap(a, friend) * a.direction;
      if (ahead > 0) step = Math.min(step, Math.max(0, ahead - 17));
    }
    a.position += step * a.direction;
    for (const door of doors) {
      if (a.branch !== door.branch) continue;
      const before = (previous - door.position) * a.direction;
      const after = (a.position - door.position) * a.direction;
      if (door.closed && before < 0 && after > -8) {
        a.position = previous;
      } else if (
        !a.scp &&
        target &&
        range > 32 &&
        before < 10 &&
        after >= 10 &&
        (!friend ||
          friend.branch !== door.branch ||
          Math.abs(friend.position - door.position) > 10) &&
        Math.random() < 0.65
      ) {
        door.closed = 1.4;
        door.panel.style.visibility = 'visible';
      }
    }
    const length = lanes[a.branch].length;
    if (loop) {
      a.position = (a.position + length) % length;
    } else if (a.position < 0) {
      const options = [0, 1, 2, 3].filter(
        (i) => i !== a.branch && i !== target?.branch && i !== friend?.branch,
      );
      a.branch = a.scp && target ? target.branch : pick(options);
      a.position = -a.position;
      a.direction = 1;
    } else if (a.position > length) {
      a.position = length;
      a.direction = -1;
      if (!target) a.rest = Math.random() * 0.8;
    }
  }
  actors.forEach(draw);
  return (dt: number) => {
    for (const door of doors) {
      if (door.closed > 0 && (door.closed -= dt) <= 0) {
        door.closed = 0;
        door.panel.style.visibility = 'hidden';
      }
    }
    for (const a of actors) {
      advance(a, dt);
      draw(a);
    }
  };
}

const scenes = [
  encounter(0, four, [
    ['Scp939', 0, 146, -1],
    ['ClassD', 0, 76, -1],
    ['Scientist', 1, 66, -1],
  ]),
  encounter(0, zero, [
    ['Scp939', 0, 450, 1],
    ['ChaosRifleman', 0, 34, 1],
    ['ClassD', 0, 274, -1],
  ]),
  encounter(370, four, [
    ['Scp939', 1, 75, -1],
    ['NtfPrivate', 1, 12, -1],
    ['NtfPrivate', 0, 126, -1],
  ]),
];

let last = 0,
  frame = 0;
function tick(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const update of scenes) update(dt);
  frame = requestAnimationFrame(tick);
}
function play() {
  cancelAnimationFrame(frame);
  if (!document.hidden && !reduced.matches) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}
reduced.addEventListener('change', play);
document.addEventListener('visibilitychange', play);
play();

import {
  ArrowLeft,
  ChartNoAxesColumn,
  ChevronFirst,
  ChevronLast,
  Flame,
  Focus,
  Layers,
  Pause,
  Play,
  Route,
  Users,
  Radiation,
  Biohazard,
  RefreshCw,
} from 'lucide';
import { Cursor, before, type Manifest, type Segment } from '../lib/replay';
import { clock, localized, type Incident } from '../lib/model';
import { language } from '../lib/i18n';
import { ui } from '../lib/interface';
import { describe } from '../lib/journal';
import { get, svg, setText } from './icons';
import { escapeText, fetchHistory, names, stamp } from './history';
import { summary, closeSummary } from './analysis';
import { replayMap } from './map';

const bar = get('playback');
const tools = document.createElement('div');
tools.id = 'map-tools';
tools.hidden = true;
get('facility').querySelector('h1')!.after(tools);
const labels = localized({
  play: ['Play', 'Відтворити', 'Воспроизвести'],
  pause: ['Pause', 'Пауза', 'Пауза'],
  speed: ['Speed', 'Швидкість', 'Скорость'],
  back: ['Back 10 seconds', 'На 10 секунд назад', 'На 10 секунд назад'],
  forward: ['Forward 10 seconds', 'На 10 секунд уперед', 'На 10 секунд вперёд'],
  follow: ['Follow', 'Стежити', 'Следить'],
  heat: ['Activity', 'Активність', 'Активность'],
  trail: ['Path', 'Маршрут', 'Маршрут'],
  world: ['Systems', 'Системи', 'Системы'],
  disabled: [
    'Select a participant first',
    'Вибери учасника',
    'Выбери участника',
  ],
  unavailable: [
    'Replay unavailable',
    'Повтор недоступний',
    'Повтор недоступен',
  ],
  timeline: ['Round timeline', 'Часова шкала раунду', 'Шкала времени раунда'],
});
const button = (
  id: string,
  label: string,
  icon: Parameters<typeof svg>[0],
  caption = false,
) =>
  `<button id="${id}" class="tool" aria-label="${label}" title="${label}">${svg(icon, 17)}${caption ? `<span>${label}</span>` : ''}</button>`;
export type Sample = ReturnType<Cursor['sample']>;
export class Playback {
  private controller = new AbortController();
  private markers = new ResizeObserver(([entry]) => {
    const buttons = Array.from(entry.target.querySelectorAll('button'));
    const width = entry.contentRect.width;
    if (!buttons.length || !width) return;
    const space = Math.min(20, width / buttons.length);
    let right = width - space / 2;
    for (let i = buttons.length - 1; i >= 0; i--) {
      const t = Number(buttons[i].dataset.seek);
      const x = Math.max(
        (i + 0.5) * space,
        Math.min(right, (width * t) / this.data!.duration),
      );
      buttons[i].style.left = x + 'px';
      right = x - space;
    }
  });
  private data?: Manifest;
  private log: Incident[] = [];
  private cursor?: Cursor;
  private segment = -1;
  private cache = new Map<number, Promise<Segment>>();
  private token = 0;
  private speed = 1;
  private time = 0;
  private started = false;
  private frame = 0;
  private playing = false;
  private last = 0;
  private refreshed = 0;
  private overlay = { heat: false, world: false, follow: false, trail: false };
  private selected?: number;
  private path: [number, number, number, number][] = [];
  private sample?: Sample;
  private key: string;
  private notify: (
    data: Manifest,
    items: Incident[],
    state: Sample,
    at: number,
    first: boolean,
    full: boolean,
  ) => void;
  private focus: (id?: number, room?: number) => void;
  constructor(
    key: string,
    notify: Playback['notify'],
    focus: Playback['focus'],
  ) {
    this.key = key;
    this.notify = notify;
    this.focus = focus;
    window.addEventListener(
      'map:free',
      () => {
        this.overlay.follow = false;
        this.layers();
      },
      { signal: this.controller.signal },
    );
    document.addEventListener(
      'keydown',
      (e) => {
        if (
          !this.data ||
          !this.started ||
          get<HTMLDialogElement>('analysis').open ||
          e.ctrlKey ||
          e.altKey ||
          e.metaKey ||
          (e.target as HTMLElement)?.closest('button,a,input,select,#viewport')
        )
          return;
        if (e.key === ' ') {
          e.preventDefault();
          this.toggle();
        }
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          this.seek(this.time + (e.key === 'ArrowLeft' ? -10 : 10));
        }
      },
      { signal: this.controller.signal },
    );
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.pause();
      },
      { signal: this.controller.signal },
    );
  }
  async open() {
    bar.hidden = false;
    bar.innerHTML = `<span class="replay-notice">${names.loading}</span>`;
    try {
      const [data, items] = await Promise.all([
        this.load<Manifest>(''),
        this.load<Incident[]>('/events'),
      ]);
      if (this.controller.signal.aborted) return;
      this.data = data;
      this.log = items;
      this.log.push({
        time: data.duration,
        type: 'result',
        actor: 0,
        target: 0,
        role: '',
        victim: '',
        room: 0,
        data: { team: data.winner },
      });
      this.translate();
      await this.seek(Math.min(1.5, data.duration));
    } catch {
      this.failure();
    }
  }
  private load<T>(suffix: string) {
    return fetchHistory<T>('/' + this.key + suffix, this.controller.signal);
  }
  private failure() {
    if (this.controller.signal.aborted) return;
    this.markers.disconnect();
    this.pause();
    this.data = undefined;
    tools.hidden = true;
    bar.innerHTML = `<a href="#history">${svg(ArrowLeft)} ${ui('history')}</a><span>${labels.unavailable}</span>${button('reload', names.retry, RefreshCw, true)}`;
    get('reload').onclick = () => location.reload();
  }
  private fetch(i: number) {
    let p = this.cache.get(i);
    if (!p) {
      p = this.load<Segment>('/segment/' + i);
      this.cache.set(i, p);
      p.catch(() => this.cache.delete(i));
    }
    return p;
  }
  translate() {
    const data = this.data;
    if (!data) return;
    document.title =
      ui('replay') + ' · ' + stamp(data.started) + ' | NPC Logger';
    const bins = new Array<number>(180).fill(0);
    let marks = '';
    for (const e of this.log) {
      if (e.type === 'kill' || e.type === 'death')
        bins[Math.min(179, Math.floor((e.time / data.duration) * 180))]++;
      if (
        e.type !== 'wave' &&
        !(
          e.type === 'warhead' &&
          ['active', 'detonated'].includes(e.data?.state ?? '')
        ) &&
        !(e.type === 'decon' && e.data?.state === 'complete')
      )
        continue;
      const icon =
        e.type === 'wave'
          ? Users
          : e.type === 'warhead'
            ? Radiation
            : Biohazard;
      const title = escapeText(clock(e.time) + ' · ' + describe(e).action);
      marks += `<button data-seek="${e.time}" title="${title}" aria-label="${title}">${svg(icon, 13)}</button>`;
    }
    const max = Math.max(1, ...bins);
    const density = bins
      .map(
        (n) =>
          `<i style="height:${Math.max(1, Math.sqrt(n / max) * 14)}px"></i>`,
      )
      .join('');
    bar.innerHTML = `<div class="transport">
 <a href="#history" class="tool" title="${ui('history')}" aria-label="${ui('history')}">${svg(ArrowLeft, 18)}</a>
 ${button('back-ten', labels.back, ChevronFirst)}${button('run', labels.play, Play)}${button('next-ten', labels.forward, ChevronLast)}
 <time><b id="elapsed"></b> / ${clock(data.duration)}</time>
 <select id="speed" aria-label="${labels.speed}">${[0.25, 0.5, 1, 2, 4, 8].map((n) => `<option value="${n}" ${n === this.speed ? 'selected' : ''}>${n.toLocaleString(language)}×</option>`).join('')}</select>
 </div>
 <div id="timeline">
 <div class="milestones">${marks}</div>
 <div class="density" aria-hidden="true">${density}</div>
 <input id="seek" type="range" min="0" max="${data.duration}" step="0.001" value="${this.time}" aria-label="${labels.timeline}">
 <output id="peek" hidden></output>
 </div>${button('recap', ui('recap'), ChartNoAxesColumn, true)}`;
    this.markers.disconnect();
    this.markers.observe(bar.querySelector('.milestones')!);
    tools.innerHTML =
      button('follow', labels.follow, Focus, true) +
      button('trail', labels.trail, Route, true) +
      button('heat', labels.heat, Flame, true) +
      button('world', labels.world, Layers, true);
    tools.hidden = false;
    tools.onclick = (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      const key = b.id as keyof typeof this.overlay;
      this.overlay[key] = !this.overlay[key];
      if (key === 'trail' && this.overlay.trail) this.trail();
      this.layers();
    };
    const seek = get<HTMLInputElement>('seek');
    let queued = 0,
      sampled = 0;
    const scrub = () => {
      clearTimeout(queued);
      queued = 0;
      if (!seek.isConnected) return;
      sampled = performance.now();
      void this.seek(seek.valueAsNumber);
    };
    seek.oninput = () => {
      this.pause();
      this.token++;
      const position = seek.valueAsNumber;
      const wait = sampled + 90 - performance.now();
      if (wait <= 0 || Math.floor(position / data.interval) === this.segment) {
        scrub();
        return;
      }
      this.clock(position);
      if (!queued) queued = window.setTimeout(scrub, wait);
    };
    seek.onchange = () => {
      if (queued) scrub();
    };
    seek.onpointermove = (e) => {
      const r = seek.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      const hint = get('peek');
      hint.hidden = false;
      hint.style.left = Math.max(6, Math.min(94, p * 100)) + '%';
      hint.textContent = clock(p * data.duration);
    };
    seek.onpointerleave = () => (get('peek').hidden = true);
    get<HTMLSelectElement>('speed').onchange = (e) => {
      this.speed = Number((e.target as HTMLSelectElement).value);
    };
    bar.onclick = (e) => {
      const button = (e.target as HTMLElement).closest('button');
      if (!button) return;
      if (button.dataset.seek) this.jump(Number(button.dataset.seek));
      if (button.id === 'run') this.toggle();
      if (button.id === 'back-ten') this.seek(this.time - 10);
      if (button.id === 'next-ten') this.seek(this.time + 10);
      if (button.id === 'recap') {
        this.pause();
        summary(data, this.log, async (t, id, room) => {
          if (await this.seek(t)) {
            this.focus(id, room);
            if (id) {
              this.overlay.follow = true;
              this.layers();
            }
          }
        });
      }
    };
    this.setPlay();
    this.clock();
    this.layers();
  }
  private clock(time = this.time) {
    setText(get('elapsed'), clock(time));
    const seek = get<HTMLInputElement>('seek');
    seek.value = String(time);
    seek.style.setProperty('--pos', (time / this.data!.duration) * 100 + '%');
    seek.setAttribute('aria-valuetext', clock(time));
  }
  private setPlay() {
    const b = get('run');
    if (!b) return;
    b.innerHTML = svg(this.playing ? Pause : Play, 17);
    b.title = b.ariaLabel = this.playing ? labels.pause : labels.play;
  }
  private pause() {
    const wasPlaying = this.playing;
    this.playing = false;
    cancelAnimationFrame(this.frame);
    if (wasPlaying) this.setPlay();
  }
  private async toggle() {
    if (this.playing) {
      this.pause();
      return;
    }
    if (this.time >= this.data!.duration && !(await this.seek(0))) return;
    this.playing = true;
    this.setPlay();
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }
  private tick = (stamp: number) => {
    if (!this.playing) return;
    if (stamp - this.last < 30) {
      this.frame = requestAnimationFrame(this.tick);
      return;
    }
    const next =
      this.time + Math.min(0.25, (stamp - this.last) / 1000) * this.speed;
    this.last = stamp;
    void this.seek(next, false).then((ok) => {
      if (!ok || !this.playing) return;
      if (this.time >= this.data!.duration) this.pause();
      else this.frame = requestAnimationFrame(this.tick);
    });
  };
  jump(t: number) {
    void this.seek(t);
    if (matchMedia('(max-width:860px)').matches)
      document.querySelector('.page')!.scrollTop = 0;
  }
  private async seek(time: number, manual = true) {
    if (!this.data || this.controller.signal.aborted) return false;
    if (manual) this.pause();
    const data = this.data;
    const t = Math.max(0, Math.min(time, data.duration));
    const i = Math.min(data.count - 1, Math.floor(t / data.interval));
    const token = ++this.token;
    try {
      if (i !== this.segment) {
        const segment = await this.fetch(i);
        if (token !== this.token || this.controller.signal.aborted)
          return false;
        this.cursor = new Cursor(segment, i * data.interval);
        this.segment = i;
        for (const n of this.cache.keys())
          if (Math.abs(n - i) > 1) this.cache.delete(n);
        this.last = performance.now();
      }
      if (
        i + 1 < data.count &&
        !this.cache.has(i + 1) &&
        (!manual || !this.started)
      )
        void this.fetch(i + 1);
      this.time = t;
      this.clock();
      const sample = this.cursor!.sample(t, data.actors);
      const full =
        manual ||
        !this.started ||
        performance.now() - this.refreshed > 160 ||
        t >= data.duration;
      this.sample = sample;
      this.notify(data, this.log, sample, t, !this.started, full);
      this.started = true;
      if (full) {
        this.refreshed = performance.now();
        this.layers();
      }
      return true;
    } catch (error) {
      if (token === this.token) {
        this.failure();
        console.error(error);
      }
      return false;
    }
  }
  get following() {
    return this.overlay.follow;
  }
  select(id?: number) {
    if (id === this.selected) return;
    this.selected = id;
    this.path = [];
    if (!id) {
      this.overlay.follow = this.overlay.trail = false;
    } else if (this.overlay.trail) this.trail();
    this.layers();
  }
  private async trail() {
    const id = this.selected;
    if (!id) return;
    try {
      const path = await this.load<typeof this.path>('/trail/' + id);
      if (this.controller.signal.aborted || id !== this.selected) return;
      this.path = path;
      this.layers();
    } catch {
      if (!this.controller.signal.aborted && this.selected === id) {
        this.overlay.trail = false;
        this.layers();
      }
    }
  }
  private layers() {
    if (!this.data || this.controller.signal.aborted) return;
    for (const b of tools.querySelectorAll('button')) {
      const name = b.id as keyof typeof this.overlay;
      b.disabled = (name === 'follow' || name === 'trail') && !this.selected;
      b.title = b.disabled ? labels.disabled : labels[name];
      b.ariaPressed = String(this.overlay[name]);
    }
    const end = before(this.path, this.time, (p) => p[0]);
    replayMap({
      follow: this.overlay.follow,
      world: this.overlay.world ? this.sample?.world : undefined,
      heat: this.overlay.heat ? this.data.heat : undefined,
      trail: this.overlay.trail
        ? this.path.slice(0, end).map(([, x, z, room]) => ({ x, z, room }))
        : undefined,
    });
  }
  destroy() {
    this.controller.abort();
    this.markers.disconnect();
    this.pause();
    this.cache.clear();
    this.token++;
    closeSummary();
    bar.hidden = tools.hidden = true;
    bar.onclick = tools.onclick = null;
    bar.replaceChildren();
    tools.replaceChildren();
    replayMap();
  }
}

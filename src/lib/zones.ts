import { tr } from './i18n.ts';
import { clock, zones, type Frame, type Zone } from './model.ts';
import type { Area } from './plan.ts';

export const zoneList = Object.keys(zones) as Zone[];
export type Access = 'open' | 'closed';

export function zoneAccess(
  frame: Partial<Frame>,
  previous?: Record<Zone, Access>,
): Record<Zone, Access> {
  const blast = frame.detonatedAt != null || frame.warhead === 'detonated';
  const decon =
    frame.decontaminatedAt != null || frame.decontamination === 'complete';
  const underground = blast ? 'closed' : (previous?.HeavyContainment ?? 'open');
  return {
    LightContainment:
      decon || blast ? 'closed' : (previous?.LightContainment ?? 'open'),
    HeavyContainment: underground,
    Entrance: underground,
    Surface: 'open',
  };
}

export function toggleZone(visible: Zone[], zone: Area) {
  if (zone === 'all') return zoneList;
  if (visible.length === zoneList.length) return [zone];
  const next = zoneList.filter((z) => visible.includes(z) !== (z === zone));
  return next.length ? next : zoneList;
}

export function deconStatus({
  decontamination,
  decontaminationRemaining,
}: Partial<Frame>) {
  switch (decontamination) {
    case 'active':
      return decontaminationRemaining == null
        ? tr('In progress', 'Триває', 'В процессе')
        : clock(Math.max(0, Math.ceil(decontaminationRemaining)));
    case 'idle':
      return tr('Standby', 'Очікування', 'Ожидание');
    case 'disabled':
      return tr('Disabled', 'Вимкнено', 'Отключено');
    case 'complete':
      return tr('Complete', 'Завершено', 'Завершено');
    default:
      return tr('Unknown', 'Невідомо', 'Неизвестно');
  }
}

export function deadmanStatus({ deadman, deadmanRemaining }: Partial<Frame>) {
  switch (deadman) {
    case 'paused':
    case 'countdown':
      if (deadmanRemaining != null && Number.isFinite(deadmanRemaining))
        return clock(Math.ceil(deadmanRemaining));
      break;
    case 'triggered':
      return tr('Triggered', 'Спрацювала', 'Сработала');
    case 'complete':
      return tr('Complete', 'Завершено', 'Завершено');
    case 'disabled':
      return tr('Disabled', 'Вимкнено', 'Отключено');
  }
  return tr('Unknown', 'Невідомо', 'Неизвестно');
}

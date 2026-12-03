import type { PlaylistItem } from '../types';

const RE_BR = /^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?$/;

/** 'DD/MM/AAAA HH:MM:SS' -> Date */
export function parseBR(str?: string): Date | null {
  if (!str) return null;
  const m = RE_BR.exec(String(str).trim());
  if (!m) {
    console.warn('Data inválida (use DD/MM/AAAA HH:MM:SS):', str);
    return null;
  }
  const [, d, mo, y, h = '0', mi = '0', s = '0'] = m;
  return new Date(+y, +mo - 1, +d, +h, +mi, +s);
}

export function isInPeriod(item: PlaylistItem, now: Date): boolean {
  const inicio = parseBR(item.dataInicio);
  const fim = parseBR(item.dataFim);
  if (inicio && inicio > now) return false;
  if (fim && fim < now) return false;
  return true;
}

export type PeriodStatus = 'sempre' | 'no-ar' | 'agendado' | 'expirado';
export function periodStatus(item: PlaylistItem, now = new Date()): PeriodStatus {
  const inicio = parseBR(item.dataInicio);
  const fim = parseBR(item.dataFim);
  if (!inicio && !fim) return 'sempre';
  if (inicio && inicio > now) return 'agendado';
  if (fim && fim < now) return 'expirado';
  return 'no-ar';
}

/** 'DD/MM/AAAA HH:MM:SS' <-> 'AAAA-MM-DDTHH:mm' (input datetime-local) */
export function brToLocal(s?: string): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?/.exec(s || '');
  return m ? `${m[3]}-${m[2]}-${m[1]}T${m[4] || '00'}:${m[5] || '00'}` : '';
}
export function localToBr(v?: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v || '');
  return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}:00` : '';
}

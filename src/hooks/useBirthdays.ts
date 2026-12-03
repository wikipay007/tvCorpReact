import { useMemo } from 'react';
import { CONFIG } from '../config';
import { decodeBuffer, parseBirthdays } from '../lib/csv';
import { MESES, mesExibido, ordenar } from '../lib/birthdays';
import { mutatePolled, usePolled } from '../lib/resource';
import type { Birthday } from '../types';
import { useNow } from './useNow';

const CHAVE = 'tv-aniversariantes';
const KEY = 'aniversariantes';
const VAZIO: Birthday[] = [];

function lerArmazenado(): string {
  try { return localStorage.getItem(CHAVE) || ''; } catch { return ''; }
}

async function carregar(): Promise<Birthday[]> {
  let lista: Birthday[] = [];
  for (const url of CONFIG.aniversariantesUrls) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      lista = lista.concat(parseBirthdays(decodeBuffer(await r.arrayBuffer())));
    } catch (err) {
      console.warn('CSV remoto indisponível:', url, err);
    }
  }
  return lista.length ? lista : parseBirthdays(lerArmazenado());
}

export function useBirthdays(): Birthday[] {
  return usePolled(KEY, carregar, CONFIG.atualizarAnivMin * 60000) ?? VAZIO;
}

/** Envio manual de CSV (botão ⬆ ou tecla U): fica salvo no navegador como reserva. */
export function enviarCsvManual(buf: ArrayBuffer) {
  const texto = decodeBuffer(buf);
  try { localStorage.setItem(CHAVE, texto); } catch (e) { console.warn('Não foi possível salvar o CSV:', e); }
  mutatePolled(KEY, parseBirthdays(texto));
}

export interface BirthdayRow extends Birthday { hoje: boolean; passou: boolean }

export function useBirthdayView(escopo: 'mes' | 'hoje' = 'mes') {
  const lista = useBirthdays();
  const agora = useNow(60000);
  const dia = agora.getDate();
  const mesAtual = agora.getMonth() + 1;

  return useMemo(() => {
    const mes = mesExibido(lista, mesAtual);
    const base = escopo === 'hoje'
      ? lista.filter((a) => a.mes === mesAtual && a.dia === dia)
      : lista.filter((a) => a.mes === mes);
    const itens: BirthdayRow[] = [...base].sort(ordenar).map((a) => ({
      ...a,
      hoje: a.mes === mesAtual && a.dia === dia,
      passou: a.mes === mesAtual && a.dia < dia,
    }));
    const titulo = escopo === 'hoje' ? 'Aniversariantes de hoje' : 'Aniversariantes de ' + MESES[mes - 1];
    return { titulo, itens };
  }, [lista, dia, mesAtual, escopo]);
}

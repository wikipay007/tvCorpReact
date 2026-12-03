import Papa from 'papaparse';
import type { Birthday } from '../types';

function lerData(c: string): { dia: number; mes: number } | null {
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(c);
  if (m) return { dia: +m[3], mes: +m[2] };
  m = /^(\d{1,2})[/-](\d{1,2})(?:[/-]\d{2,4})?$/.exec(c);
  if (m) return { dia: +m[1], mes: +m[2] };
  return null;
}

/** Formato: nome;data;setor — aceita ; ou , e datas DD/MM, DD/MM/AAAA ou AAAA-MM-DD */
export function parseBirthdays(texto: string): Birthday[] {
  const limpo = texto.replace(/^\uFEFF/, '');
  const primeira = limpo.split(/\r?\n/).find((l) => l.trim()) ?? '';
  const sep = (primeira.match(/;/g) || []).length >= (primeira.match(/,/g) || []).length ? ';' : ',';
  const { data } = Papa.parse<string[]>(limpo, { delimiter: sep, skipEmptyLines: true });

  const lista: Birthday[] = [];
  for (const linha of data) {
    const cels = linha.map((c) => String(c ?? '').trim());
    const iData = cels.findIndex((c) => lerData(c));
    if (iData === -1) continue; // cabeçalho ou linha inválida
    const d = lerData(cels[iData])!;
    if (d.dia < 1 || d.dia > 31 || d.mes < 1 || d.mes > 12) continue;
    const outros = cels.filter((c, i) => i !== iData && c);
    if (!outros.length) continue;
    lista.push({ nome: outros[0], setor: outros[1] || '', dia: d.dia, mes: d.mes });
  }
  return lista;
}

/** UTF-8 com fallback para Windows-1252 (CSVs exportados do Excel/ADP) */
export function decodeBuffer(buf: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder('windows-1252').decode(buf);
  }
}

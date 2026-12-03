import type { Birthday } from '../types';

export const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** Mês exibido: o atual, ou o mais próximo que tenha dados. */
export function mesExibido(lista: Birthday[], mesAtual: number): number {
  const meses = [...new Set(lista.map((a) => a.mes))];
  if (meses.includes(mesAtual)) return mesAtual;
  return (
    meses.sort((a, b) => ((a - mesAtual + 12) % 12) - ((b - mesAtual + 12) % 12))[0] || mesAtual
  );
}

export const ordenar = (a: Birthday, b: Birthday) =>
  a.dia - b.dia || a.nome.localeCompare(b.nome, 'pt-BR');

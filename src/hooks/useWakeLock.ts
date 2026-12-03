import { useEffect } from 'react';

/** Mantém a tela ligada enquanto a TV está rodando. */
export function useWakeLock(ativo: boolean) {
  useEffect(() => {
    if (!ativo || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelado = false;

    const pedir = async () => {
      try {
        lock = await navigator.wakeLock.request('screen');
        if (cancelado) lock.release().catch(() => {});
      } catch (err) {
        console.log('Wake Lock indisponível:', err);
      }
    };
    const aoVoltar = () => { if (document.visibilityState === 'visible') pedir(); };

    pedir();
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      cancelado = true;
      document.removeEventListener('visibilitychange', aoVoltar);
      lock?.release().catch(() => {});
    };
  }, [ativo]);
}

/** Recarrega a página todo dia no horário informado ('HH:MM'); volta já iniciada. */
export function useReinicioDiario(horario: string | null) {
  useEffect(() => {
    if (!horario) return;
    const [h, m] = horario.split(':').map(Number);
    const alvo = new Date();
    alvo.setHours(h, m, 0, 0);
    if (alvo <= new Date()) alvo.setDate(alvo.getDate() + 1);
    const t = setTimeout(() => {
      try { sessionStorage.setItem('tv-auto', '1'); } catch { /* ignore */ }
      location.reload();
    }, alvo.getTime() - Date.now());
    return () => clearTimeout(t);
  }, [horario]);
}

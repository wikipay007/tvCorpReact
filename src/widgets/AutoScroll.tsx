import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Rola o conteúdo para baixo e para cima (com pausas nas pontas) só quando ele não cabe.
 * Usa Web Animations (transform), bem mais suave que mexer em scrollTop.
 */
export function AutoScroll({ children, pxPorSeg = 22, className = '' }: {
  children: ReactNode; pxPorSeg?: number; className?: string;
}) {
  const externo = useRef<HTMLDivElement>(null);
  const interno = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const o = externo.current;
    const i = interno.current;
    if (!o || !i) return;
    let anim: Animation | undefined;

    const aplicar = () => {
      anim?.cancel();
      anim = undefined;
      const d = i.offsetHeight - o.clientHeight;
      if (d <= 2 || !i.animate) return;
      anim = i.animate(
        [
          { transform: 'translateY(0)', offset: 0 },
          { transform: 'translateY(0)', offset: 0.1 },
          { transform: `translateY(${-d}px)`, offset: 0.9 },
          { transform: `translateY(${-d}px)`, offset: 1 },
        ],
        { duration: Math.max(8000, (d / pxPorSeg / 0.8) * 1000), iterations: Infinity, direction: 'alternate', easing: 'linear' },
      );
    };

    aplicar();
    const ro = new ResizeObserver(aplicar);
    ro.observe(o);
    ro.observe(i);
    return () => { ro.disconnect(); anim?.cancel(); };
  }, [pxPorSeg]);

  return (
    <div ref={externo} className={'rolagem ' + className}>
      <div ref={interno} className="rolagem-interna">{children}</div>
    </div>
  );
}

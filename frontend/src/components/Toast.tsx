import { useCallback, useEffect, useRef, type CSSProperties, type FocusEvent } from 'react';
import { useToast, type ToastItemData } from '../context/ToastContext';
import BlurText from './reactbits/BlurText';
import { OptionalEffectBoundary } from './reactbits/OptionalEffectBoundary';

const AUTO_DISMISS_MS = 4000;

interface ConfettiParticleSpec {
  cx: string;
  cy: string;
  cr: string;
  delay: string;
  color: string;
  width: string;
  height: string;
}

const CONFETTI_PARTICLES: readonly ConfettiParticleSpec[] = [
  { cx: '-42px', cy: '-48px', cr: '-140deg', delay: '0ms', color: 'var(--accent)', width: '7px', height: '7px' },
  { cx: '-18px', cy: '-62px', cr: '110deg', delay: '30ms', color: '#16A34A', width: '6px', height: '9px' },
  { cx: '12px', cy: '-66px', cr: '-95deg', delay: '15ms', color: '#F59E0B', width: '8px', height: '5px' },
  { cx: '40px', cy: '-52px', cr: '160deg', delay: '45ms', color: '#0EA5E9', width: '6px', height: '6px' },
  { cx: '58px', cy: '-26px', cr: '125deg', delay: '20ms', color: '#EC4899', width: '7px', height: '5px' },
  { cx: '52px', cy: '14px', cr: '-120deg', delay: '50ms', color: 'var(--accent)', width: '5px', height: '8px' },
  { cx: '32px', cy: '44px', cr: '90deg', delay: '35ms', color: '#F59E0B', width: '7px', height: '7px' },
  { cx: '-4px', cy: '52px', cr: '-160deg', delay: '25ms', color: '#16A34A', width: '8px', height: '5px' },
  { cx: '-36px', cy: '42px', cr: '135deg', delay: '40ms', color: '#0EA5E9', width: '6px', height: '8px' },
  { cx: '-58px', cy: '16px', cr: '-105deg', delay: '10ms', color: '#EC4899', width: '7px', height: '6px' },
  { cx: '-60px', cy: '-18px', cr: '150deg', delay: '55ms', color: 'var(--ink)', width: '5px', height: '7px' },
  { cx: '22px', cy: '-38px', cr: '-75deg', delay: '60ms', color: '#16A34A', width: '6px', height: '6px' },
];

type ParticleStyle = CSSProperties & {
  '--cx': string;
  '--cy': string;
  '--cr': string;
  '--delay': string;
};

interface ToastCardProps {
  toast: ToastItemData;
  onDismiss: (id: string) => void;
}

function ToastCard({ toast, onDismiss }: ToastCardProps) {
  const remainingMsRef = useRef<number>(AUTO_DISMISS_MS);
  const startedAtRef = useRef<number | null>(null);
  const timerIdRef = useRef<number | null>(null);
  const isHoveredRef = useRef(false);
  const isFocusedRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerIdRef.current !== null) {
      window.clearTimeout(timerIdRef.current);
      timerIdRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    if (isHoveredRef.current || isFocusedRef.current) {
      return;
    }
    clearTimer();
    if (remainingMsRef.current <= 0) {
      onDismiss(toast.id);
      return;
    }
    startedAtRef.current = Date.now();
    timerIdRef.current = window.setTimeout(() => {
      timerIdRef.current = null;
      onDismiss(toast.id);
    }, remainingMsRef.current);
  }, [clearTimer, onDismiss, toast.id]);

  const pauseTimer = useCallback(() => {
    if (startedAtRef.current !== null) {
      const elapsed = Date.now() - startedAtRef.current;
      remainingMsRef.current = Math.max(0, remainingMsRef.current - elapsed);
      startedAtRef.current = null;
    }
    clearTimer();
  }, [clearTimer]);

  useEffect(() => {
    startTimer();
    return () => {
      clearTimer();
    };
  }, [startTimer, clearTimer]);

  const handleMouseEnter = () => {
    isHoveredRef.current = true;
    pauseTimer();
  };

  const handleMouseLeave = () => {
    isHoveredRef.current = false;
    startTimer();
  };

  const handleFocus = () => {
    isFocusedRef.current = true;
    pauseTimer();
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget)) {
      return;
    }
    isFocusedRef.current = false;
    startTimer();
  };

  const ticketLabel = toast.tickets === 1 ? 'ticket' : 'tickets';

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className="toast-enter pointer-events-auto relative overflow-hidden rounded-2xl border border-border bg-surface-raised p-4 shadow-card"
    >
      <div className="flex items-start gap-3">
        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-success-surface text-success">
          {CONFETTI_PARTICLES.map((particle, index) => {
            const style: ParticleStyle = {
              '--cx': particle.cx,
              '--cy': particle.cy,
              '--cr': particle.cr,
              '--delay': particle.delay,
              backgroundColor: particle.color,
              width: particle.width,
              height: particle.height,
            };
            return (
              <span
                key={index}
                aria-hidden="true"
                className="toast-confetti-particle"
                style={style}
              />
            );
          })}
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          <OptionalEffectBoundary
            fallback={
              <p className="text-sm font-extrabold leading-snug text-ink">{toast.headline}</p>
            }
          >
            <BlurText
              text={toast.headline}
              trigger="load"
              animateBy="words"
              direction="bottom"
              delay={45}
              stepDuration={0.22}
              blur={6}
              distance={10}
              className="text-sm font-extrabold leading-snug text-ink"
            />
          </OptionalEffectBoundary>
          <p className="mt-1 text-xs font-medium text-ink-muted">
            <span className="tabular-nums font-semibold text-ink">
              {toast.tickets} {ticketLabel}
            </span>{' '}
            for <span className="font-semibold text-ink">{toast.eventName}</span>
          </p>
        </div>

        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => onDismiss(toast.id)}
          className="inline-flex h-11 w-11 -mr-2 -mt-2 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors motion-reduce:transition-none hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export function Toast() {
  const { toasts, dismissToast } = useToast();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed right-4 bottom-20 left-4 z-[60] flex max-h-[calc(100dvh-9rem)] flex-col gap-3 sm:right-6 sm:bottom-20 sm:left-auto sm:w-full sm:max-w-sm"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={dismissToast} />
      ))}
    </div>
  );
}

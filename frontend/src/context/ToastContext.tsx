import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export interface BookingToastInput {
  eventName: string;
  tickets: number;
}

export interface ToastItemData extends BookingToastInput {
  id: string;
  headline: string;
}

export interface ToastContextValue {
  toasts: ToastItemData[];
  showToast: (input: BookingToastInput) => void;
  dismissToast: (id: string) => void;
}

const CELEBRATION_HEADLINES = [
  "You're in! Start practising your happy dance.",
  'Tickets secured. Your couch is about to miss you.',
  'Seats locked in! Future you is already having a blast.',
  'Passes booked! Time to clear your calendar.',
  'Boom! Your spot in the crowd is officially waiting.',
  'Booked and sealed! Good times are on the clock.',
  'All set! Consider this your official excuse to celebrate.',
] as const;

export const ToastContext = createContext<ToastContextValue | null>(null);

function pickCelebrationHeadline(): string {
  const index = Math.floor(Math.random() * CELEBRATION_HEADLINES.length);
  return CELEBRATION_HEADLINES[index] ?? CELEBRATION_HEADLINES[0];
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItemData[]>([]);
  const nextIdRef = useRef(0);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback((input: BookingToastInput) => {
    nextIdRef.current += 1;
    const id = `toast-${Date.now()}-${nextIdRef.current}`;
    const headline = pickCelebrationHeadline();

    setToasts((prev) => [
      ...prev,
      {
        id,
        eventName: input.eventName,
        tickets: input.tickets,
        headline,
      },
    ]);
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      toasts,
      showToast,
      dismissToast,
    }),
    [toasts, showToast, dismissToast],
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

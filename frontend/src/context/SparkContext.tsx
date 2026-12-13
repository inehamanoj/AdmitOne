import { createContext, useCallback, useContext, useMemo, useRef, type ReactNode } from 'react';
import ClickSpark, { type ClickSparkHandle } from '../components/reactbits/ClickSpark';
import { OptionalEffectBoundary } from '../components/reactbits/OptionalEffectBoundary';

interface SparkContextValue {
  triggerBookingSpark: (x?: number, y?: number) => void;
}

const SparkContext = createContext<SparkContextValue>({
  triggerBookingSpark: () => {},
});

const SPARK_COLORS = ['#D94E28', '#141413', '#16A34A', '#F59E0B'];

export function SparkProvider({ children }: { children: ReactNode }) {
  const sparkRef = useRef<ClickSparkHandle | null>(null);

  const triggerBookingSpark = useCallback((x?: number, y?: number) => {
    try {
      sparkRef.current?.spark(x, y);
    } catch {
      // Spark animation is strictly optional; never interrupt booking flow.
    }
  }, []);

  const value = useMemo<SparkContextValue>(
    () => ({
      triggerBookingSpark,
    }),
    [triggerBookingSpark],
  );

  return (
    <SparkContext.Provider value={value}>
      {children}
      <OptionalEffectBoundary fallback={null}>
        <div className="pointer-events-none fixed inset-0 z-[55]" aria-hidden="true">
          <ClickSpark
            ref={sparkRef}
            manualOnly
            sparkColor={SPARK_COLORS}
            sparkCount={12}
            sparkSize={12}
            sparkRadius={42}
            sparkWidth={2.5}
            duration={480}
            shape="streak"
            ring
          />
        </div>
      </OptionalEffectBoundary>
    </SparkContext.Provider>
  );
}

export function useBookingSpark(): SparkContextValue {
  return useContext(SparkContext);
}

import { createContext, useCallback, useContext, useMemo, useRef, type ReactNode } from 'react';
import ClickSpark, { type ClickSparkHandle } from '../components/reactbits/ClickSpark';
import { OptionalEffectBoundary } from '../components/reactbits/OptionalEffectBoundary';
import { useTheme } from './ThemeContext';

interface SparkContextValue {
  triggerBookingSpark: (x?: number, y?: number) => void;
}

const SparkContext = createContext<SparkContextValue>({
  triggerBookingSpark: () => {},
});

const LIGHT_SPARK_COLORS = ['#82202E', '#1F1814', '#166534', '#7D5A10'];
const DARK_SPARK_COLORS = ['#EDA32A', '#F5EFE4', '#4ADE80', '#D4B46A'];

export function SparkProvider({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  const sparkRef = useRef<ClickSparkHandle | null>(null);
  const sparkColors = theme === 'dark' ? DARK_SPARK_COLORS : LIGHT_SPARK_COLORS;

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
            sparkColor={sparkColors}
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

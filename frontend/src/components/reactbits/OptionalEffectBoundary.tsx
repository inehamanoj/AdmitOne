import { Component, type ReactNode } from 'react';

interface OptionalEffectBoundaryProps {
  children: ReactNode;
  fallback: ReactNode;
}

interface OptionalEffectBoundaryState {
  hasError: boolean;
}

export class OptionalEffectBoundary extends Component<
  OptionalEffectBoundaryProps,
  OptionalEffectBoundaryState
> {
  state: OptionalEffectBoundaryState = { hasError: false };

  static getDerivedStateFromError(): OptionalEffectBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Decorative effects are strictly optional; fall back to static UI.
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

import { Component } from 'react';
import type { ReactNode } from 'react';
import ErrorScreen from './ErrorScreen';

export default class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <ErrorScreen /> : this.props.children; }
}

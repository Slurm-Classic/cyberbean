import { Component, type ErrorInfo, type ReactNode } from "react";
import { downloadAllCharacters } from "../lib/storage";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Night City Sheets crashed", error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="boot error" role="alert">
        <h1>Something broke</h1>
        <p>{this.state.error.message}</p>
        <p className="muted">
          Your saved characters are still in this browser. Download a backup before
          reloading if you want to be extra safe.
        </p>
        <div className="error-actions">
          <button type="button" onClick={() => downloadAllCharacters()}>
            Download backup
          </button>
          <button type="button" className="primary" onClick={() => window.location.reload()}>
            Reload
          </button>
          <button
            type="button"
            className="ghost"
            onClick={() => this.setState({ error: null })}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }
}

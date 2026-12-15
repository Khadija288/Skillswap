import React from 'react';

// Safety net: if any page throws, show a message instead of a blank screen.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.error('UI error:', error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="container page-pad" style={{ textAlign: 'center' }}>
        <h2>Something went wrong</h2>
        <p className="muted">Please reload the page to continue.</p>
        <button className="btn btn-primary" onClick={() => window.location.assign('/')}>Back to home</button>
      </div>
    );
  }
}

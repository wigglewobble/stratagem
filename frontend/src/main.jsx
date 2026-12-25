import '@fontsource/ibm-plex-sans/latin-400.css'
import '@fontsource/ibm-plex-sans/latin-500.css'
import '@fontsource/ibm-plex-sans/latin-600.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import { Component, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

class LabBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed)
      return (
        <main role="alert">
          <h1>Unable to display the lab</h1>
          <button className="primary" onClick={() => location.reload()}>
            Reload Stratagem
          </button>
        </main>
      )
    return this.props.children
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LabBoundary>
      <App />
    </LabBoundary>
  </StrictMode>,
)

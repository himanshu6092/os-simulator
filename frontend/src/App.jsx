import { useState } from 'react';
import CpuSimulator from './components/CpuSimulator';
import MemorySimulator from './components/MemorySimulator';

function App() {
  const [activeTab, setActiveTab] = useState('cpu');

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header animate-fade-in">
        <h1 className="app-title">OS Core Simulator</h1>
        <p className="app-subtitle">Interactive visualization of CPU scheduling and Memory allocation strategies</p>
      </header>

      {/* Navigation Tabs */}
      <div className="tab-container animate-fade-in" style={{ animationDelay: '0.1s' }}>
        <button
          className={`tab-btn ${activeTab === 'cpu' ? 'active' : ''}`}
          onClick={() => setActiveTab('cpu')}
        >
          ⚙️ CPU Scheduling
        </button>
        <button
          className={`tab-btn ${activeTab === 'memory' ? 'active' : ''}`}
          onClick={() => setActiveTab('memory')}
        >
          💾 Memory Management
        </button>
      </div>

      {/* Main Content Area */}
      <main className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
        {activeTab === 'cpu' ? (
          <CpuSimulator />
        ) : (
          <MemorySimulator />
        )}
      </main>

      {/* Footer */}
      <footer style={{
        marginTop: '4rem',
        textAlign: 'center',
        padding: '1.5rem 0',
        borderTop: '1px solid var(--border-color)',
        color: 'var(--text-dark)',
        fontSize: '0.85rem'
      }}>
        <p>OS Core Simulator Project &bull; Built by Himanshu Varshney</p>
        <p style={{ marginTop: '0.25rem' }}>Designed for OS and System Design Internship Demonstrations</p>
      </footer>
    </div>
  );
}

export default App;

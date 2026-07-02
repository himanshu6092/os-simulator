import { useState } from 'react';
import GanttChart from './GanttChart';

const DEFAULT_PROCESSES = [
  { id: 'P1', arrivalTime: 0, burstTime: 5, priority: 3 },
  { id: 'P2', arrivalTime: 1, burstTime: 3, priority: 1 },
  { id: 'P3', arrivalTime: 2, burstTime: 8, priority: 4 },
  { id: 'P4', arrivalTime: 3, burstTime: 6, priority: 2 }
];

function CpuSimulator() {
  const [processes, setProcesses] = useState(DEFAULT_PROCESSES);
  const [algorithm, setAlgorithm] = useState('fcfs');
  const [quantum, setQuantum] = useState(2);
  const [newProcess, setNewProcess] = useState({ id: 'P5', arrivalTime: 0, burstTime: 1, priority: 1 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Helper to generate next unique Process ID
  const getNextProcessId = (currentList) => {
    let maxNum = 0;
    currentList.forEach(p => {
      const match = p.id.match(/\d+/);
      if (match) {
        const num = parseInt(match[0], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    return `P${maxNum + 1}`;
  };

  // Add process to list
  const handleAddProcess = (e) => {
    e.preventDefault();
    if (!newProcess.id.trim()) {
      setError('Process ID cannot be empty');
      return;
    }
    if (processes.some(p => p.id.toLowerCase() === newProcess.id.trim().toLowerCase())) {
      setError(`Process with ID ${newProcess.id} already exists`);
      return;
    }
    if (newProcess.burstTime <= 0) {
      setError('Burst time must be greater than 0');
      return;
    }

    const updatedList = [...processes, {
      id: newProcess.id.trim(),
      arrivalTime: parseInt(newProcess.arrivalTime, 10) || 0,
      burstTime: parseInt(newProcess.burstTime, 10) || 1,
      priority: parseInt(newProcess.priority, 10) || 1
    }];

    setProcesses(updatedList);
    setNewProcess({
      id: getNextProcessId(updatedList),
      arrivalTime: 0,
      burstTime: 1,
      priority: 1
    });
    setError('');
  };

  // Delete process
  const handleDeleteProcess = (id) => {
    const updatedList = processes.filter(p => p.id !== id);
    setProcesses(updatedList);
    // Reset next process form ID
    setNewProcess(prev => ({ ...prev, id: getNextProcessId(updatedList) }));
  };

  // Reset to default list
  const handleResetDefaults = () => {
    setProcesses(DEFAULT_PROCESSES);
    setNewProcess({ id: 'P5', arrivalTime: 0, burstTime: 1, priority: 1 });
    setResult(null);
    setError('');
  };

  // Clear all
  const handleClearAll = () => {
    setProcesses([]);
    setNewProcess({ id: 'P1', arrivalTime: 0, burstTime: 1, priority: 1 });
    setResult(null);
    setError('');
  };

  // Run Simulation API call
  const handleSimulate = async () => {
    if (processes.length === 0) {
      setError('Please add at least one process to simulate.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${backendUrl}/api/simulate/cpu`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          algorithm,
          processes,
          quantum: algorithm === 'rr' ? quantum : undefined
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to simulate');
      }

      setResult(data);
    } catch (err) {
      setError(err.message || 'Server error. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid-2">
      {/* Input panel */}
      <div className="panel animate-fade-in">
        <h2 className="panel-title">⚙️ Configuration</h2>
        
        <div className="form-group">
          <label className="form-label">Algorithm</label>
          <select 
            className="form-select" 
            value={algorithm} 
            onChange={(e) => {
              setAlgorithm(e.target.value);
              setResult(null);
            }}
          >
            <option value="fcfs">First-Come-First-Serve (FCFS)</option>
            <option value="sjf-np">Shortest Job First (SJF) - Non-Preemptive</option>
            <option value="sjf-p">Shortest Remaining Time First (SRTF) - Preemptive</option>
            <option value="rr">Round Robin (RR)</option>
            <option value="priority-np">Priority Scheduling - Non-Preemptive</option>
            <option value="priority-p">Priority Scheduling - Preemptive</option>
          </select>
        </div>

        {algorithm === 'rr' && (
          <div className="form-group animate-fade-in">
            <label className="form-label">Time Quantum</label>
            <input 
              type="number" 
              className="form-input" 
              min="1"
              value={quantum}
              onChange={(e) => {
                setQuantum(Math.max(1, parseInt(e.target.value, 10) || 1));
                setResult(null);
              }}
            />
          </div>
        )}

        <div style={{ marginTop: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1rem', color: 'var(--text-main)' }}>Processes ({processes.length})</h3>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={handleResetDefaults}>Defaults</button>
              <button className="btn btn-danger" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={handleClearAll}>Clear</button>
            </div>
          </div>

          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Arrival Time</th>
                  <th>Burst Time</th>
                  {['priority-np', 'priority-p'].includes(algorithm) && <th>Priority</th>}
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {processes.map(p => (
                  <tr key={p.id}>
                    <td className="mono" style={{ fontWeight: '600', color: 'var(--accent-cyan)' }}>{p.id}</td>
                    <td className="mono">{p.arrivalTime}</td>
                    <td className="mono">{p.burstTime}</td>
                    {['priority-np', 'priority-p'].includes(algorithm) && <td className="mono">{p.priority}</td>}
                    <td>
                      <button 
                        className="btn btn-danger" 
                        style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                        onClick={() => handleDeleteProcess(p.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {processes.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No processes added yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Add process form */}
          <form onSubmit={handleAddProcess} style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)' }}>
            <h4 style={{ fontSize: '0.9rem', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>Add New Process</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div>
                <label className="form-label" style={{ fontSize: '0.75rem' }}>Arrival Time</label>
                <input 
                  type="number" 
                  className="form-input" 
                  min="0"
                  value={newProcess.arrivalTime}
                  onChange={(e) => setNewProcess({ ...newProcess, arrivalTime: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '0.75rem' }}>Burst Time</label>
                <input 
                  type="number" 
                  className="form-input" 
                  min="1"
                  value={newProcess.burstTime}
                  onChange={(e) => setNewProcess({ ...newProcess, burstTime: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '0.75rem' }}>Priority</label>
                <input 
                  type="number" 
                  className="form-input" 
                  min="1"
                  value={newProcess.priority}
                  disabled={!['priority-np', 'priority-p'].includes(algorithm)}
                  onChange={(e) => setNewProcess({ ...newProcess, priority: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                />
              </div>
            </div>
            <button type="submit" className="btn btn-outline-cyan" style={{ width: '100%', padding: '0.5rem' }}>+ Add to Queue</button>
          </form>
        </div>

        <button 
          className="btn btn-primary" 
          style={{ width: '100%', marginTop: '1.5rem', padding: '0.8rem' }}
          onClick={handleSimulate}
          disabled={loading}
        >
          {loading ? 'Simulating...' : '⚡ Run CPU Simulation'}
        </button>
      </div>

      {/* Visual results panel */}
      <div className="panel animate-fade-in" style={{ animationDelay: '0.1s' }}>
        <h2 className="panel-title">📊 Simulation Results</h2>

        {error && (
          <div className="alert alert-danger animate-fade-in">
            <span>⚠️ {error}</span>
          </div>
        )}

        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', color: 'var(--text-muted)' }}>
            <p style={{ marginTop: '1rem', fontFamily: 'var(--font-mono)' }}>Executing Scheduling Timeline...</p>
          </div>
        )}

        {!result && !loading && !error && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '350px', color: 'var(--text-dark)', textAlign: 'center' }}>
            <span style={{ fontSize: '3rem' }}>📈</span>
            <h3 style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>Ready for Simulation</h3>
            <p style={{ fontSize: '0.9rem', maxWidth: '300px', marginTop: '0.5rem' }}>Select an algorithm, configure your processes on the left, and click "Run CPU Simulation".</p>
          </div>
        )}

        {result && (
          <div className="animate-fade-in">
            {/* Stats Overview */}
            <div className="metric-row">
              <div className="metric-card cyan">
                <div className="metric-card-label">Avg Waiting Time</div>
                <div className="metric-card-value">{result.stats.avgWaitingTime} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>ms</span></div>
              </div>
              <div className="metric-card">
                <div className="metric-card-label">Avg Turnaround Time</div>
                <div className="metric-card-value">{result.stats.avgTurnaroundTime} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>ms</span></div>
              </div>
            </div>

            {/* Gantt Chart visualizer */}
            <h3 style={{ fontSize: '1rem', color: 'var(--text-main)', marginBottom: '0.75rem' }}>Gantt Chart (Timeline Visualizer)</h3>
            <GanttChart timeline={result.timeline} />

            {/* Complete metrics table */}
            <h3 style={{ fontSize: '1rem', color: 'var(--text-main)', marginTop: '2rem', marginBottom: '0.75rem' }}>Calculation Breakdown</h3>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Process ID</th>
                    <th>Arrival</th>
                    <th>Burst</th>
                    <th>Completion</th>
                    <th>Turnaround</th>
                    <th>Waiting</th>
                  </tr>
                </thead>
                <tbody>
                  {result.processes.map(p => (
                    <tr key={p.id}>
                      <td className="mono" style={{ fontWeight: '600', color: 'var(--accent-cyan)' }}>{p.id}</td>
                      <td className="mono">{p.arrivalTime}</td>
                      <td className="mono">{p.burstTime}</td>
                      <td className="mono" style={{ fontWeight: '600' }}>{p.completionTime}</td>
                      <td className="mono" style={{ color: 'var(--accent-purple)' }}>{p.turnaroundTime}</td>
                      <td className="mono" style={{ color: 'var(--success)', fontWeight: '600' }}>{p.waitingTime}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <p style={{ fontSize: '0.8rem', color: 'var(--text-dark)', marginTop: '1rem' }}>
              * Turnaround Time (TAT) = Completion Time - Arrival Time.
              <br />
              * Waiting Time (WT) = Turnaround Time - Burst Time.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default CpuSimulator;

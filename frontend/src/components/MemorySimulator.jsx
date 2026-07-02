import { useState } from 'react';
import MemoryBar from './MemoryBar';

const DEFAULT_PARTITIONS = [
  { id: 'Block-1', size: 100 },
  { id: 'Block-2', size: 500 },
  { id: 'Block-3', size: 200 },
  { id: 'Block-4', size: 300 },
  { id: 'Block-5', size: 600 }
];

const DEFAULT_PROCESSES = [
  { id: 'P1', size: 212 },
  { id: 'P2', size: 417 },
  { id: 'P3', size: 112 },
  { id: 'P4', size: 426 }
];

function MemorySimulator() {
  const [partitions, setPartitions] = useState(DEFAULT_PARTITIONS);
  const [processes, setProcesses] = useState(DEFAULT_PROCESSES);
  const [type, setType] = useState('fixed');
  const [fitStrategy, setFitStrategy] = useState('first-fit');
  
  const [newPartitionSize, setNewPartitionSize] = useState(100);
  const [newProcess, setNewProcess] = useState({ id: 'P5', size: 100 });
  
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Helper to generate next unique ID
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

  // Add a partition
  const handleAddPartition = (e) => {
    e.preventDefault();
    if (newPartitionSize <= 0) {
      setError('Partition size must be greater than 0');
      return;
    }
    const nextId = `Block-${partitions.length + 1}`;
    setPartitions([...partitions, { id: nextId, size: newPartitionSize }]);
    setNewPartitionSize(100);
    setError('');
    setResult(null);
  };

  // Add process request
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
    if (newProcess.size <= 0) {
      setError('Process size must be greater than 0');
      return;
    }

    const updatedList = [...processes, {
      id: newProcess.id.trim(),
      size: parseInt(newProcess.size, 10)
    }];

    setProcesses(updatedList);
    setNewProcess({
      id: getNextProcessId(updatedList),
      size: 100
    });
    setError('');
    setResult(null);
  };

  // Delete partition
  const handleDeletePartition = (idx) => {
    const updated = partitions.filter((_, i) => i !== idx).map((p, i) => ({
      ...p,
      id: `Block-${i + 1}`
    }));
    setPartitions(updated);
    setResult(null);
  };

  // Delete process request
  const handleDeleteProcess = (id) => {
    const updated = processes.filter(p => p.id !== id);
    setProcesses(updated);
    setNewProcess(prev => ({ ...prev, id: getNextProcessId(updated) }));
    setResult(null);
  };

  // Reset defaults
  const handleResetDefaults = () => {
    setPartitions(DEFAULT_PARTITIONS);
    setProcesses(DEFAULT_PROCESSES);
    setNewPartitionSize(100);
    setNewProcess({ id: 'P5', size: 100 });
    setResult(null);
    setError('');
  };

  // Clear all configurations
  const handleClearAll = () => {
    setPartitions([]);
    setProcesses([]);
    setNewPartitionSize(100);
    setNewProcess({ id: 'P1', size: 100 });
    setResult(null);
    setError('');
  };

  // Run Simulation API call
  const handleSimulate = async () => {
    if (partitions.length === 0) {
      setError('Please add at least one memory partition.');
      return;
    }
    if (processes.length === 0) {
      setError('Please add at least one process memory request.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${backendUrl}/api/simulate/memory`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          fitStrategy,
          partitions,
          processes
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
      {/* Input controls panel */}
      <div className="panel animate-fade-in">
        <h2 className="panel-title">💾 Memory Configuration</h2>

        <div className="form-group">
          <label className="form-label">Partitioning Scheme</label>
          <select 
            className="form-select" 
            value={type} 
            onChange={(e) => {
              setType(e.target.value);
              setResult(null);
            }}
          >
            <option value="fixed">Fixed Partitioning (MFT)</option>
            <option value="dynamic">Dynamic Partitioning (MVT)</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Fit Strategy</label>
          <select 
            className="form-select" 
            value={fitStrategy} 
            onChange={(e) => {
              setFitStrategy(e.target.value);
              setResult(null);
            }}
          >
            <option value="first-fit">First Fit</option>
            <option value="best-fit">Best Fit</option>
            <option value="worst-fit">Worst Fit</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1.5rem', marginBottom: '1rem' }}>
          <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={handleResetDefaults}>Defaults</button>
          <button className="btn btn-danger" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={handleClearAll}>Clear All</button>
        </div>

        {/* Partition blocks layout */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          {/* Memory partitions list */}
          <div>
            <h3 style={{ fontSize: '0.9rem', marginBottom: '0.5rem', color: 'var(--text-main)' }}>Partitions ({partitions.length})</h3>
            <div className="table-container" style={{ maxHeight: '180px', overflowY: 'auto' }}>
              <table className="custom-table" style={{ fontSize: '0.85rem' }}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Size (KB)</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {partitions.map((p, idx) => (
                    <tr key={p.id}>
                      <td className="mono" style={{ color: 'var(--text-muted)' }}>{p.id}</td>
                      <td className="mono" style={{ fontWeight: '600' }}>{p.size} KB</td>
                      <td>
                        <button 
                          className="btn btn-danger" 
                          style={{ padding: '0.15rem 0.4rem', fontSize: '0.7rem' }}
                          onClick={() => handleDeletePartition(idx)}
                        >
                          &times;
                        </button>
                      </td>
                    </tr>
                  ))}
                  {partitions.length === 0 && (
                    <tr>
                      <td colSpan="3" style={{ textAlign: 'center', color: 'var(--text-dark)' }}>No blocks</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            <form onSubmit={handleAddPartition} style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <input 
                type="number" 
                className="form-input" 
                style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                placeholder="Size (KB)"
                min="10"
                value={newPartitionSize}
                onChange={(e) => setNewPartitionSize(Math.max(1, parseInt(e.target.value, 10) || 0))}
              />
              <button type="submit" className="btn btn-outline-cyan" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>+ Partition</button>
            </form>
          </div>

          {/* Processes list */}
          <div>
            <h3 style={{ fontSize: '0.9rem', marginBottom: '0.5rem', color: 'var(--text-main)' }}>Processes ({processes.length})</h3>
            <div className="table-container" style={{ maxHeight: '180px', overflowY: 'auto' }}>
              <table className="custom-table" style={{ fontSize: '0.85rem' }}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Req (KB)</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {processes.map(p => (
                    <tr key={p.id}>
                      <td className="mono" style={{ color: 'var(--accent-cyan)', fontWeight: '600' }}>{p.id}</td>
                      <td className="mono">{p.size} KB</td>
                      <td>
                        <button 
                          className="btn btn-danger" 
                          style={{ padding: '0.15rem 0.4rem', fontSize: '0.7rem' }}
                          onClick={() => handleDeleteProcess(p.id)}
                        >
                          &times;
                        </button>
                      </td>
                    </tr>
                  ))}
                  {processes.length === 0 && (
                    <tr>
                      <td colSpan="3" style={{ textAlign: 'center', color: 'var(--text-dark)' }}>No requests</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <form onSubmit={handleAddProcess} style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <input 
                type="number" 
                className="form-input" 
                style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                placeholder="Req Size (KB)"
                min="10"
                value={newProcess.size}
                onChange={(e) => setNewProcess({ ...newProcess, size: Math.max(1, parseInt(e.target.value, 10) || 0) })}
              />
              <button type="submit" className="btn btn-outline-cyan" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>+ Request</button>
            </form>
          </div>
        </div>

        <button 
          className="btn btn-primary" 
          style={{ width: '100%', marginTop: '2rem', padding: '0.8rem' }}
          onClick={handleSimulate}
          disabled={loading}
        >
          {loading ? 'Simulating...' : '⚡ Run Memory Simulation'}
        </button>
      </div>

      {/* Visual results display panel */}
      <div className="panel animate-fade-in" style={{ animationDelay: '0.1s' }}>
        <h2 className="panel-title">📊 Allocation Results</h2>

        {error && (
          <div className="alert alert-danger animate-fade-in">
            <span>⚠️ {error}</span>
          </div>
        )}

        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', color: 'var(--text-muted)' }}>
            <p style={{ marginTop: '1rem', fontFamily: 'var(--font-mono)' }}>Simulating Memory Fit Model...</p>
          </div>
        )}

        {!result && !loading && !error && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '350px', color: 'var(--text-dark)', textAlign: 'center' }}>
            <span style={{ fontSize: '3rem' }}>💾</span>
            <h3 style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>Ready for Allocation</h3>
            <p style={{ fontSize: '0.9rem', maxWidth: '300px', marginTop: '0.5rem' }}>Define partition blocks and processes, select strategy, and run the memory simulation.</p>
          </div>
        )}

        {result && (
          <div className="animate-fade-in">
            {/* Stats Overview */}
            <div className="metric-row">
              <div className="metric-card cyan">
                <div className="metric-card-label">Success Rate</div>
                <div className="metric-card-value">
                  {result.stats.allocatedCount} / {processes.length}
                </div>
              </div>
              <div className="metric-card">
                <div className="metric-card-label">Internal Frag</div>
                <div className="metric-card-value">
                  {type === 'fixed' ? `${result.stats.internalFragmentation} KB` : '0 KB (MVT)'}
                </div>
              </div>
              <div className="metric-card">
                <div className="metric-card-label">External Frag</div>
                <div className="metric-card-value">
                  {result.stats.externalFragmentation} KB
                </div>
              </div>
            </div>

            {/* Memory Bar Map */}
            <h3 style={{ fontSize: '1rem', color: 'var(--text-main)', marginBottom: '0.75rem' }}>Memory Layout Representation</h3>
            <MemoryBar partitionsState={result.partitionsState} />

            {/* Allocation breakdown list */}
            <h3 style={{ fontSize: '1rem', color: 'var(--text-main)', marginTop: '2rem', marginBottom: '0.75rem' }}>Process Allocation Logs</h3>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Process ID</th>
                    <th>Size (KB)</th>
                    <th>Status</th>
                    <th>Partition Block</th>
                    {type === 'fixed' && <th>Int. Frag</th>}
                  </tr>
                </thead>
                <tbody>
                  {result.allocations.map((a, idx) => (
                    <tr key={idx}>
                      <td className="mono" style={{ fontWeight: '600', color: 'var(--accent-cyan)' }}>{a.processId}</td>
                      <td className="mono">{a.processSize} KB</td>
                      <td>
                        <span className={`badge ${a.allocated ? 'badge-success' : 'badge-danger'}`}>
                          {a.allocated ? 'ALLOCATED' : 'NOT FIT'}
                        </span>
                      </td>
                      <td className="mono">{a.partitionId || '--'}</td>
                      {type === 'fixed' && (
                        <td className="mono" style={{ color: a.internalFragmentation > 0 ? 'var(--error)' : 'inherit' }}>
                          {a.allocated ? `${a.internalFragmentation} KB` : '--'}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p style={{ fontSize: '0.8rem', color: 'var(--text-dark)', marginTop: '1.25rem' }}>
              * <strong>Internal Fragmentation:</strong> Unused memory within a fixed partition after allocating a process (wasted memory).
              <br />
              * <strong>External Fragmentation:</strong> Sum of unallocated free memory blocks that are individually too small to hold any waiting processes.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default MemorySimulator;

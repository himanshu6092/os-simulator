import express from 'express';
import cors from 'cors';
import {
  fcfs,
  sjfNonPreemptive,
  sjfPreemptive,
  roundRobin,
  priorityNonPreemptive,
  priorityPreemptive
} from './algorithms/cpuAlgorithms.js';
import {
  simulateFixedMemory,
  simulateDynamicMemory
} from './algorithms/memoryAlgorithms.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// CPU Simulation Endpoint
app.post('/api/simulate/cpu', (req, res) => {
  try {
    const { algorithm, processes, quantum } = req.body;
    
    if (!processes || !Array.isArray(processes) || processes.length === 0) {
      return res.status(400).json({ error: 'Invalid processes list provided.' });
    }

    // Clean inputs: ensure numbers
    const formattedProcesses = processes.map(p => ({
      id: String(p.id).trim(),
      arrivalTime: Number(p.arrivalTime),
      burstTime: Number(p.burstTime),
      priority: p.priority !== undefined ? Number(p.priority) : 1
    }));

    let result;

    switch (algorithm) {
      case 'fcfs':
        result = fcfs(formattedProcesses);
        break;
      case 'sjf-np':
        result = sjfNonPreemptive(formattedProcesses);
        break;
      case 'sjf-p':
        result = sjfPreemptive(formattedProcesses);
        break;
      case 'rr':
        const q = quantum ? Number(quantum) : 2;
        if (q <= 0) return res.status(400).json({ error: 'Time Quantum must be greater than 0.' });
        result = roundRobin(formattedProcesses, q);
        break;
      case 'priority-np':
        result = priorityNonPreemptive(formattedProcesses);
        break;
      case 'priority-p':
        result = priorityPreemptive(formattedProcesses);
        break;
      default:
        return res.status(400).json({ error: `Unsupported CPU algorithm: ${algorithm}` });
    }

    // Add aggregate statistics to output
    const totalWT = result.processes.reduce((acc, p) => acc + p.waitingTime, 0);
    const totalTAT = result.processes.reduce((acc, p) => acc + p.turnaroundTime, 0);
    result.stats = {
      avgWaitingTime: Number((totalWT / result.processes.length).toFixed(2)),
      avgTurnaroundTime: Number((totalTAT / result.processes.length).toFixed(2))
    };

    return res.json(result);
  } catch (error) {
    console.error('Error simulating CPU Scheduling:', error);
    return res.status(500).json({ error: 'An error occurred during CPU simulation.' });
  }
});

// Memory Simulation Endpoint
app.post('/api/simulate/memory', (req, res) => {
  try {
    const { type, fitStrategy, partitions, processes } = req.body;

    if (!partitions || !Array.isArray(partitions) || partitions.length === 0) {
      return res.status(400).json({ error: 'Invalid partitions list provided.' });
    }
    if (!processes || !Array.isArray(processes) || processes.length === 0) {
      return res.status(400).json({ error: 'Invalid processes list provided.' });
    }
    if (!['fixed', 'dynamic'].includes(type)) {
      return res.status(400).json({ error: 'Memory partitioning type must be fixed or dynamic.' });
    }
    if (!['first-fit', 'best-fit', 'worst-fit'].includes(fitStrategy)) {
      return res.status(400).json({ error: 'Fit strategy must be first-fit, best-fit, or worst-fit.' });
    }

    // Clean inputs
    const formattedPartitions = partitions.map((p, idx) => ({
      id: p.id ? String(p.id) : `Block-${idx + 1}`,
      size: Number(p.size)
    }));

    const formattedProcesses = processes.map(p => ({
      id: String(p.id).trim(),
      size: Number(p.size)
    }));

    let result;

    if (type === 'fixed') {
      result = simulateFixedMemory(formattedPartitions, formattedProcesses, fitStrategy);
    } else {
      result = simulateDynamicMemory(formattedPartitions, formattedProcesses, fitStrategy);
    }

    return res.json(result);
  } catch (error) {
    console.error('Error simulating memory allocation:', error);
    return res.status(500).json({ error: 'An error occurred during Memory simulation.' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

app.listen(PORT, () => {
  console.log(`OS Simulator Backend running on http://localhost:${PORT}`);
});

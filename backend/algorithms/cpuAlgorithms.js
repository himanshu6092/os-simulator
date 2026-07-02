// CPU Scheduling Algorithms

/**
 * Helper to calculate turnaround and waiting times for all processes
 */
function calculateMetrics(processes) {
  return processes.map(p => {
    const tat = p.completionTime - p.arrivalTime;
    const wt = tat - p.burstTime;
    return {
      ...p,
      turnaroundTime: tat,
      waitingTime: wt >= 0 ? wt : 0
    };
  });
}

/**
 * Helper to compress consecutive execution intervals for the same process
 */
function compressTimeline(timeline) {
  if (timeline.length === 0) return [];
  const compressed = [ { ...timeline[0] } ];
  for (let i = 1; i < timeline.length; i++) {
    const last = compressed[compressed.length - 1];
    const curr = timeline[i];
    if (last.id === curr.id) {
      last.end = curr.end;
    } else {
      compressed.push({ ...curr });
    }
  }
  return compressed;
}

// 1. First-Come-First-Serve (FCFS)
export function fcfs(processes) {
  // Sort by arrival time
  const sorted = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime || a.id.localeCompare(b.id));
  const timeline = [];
  const results = [];
  let currentTime = 0;

  for (const p of sorted) {
    if (currentTime < p.arrivalTime) {
      timeline.push({ id: 'IDLE', start: currentTime, end: p.arrivalTime });
      currentTime = p.arrivalTime;
    }
    
    const start = currentTime;
    currentTime += p.burstTime;
    timeline.push({ id: p.id, start, end: currentTime });
    
    results.push({
      ...p,
      completionTime: currentTime
    });
  }

  const finalProcesses = calculateMetrics(results);
  return {
    timeline,
    processes: finalProcesses
  };
}

// 2. Shortest Job First (SJF) - Non-Preemptive
export function sjfNonPreemptive(processes) {
  const n = processes.length;
  const completed = new Array(n).fill(false);
  const results = [];
  const timeline = [];
  let currentTime = 0;
  let completedCount = 0;

  while (completedCount < n) {
    // Find all ready processes at current time
    let minIndex = -1;
    let minBurst = Infinity;
    
    for (let i = 0; i < n; i++) {
      if (!completed[i] && processes[i].arrivalTime <= currentTime) {
        if (processes[i].burstTime < minBurst) {
          minBurst = processes[i].burstTime;
          minIndex = i;
        } else if (processes[i].burstTime === minBurst) {
          // Tie-break by arrival time, then id
          if (processes[i].arrivalTime < processes[minIndex].arrivalTime) {
            minIndex = i;
          } else if (processes[i].arrivalTime === processes[minIndex].arrivalTime) {
            if (processes[i].id.localeCompare(processes[minIndex].id) < 0) {
              minIndex = i;
            }
          }
        }
      }
    }

    if (minIndex === -1) {
      // CPU is idle, find the next arriving process
      let nextArrival = Infinity;
      for (let i = 0; i < n; i++) {
        if (!completed[i] && processes[i].arrivalTime < nextArrival) {
          nextArrival = processes[i].arrivalTime;
        }
      }
      timeline.push({ id: 'IDLE', start: currentTime, end: nextArrival });
      currentTime = nextArrival;
    } else {
      const p = processes[minIndex];
      const start = currentTime;
      currentTime += p.burstTime;
      timeline.push({ id: p.id, start, end: currentTime });
      
      results.push({
        ...p,
        completionTime: currentTime
      });
      completed[minIndex] = true;
      completedCount++;
    }
  }

  return {
    timeline,
    processes: calculateMetrics(results)
  };
}

// 3. Shortest Job First (SJF) - Preemptive / SRTF
export function sjfPreemptive(processes) {
  const n = processes.length;
  const remainingTime = processes.map(p => p.burstTime);
  const results = new Array(n);
  const rawTimeline = [];
  let currentTime = 0;
  let completedCount = 0;

  // Initialize results
  for (let i = 0; i < n; i++) {
    results[i] = { ...processes[i] };
  }

  while (completedCount < n) {
    let minIndex = -1;
    let minRemaining = Infinity;

    for (let i = 0; i < n; i++) {
      if (processes[i].arrivalTime <= currentTime && remainingTime[i] > 0) {
        if (remainingTime[i] < minRemaining) {
          minRemaining = remainingTime[i];
          minIndex = i;
        } else if (remainingTime[i] === minRemaining) {
          // Tie-break by priority (if exist) or arrival time, then id
          if (processes[i].arrivalTime < processes[minIndex].arrivalTime) {
            minIndex = i;
          } else if (processes[i].arrivalTime === processes[minIndex].arrivalTime) {
            if (processes[i].id.localeCompare(processes[minIndex].id) < 0) {
              minIndex = i;
            }
          }
        }
      }
    }

    if (minIndex === -1) {
      // Idle
      let nextArrival = Infinity;
      for (let i = 0; i < n; i++) {
        if (remainingTime[i] > 0 && processes[i].arrivalTime < nextArrival) {
          nextArrival = processes[i].arrivalTime;
        }
      }
      if (nextArrival === Infinity) break;
      rawTimeline.push({ id: 'IDLE', start: currentTime, end: nextArrival });
      currentTime = nextArrival;
    } else {
      rawTimeline.push({ id: processes[minIndex].id, start: currentTime, end: currentTime + 1 });
      remainingTime[minIndex]--;
      
      if (remainingTime[minIndex] === 0) {
        results[minIndex].completionTime = currentTime + 1;
        completedCount++;
      }
      currentTime++;
    }
  }

  return {
    timeline: compressTimeline(rawTimeline),
    processes: calculateMetrics(results)
  };
}

// 4. Round Robin (RR)
export function roundRobin(processes, quantum) {
  const n = processes.length;
  const remainingTime = processes.map(p => p.burstTime);
  const results = new Array(n);
  const timeline = [];
  
  for (let i = 0; i < n; i++) {
    results[i] = { ...processes[i] };
  }

  // Sort by arrival time initially
  const pIndices = Array.from({ length: n }, (_, i) => i)
    .sort((a, b) => processes[a].arrivalTime - processes[b].arrivalTime || processes[a].id.localeCompare(processes[b].id));

  let currentTime = 0;
  const readyQueue = [];
  let pIdx = 0; // index of next process to arrive in sorted order
  
  // Push all processes arriving at time 0
  while (pIdx < n && processes[pIndices[pIdx]].arrivalTime <= currentTime) {
    readyQueue.push(pIndices[pIdx]);
    pIdx++;
  }

  while (readyQueue.length > 0 || pIdx < n) {
    if (readyQueue.length === 0) {
      // CPU is idle
      const nextArrival = processes[pIndices[pIdx]].arrivalTime;
      timeline.push({ id: 'IDLE', start: currentTime, end: nextArrival });
      currentTime = nextArrival;
      
      // Load all processes arriving at this idle endpoint
      while (pIdx < n && processes[pIndices[pIdx]].arrivalTime <= currentTime) {
        readyQueue.push(pIndices[pIdx]);
        pIdx++;
      }
    }

    const currIdx = readyQueue.shift();
    const p = processes[currIdx];
    const execTime = Math.min(quantum, remainingTime[currIdx]);
    
    timeline.push({ id: p.id, start: currentTime, end: currentTime + execTime });
    
    // Add any processes arriving during execution
    const prevTime = currentTime;
    currentTime += execTime;
    remainingTime[currIdx] -= execTime;

    while (pIdx < n && processes[pIndices[pIdx]].arrivalTime <= currentTime) {
      readyQueue.push(pIndices[pIdx]);
      pIdx++;
    }

    if (remainingTime[currIdx] > 0) {
      readyQueue.push(currIdx);
    } else {
      results[currIdx].completionTime = currentTime;
    }
  }

  return {
    timeline,
    processes: calculateMetrics(results)
  };
}

// 5. Priority Scheduling - Non-Preemptive
export function priorityNonPreemptive(processes) {
  const n = processes.length;
  const completed = new Array(n).fill(false);
  const results = [];
  const timeline = [];
  let currentTime = 0;
  let completedCount = 0;

  while (completedCount < n) {
    let bestIndex = -1;
    let bestPriority = Infinity; // Lower number = higher priority

    for (let i = 0; i < n; i++) {
      if (!completed[i] && processes[i].arrivalTime <= currentTime) {
        if (processes[i].priority < bestPriority) {
          bestPriority = processes[i].priority;
          bestIndex = i;
        } else if (processes[i].priority === bestPriority) {
          // Tie-break by arrival time, then id
          if (processes[i].arrivalTime < processes[bestIndex].arrivalTime) {
            bestIndex = i;
          } else if (processes[i].arrivalTime === processes[bestIndex].arrivalTime) {
            if (processes[i].id.localeCompare(processes[bestIndex].id) < 0) {
              bestIndex = i;
            }
          }
        }
      }
    }

    if (bestIndex === -1) {
      // Idle
      let nextArrival = Infinity;
      for (let i = 0; i < n; i++) {
        if (!completed[i] && processes[i].arrivalTime < nextArrival) {
          nextArrival = processes[i].arrivalTime;
        }
      }
      timeline.push({ id: 'IDLE', start: currentTime, end: nextArrival });
      currentTime = nextArrival;
    } else {
      const p = processes[bestIndex];
      const start = currentTime;
      currentTime += p.burstTime;
      timeline.push({ id: p.id, start, end: currentTime });
      
      results.push({
        ...p,
        completionTime: currentTime
      });
      completed[bestIndex] = true;
      completedCount++;
    }
  }

  return {
    timeline,
    processes: calculateMetrics(results)
  };
}

// 6. Priority Scheduling - Preemptive
export function priorityPreemptive(processes) {
  const n = processes.length;
  const remainingTime = processes.map(p => p.burstTime);
  const results = new Array(n);
  const rawTimeline = [];
  let currentTime = 0;
  let completedCount = 0;

  for (let i = 0; i < n; i++) {
    results[i] = { ...processes[i] };
  }

  while (completedCount < n) {
    let bestIndex = -1;
    let bestPriority = Infinity;

    for (let i = 0; i < n; i++) {
      if (processes[i].arrivalTime <= currentTime && remainingTime[i] > 0) {
        if (processes[i].priority < bestPriority) {
          bestPriority = processes[i].priority;
          bestIndex = i;
        } else if (processes[i].priority === bestPriority) {
          // Tie-break by remaining time first, then arrival time, then id
          if (remainingTime[i] < remainingTime[bestIndex]) {
            bestIndex = i;
          } else if (remainingTime[i] === remainingTime[bestIndex]) {
            if (processes[i].arrivalTime < processes[bestIndex].arrivalTime) {
              bestIndex = i;
            } else if (processes[i].arrivalTime === processes[bestIndex].arrivalTime) {
              if (processes[i].id.localeCompare(processes[bestIndex].id) < 0) {
                bestIndex = i;
              }
            }
          }
        }
      }
    }

    if (bestIndex === -1) {
      // Idle
      let nextArrival = Infinity;
      for (let i = 0; i < n; i++) {
        if (remainingTime[i] > 0 && processes[i].arrivalTime < nextArrival) {
          nextArrival = processes[i].arrivalTime;
        }
      }
      if (nextArrival === Infinity) break;
      rawTimeline.push({ id: 'IDLE', start: currentTime, end: nextArrival });
      currentTime = nextArrival;
    } else {
      rawTimeline.push({ id: processes[bestIndex].id, start: currentTime, end: currentTime + 1 });
      remainingTime[bestIndex]--;
      
      if (remainingTime[bestIndex] === 0) {
        results[bestIndex].completionTime = currentTime + 1;
        completedCount++;
      }
      currentTime++;
    }
  }

  return {
    timeline: compressTimeline(rawTimeline),
    processes: calculateMetrics(results)
  };
}

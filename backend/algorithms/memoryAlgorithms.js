// Memory Allocation Algorithms

/**
 * Fixed Partitioning Memory Allocation (MFT)
 * Partitions are fixed in size and cannot be split.
 * If a process of size S is allocated to partition of size P,
 * the remaining P - S is internal fragmentation.
 */
export function simulateFixedMemory(partitions, processes, fitStrategy) {
  // Deep copy partitions to track allocation state
  const currentPartitions = partitions.map(p => ({
    ...p,
    allocatedProcess: null,
    isAllocated: false,
    internalFragmentation: 0
  }));

  const results = [];
  const unallocated = [];

  for (const process of processes) {
    let targetIdx = -1;

    if (fitStrategy === 'first-fit') {
      // Find the first free partition that can fit the process
      for (let i = 0; i < currentPartitions.length; i++) {
        if (!currentPartitions[i].isAllocated && currentPartitions[i].size >= process.size) {
          targetIdx = i;
          break;
        }
      }
    } else if (fitStrategy === 'best-fit') {
      // Find the free partition with minimum size that can fit the process
      let minSize = Infinity;
      for (let i = 0; i < currentPartitions.length; i++) {
        if (!currentPartitions[i].isAllocated && currentPartitions[i].size >= process.size) {
          if (currentPartitions[i].size < minSize) {
            minSize = currentPartitions[i].size;
            targetIdx = i;
          }
        }
      }
    } else if (fitStrategy === 'worst-fit') {
      // Find the free partition with maximum size that can fit the process
      let maxSize = -1;
      for (let i = 0; i < currentPartitions.length; i++) {
        if (!currentPartitions[i].isAllocated && currentPartitions[i].size >= process.size) {
          if (currentPartitions[i].size > maxSize) {
            maxSize = currentPartitions[i].size;
            targetIdx = i;
          }
        }
      }
    }

    if (targetIdx !== -1) {
      const part = currentPartitions[targetIdx];
      part.isAllocated = true;
      part.allocatedProcess = process.id;
      part.internalFragmentation = part.size - process.size;

      results.push({
        processId: process.id,
        processSize: process.size,
        allocated: true,
        partitionId: part.id,
        partitionSize: part.size,
        internalFragmentation: part.internalFragmentation
      });
    } else {
      results.push({
        processId: process.id,
        processSize: process.size,
        allocated: false,
        partitionId: null,
        partitionSize: null,
        internalFragmentation: 0
      });
      unallocated.push(process);
    }
  }

  // Calculate global statistics
  let totalInternalFragmentation = 0;
  for (const part of currentPartitions) {
    if (part.isAllocated) {
      totalInternalFragmentation += part.internalFragmentation;
    }
  }

  // External fragmentation = sum of free partitions that are too small for any unallocated process
  let totalExternalFragmentation = 0;
  if (unallocated.length > 0) {
    for (const part of currentPartitions) {
      if (!part.isAllocated) {
        // A free partition is external fragmentation if its size is less than 
        // the size of the unallocated processes we are trying to place.
        const canFitAnyUnallocated = unallocated.some(p => part.size >= p.size);
        if (!canFitAnyUnallocated) {
          totalExternalFragmentation += part.size;
        }
      }
    }
  }

  return {
    allocations: results,
    partitionsState: currentPartitions,
    stats: {
      internalFragmentation: totalInternalFragmentation,
      externalFragmentation: totalExternalFragmentation,
      allocatedCount: processes.length - unallocated.length,
      unallocatedCount: unallocated.length
    }
  };
}

/**
 * Dynamic Partitioning Memory Allocation (MVT)
 * Partitions are split dynamically when a process is allocated.
 * If a process of size S is allocated to partition of size P (where P > S),
 * the partition is split into an allocated partition of size S and a free partition of size P - S.
 */
export function simulateDynamicMemory(partitions, processes, fitStrategy) {
  // We represent the memory layout as an ordered list of blocks
  let blocks = partitions.map((p, idx) => ({
    id: `P-${idx + 1}`,
    startSize: p.size,
    size: p.size,
    isAllocated: false,
    allocatedProcess: null
  }));

  const results = [];
  const unallocated = [];

  for (const process of processes) {
    let targetIdx = -1;

    if (fitStrategy === 'first-fit') {
      for (let i = 0; i < blocks.length; i++) {
        if (!blocks[i].isAllocated && blocks[i].size >= process.size) {
          targetIdx = i;
          break;
        }
      }
    } else if (fitStrategy === 'best-fit') {
      let minSize = Infinity;
      for (let i = 0; i < blocks.length; i++) {
        if (!blocks[i].isAllocated && blocks[i].size >= process.size) {
          if (blocks[i].size < minSize) {
            minSize = blocks[i].size;
            targetIdx = i;
          }
        }
      }
    } else if (fitStrategy === 'worst-fit') {
      let maxSize = -1;
      for (let i = 0; i < blocks.length; i++) {
        if (!blocks[i].isAllocated && blocks[i].size >= process.size) {
          if (blocks[i].size > maxSize) {
            maxSize = blocks[i].size;
            targetIdx = i;
          }
        }
      }
    }

    if (targetIdx !== -1) {
      const block = blocks[targetIdx];
      const remainingSize = block.size - process.size;

      // Split the block if there is leftover space
      if (remainingSize > 0) {
        const newBlock = {
          id: `F-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          size: remainingSize,
          isAllocated: false,
          allocatedProcess: null
        };
        // Insert new free block after current block
        blocks.splice(targetIdx + 1, 0, newBlock);
      }

      // Update current block to represent the allocated process
      block.size = process.size;
      block.isAllocated = true;
      block.allocatedProcess = process.id;

      results.push({
        processId: process.id,
        processSize: process.size,
        allocated: true,
        partitionId: block.id,
        partitionSize: block.size,
        internalFragmentation: 0 // Dynamic partitioning has no internal fragmentation
      });
    } else {
      results.push({
        processId: process.id,
        processSize: process.size,
        allocated: false,
        partitionId: null,
        partitionSize: null,
        internalFragmentation: 0
      });
      unallocated.push(process);
    }
  }

  // In dynamic memory, there is no internal fragmentation
  let totalExternalFragmentation = 0;
  if (unallocated.length > 0) {
    for (const block of blocks) {
      if (!block.isAllocated) {
        // A free block is external fragmentation if it cannot fit any of the remaining unallocated processes
        const canFitAnyUnallocated = unallocated.some(p => block.size >= p.size);
        if (!canFitAnyUnallocated) {
          totalExternalFragmentation += block.size;
        }
      }
    }
  }

  return {
    allocations: results,
    partitionsState: blocks,
    stats: {
      internalFragmentation: 0,
      externalFragmentation: totalExternalFragmentation,
      allocatedCount: processes.length - unallocated.length,
      unallocatedCount: unallocated.length
    }
  };
}

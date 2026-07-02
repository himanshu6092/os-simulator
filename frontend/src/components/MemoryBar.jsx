import PropTypes from 'prop-types';

function MemoryBar({ partitionsState }) {
  if (!partitionsState || partitionsState.length === 0) {
    return <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>No memory layout available</p>;
  }

  // Calculate total memory size
  const totalMemory = partitionsState.reduce((sum, block) => sum + block.size, 0);

  return (
    <div className="memory-bar-wrapper">
      <div className="memory-bar">
        {partitionsState.map((block, idx) => {
          // If the block is allocated and has internal fragmentation (Fixed Partitioning)
          const hasFrag = block.isAllocated && block.internalFragmentation > 0;
          
          if (hasFrag) {
            const processSize = block.size - block.internalFragmentation;
            const processPercentage = (processSize / totalMemory) * 100;
            const fragPercentage = (block.internalFragmentation / totalMemory) * 100;

            return (
              <div key={block.id || idx} style={{ display: 'flex', width: `${(block.size / totalMemory) * 100}%` }}>
                {/* Allocated Portion */}
                <div 
                  className="memory-block allocated" 
                  style={{ width: `${(processSize / block.size) * 100}%`, borderRight: '1px solid rgba(255,255,255,0.1)' }}
                  title={`Partition ID: ${block.id}\nAllocated to: ${block.allocatedProcess}\nProcess Size: ${processSize} KB\nTotal Block Size: ${block.size} KB`}
                >
                  <span style={{ fontWeight: '600' }}>{block.allocatedProcess}</span>
                  <span style={{ fontSize: '0.65rem', opacity: 0.8 }}>{processSize} KB</span>
                </div>
                {/* Internal Fragmentation Portion */}
                <div 
                  className="memory-block" 
                  style={{ 
                    width: `${(block.internalFragmentation / block.size) * 100}%`, 
                    background: 'repeating-linear-gradient(45deg, #7f1d1d, #7f1d1d 5px, #450a0a 5px, #450a0a 10px)',
                    color: '#f87171'
                  }}
                  title={`Internal Fragmentation: ${block.internalFragmentation} KB`}
                >
                  <span style={{ fontSize: '0.7rem', fontWeight: 'bold' }}>Frag</span>
                  <span style={{ fontSize: '0.6rem' }}>{block.internalFragmentation} KB</span>
                </div>
              </div>
            );
          }

          // Dynamic partition or full block without fragmentation
          const percentageWidth = (block.size / totalMemory) * 100;
          return (
            <div
              key={block.id || idx}
              className={`memory-block ${block.isAllocated ? 'allocated' : 'free'}`}
              style={{ width: `${percentageWidth}%` }}
              title={
                block.isAllocated
                  ? `Allocated block: ${block.id}\nProcess: ${block.allocatedProcess}\nSize: ${block.size} KB`
                  : `Free partition: ${block.id || 'Free'}\nSize: ${block.size} KB`
              }
            >
              {block.isAllocated ? (
                <>
                  <span style={{ fontWeight: '600' }}>{block.allocatedProcess}</span>
                  <span style={{ fontSize: '0.65rem', opacity: 0.8 }}>{block.size} KB</span>
                </>
              ) : (
                <>
                  <span style={{ color: 'var(--text-dark)' }}>Free</span>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-dark)' }}>{block.size} KB</span>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

MemoryBar.propTypes = {
  partitionsState: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      size: PropTypes.number.isRequired,
      isAllocated: PropTypes.bool.isRequired,
      allocatedProcess: PropTypes.string,
      internalFragmentation: PropTypes.number,
    })
  ).isRequired,
};

export default MemoryBar;

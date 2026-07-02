import PropTypes from 'prop-types';

function GanttChart({ timeline }) {
  if (!timeline || timeline.length === 0) {
    return <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>No timeline data available</p>;
  }

  // Calculate total execution time
  const totalTime = timeline[timeline.length - 1].end;

  // Helper to map process ID to CSS color classes
  const getColorClass = (id) => {
    if (id === 'IDLE') return 'p-idle';
    const num = parseInt(id.replace(/\D/g, ''), 10);
    return isNaN(num) ? 'p-fallback' : `p-${num % 10}`;
  };

  return (
    <div className="gantt-chart-container">
      <div className="gantt-chart-timeline">
        {timeline.map((block, idx) => {
          const duration = block.end - block.start;
          const percentageWidth = (duration / totalTime) * 100;

          return (
            <div
              key={idx}
              className={`gantt-block ${getColorClass(block.id)}`}
              style={{ width: `${percentageWidth}%` }}
              title={`Process ${block.id}: Time ${block.start} - ${block.end}`}
            >
              <span style={{ fontWeight: '600' }}>{block.id}</span>
              <span className="gantt-block-time-start">{block.start}</span>
              {idx === timeline.length - 1 && (
                <span className="gantt-block-time-end">{block.end}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

GanttChart.propTypes = {
  timeline: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      start: PropTypes.number.isRequired,
      end: PropTypes.number.isRequired,
    })
  ).isRequired,
};

export default GanttChart;

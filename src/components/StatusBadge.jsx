const StatusBadge = ({ voting, getActualStatus, getDaysRemaining }) => {
  const actualStatus = getActualStatus(voting);
  const daysRemaining = getDaysRemaining(voting.endsAt);

  const statusConfig = {
    active: {
      bg: 'bg-gradient-to-r from-green-100 to-emerald-100',
      text: 'text-green-700',
      border: 'border border-green-200',
      dot: 'bg-green-500 animate-pulse',
      label: 'Active',
    },
    completed: {
      bg: 'bg-gradient-to-r from-gray-100 to-slate-100',
      text: 'text-gray-700',
      border: 'border border-gray-200',
      dot: 'bg-gray-400',
      label: 'Completed',
    },
    expired: {
      bg: 'bg-gradient-to-r from-red-100 to-orange-100',
      text: 'text-red-700',
      border: 'border border-red-200',
      dot: 'bg-red-500',
      label: 'Expired',
    },
  };

  const config = statusConfig[actualStatus] || statusConfig.completed;

  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.text} ${config.border}`}
    >
      <span className={`w-2 h-2 rounded-full mr-2 ${config.dot}`}></span>
      {config.label}
      {actualStatus === 'active' && daysRemaining > 0 && (
        <span className="ml-2">({daysRemaining}d left)</span>
      )}
    </span>
  );
};

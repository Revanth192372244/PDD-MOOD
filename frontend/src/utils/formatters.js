export function extractErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  const data = error?.response?.data;
  if (data?.error?.message) {
    if (Array.isArray(data.error.details) && data.error.details.length > 0) {
      const first = data.error.details[0];
      return `${first.field ? `${first.field}: ` : ''}${first.message}`;
    }
    return data.error.message;
  }
  if (typeof data?.detail === 'string') return data.detail;
  if (error?.message === 'Network Error') {
    return 'Unable to reach the server. Please verify the backend API is running.';
  }
  return error?.message || fallback;
}

export function getInitials(name) {
  if (!name) return 'SP';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function truncateText(text, maxLength = 140) {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trimEnd()}…`;
}

export function downloadJsonFile(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

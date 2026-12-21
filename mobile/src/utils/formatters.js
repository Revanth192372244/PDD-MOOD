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
  if (error?.message === 'Network Error' || error?.code === 'ECONNABORTED') {
    return 'Cannot reach the FastAPI backend. Check your Wi-Fi, server status, and API URL in settings.';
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

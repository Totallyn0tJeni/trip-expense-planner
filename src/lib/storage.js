// Trips are saved in the browser (localStorage), so nothing leaves the device.
const KEY = 'trip-planner:trips';

export function loadTrips() {
  try {
    const trips = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(trips) ? trips : [];
  } catch {
    return [];
  }
}

export function saveTrips(trips) {
  try {
    localStorage.setItem(KEY, JSON.stringify(trips));
  } catch {
    /* storage full or blocked: the app keeps working for this visit */
  }
}

export function exportTrip(trip) {
  const blob = new Blob([JSON.stringify(trip, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(trip.name || 'trip').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

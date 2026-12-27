// Departure cities. `airport` is the three-letter airport code that flight
// search sites expect in their web addresses.
export const DEPARTURE_CITIES = [
  { id: 'toronto', name: 'Toronto', country: 'Canada', airport: 'YYZ', lat: 43.68, lon: -79.63 },
  { id: 'montreal', name: 'Montreal', country: 'Canada', airport: 'YUL', lat: 45.47, lon: -73.74 },
  { id: 'ottawa', name: 'Ottawa', country: 'Canada', airport: 'YOW', lat: 45.32, lon: -75.67 },
  { id: 'vancouver', name: 'Vancouver', country: 'Canada', airport: 'YVR', lat: 49.19, lon: -123.18 },
  { id: 'calgary', name: 'Calgary', country: 'Canada', airport: 'YYC', lat: 51.13, lon: -114.01 },
  { id: 'edmonton', name: 'Edmonton', country: 'Canada', airport: 'YEG', lat: 53.31, lon: -113.58 },
  { id: 'winnipeg', name: 'Winnipeg', country: 'Canada', airport: 'YWG', lat: 49.91, lon: -97.24 },
  { id: 'halifax', name: 'Halifax', country: 'Canada', airport: 'YHZ', lat: 44.88, lon: -63.51 },
  { id: 'hamilton', name: 'Hamilton', country: 'Canada', airport: 'YHM', lat: 43.17, lon: -79.93 },
  { id: 'new-york', name: 'New York', country: 'United States', airport: 'JFK', lat: 40.64, lon: -73.78 },
  { id: 'chicago', name: 'Chicago', country: 'United States', airport: 'ORD', lat: 41.98, lon: -87.9 },
  { id: 'los-angeles', name: 'Los Angeles', country: 'United States', airport: 'LAX', lat: 33.94, lon: -118.41 },
  { id: 'london', name: 'London', country: 'United Kingdom', airport: 'LHR', lat: 51.47, lon: -0.45 },
];

export const INTERESTS = [
  { id: 'beach', label: 'Beaches', icon: '🏖️' },
  { id: 'culture', label: 'Art and culture', icon: '🎭' },
  { id: 'food', label: 'Food', icon: '🍜' },
  { id: 'history', label: 'History', icon: '🏛️' },
  { id: 'nature', label: 'Nature', icon: '🌲' },
  { id: 'adventure', label: 'Adventure', icon: '🧗' },
  { id: 'nightlife', label: 'Nightlife', icon: '🌙' },
  { id: 'shopping', label: 'Shopping', icon: '🛍️' },
  { id: 'relaxation', label: 'Relaxing', icon: '🧘' },
];

export const TRAVEL_STYLES = [
  { id: 'budget', label: 'Budget', note: 'Hostels, street food, transit' },
  { id: 'comfort', label: 'Comfortable', note: 'Mid-range hotels and restaurants' },
  { id: 'luxury', label: 'Luxury', note: 'Upscale hotels and fine dining' },
];

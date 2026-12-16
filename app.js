const STORE = { profile: 'a2b-profile', rides: 'a2b-rides' };

const PLACES = [
  { label: 'Downtown Toledo', lat: 41.6528, lng: -83.5379 },
  { label: 'Fifth Third Field', lat: 41.646, lng: -83.538 },
  { label: 'Franklin Park Mall', lat: 41.697, lng: -83.623 },
  { label: 'University of Toledo', lat: 41.657, lng: -83.614 },
  { label: 'ProMedica Toledo Hospital', lat: 41.678, lng: -83.577 },
  { label: 'Toledo Express (TOL)', lat: 41.587, lng: -83.805 },
  { label: 'Perrysburg', lat: 41.557, lng: -83.627 },
  { label: 'Findlay', lat: 41.044, lng: -83.649 },
  { label: 'Fremont', lat: 41.350, lng: -83.122 },
  { label: 'Tiffin', lat: 41.114, lng: -83.178 }
];

let map, pickupMarker, dropoffMarker;
let currentRide = null;

function load(key) {
  try { return JSON.parse(localStorage.getItem(key)) || null; } catch { return null; }
}
function save(key, data) { localStorage.setItem(key, JSON.stringify(data)); }

function initMap() {
  map = L.map('map').setView([41.6528, -83.5379], 11);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap &copy; CARTO'
  }).addTo(map);

  pickupMarker = L.marker([41.6528, -83.5379]).addTo(map).bindPopup('Pickup');
  dropoffMarker = L.marker([41.66, -83.55]).addTo(map).bindPopup('Dropoff');
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
  document.querySelector(`[data-screen="${id}"]`)?.classList.add('active');
}

function renderProfile() {
  const p = load(STORE.profile);
  if (p) {
    document.getElementById('profile-form').classList.add('hidden');
    document.getElementById('profile-info').classList.remove('hidden');
    document.getElementById('profile-name').textContent = p.name;
    document.getElementById('profile-phone').textContent = p.phone;
  }
}

function hopOn(e) {
  e.preventDefault();
  const name = document.getElementById('name').value.trim();
  const phone = document.getElementById('phone').value.trim();
  if (!name || !phone) return;
  save(STORE.profile, { name, phone });
  renderProfile();
  showScreen('book');
}

function calculateEstimate() {
  const base = 8.5;
  const dist = Math.random() * 12 + 3;
  const est = (base + dist * 1.8).toFixed(2);
  document.getElementById('estimate').textContent = `$${est}`;
  return est;
}

function placeRide(e) {
  e.preventDefault();
  const type = document.querySelector('.toggle button.active').dataset.type;
  const pickup = document.getElementById('pickup').value;
  const dropoff = document.getElementById('dropoff').value;
  const date = document.getElementById('date').value;
  const time = document.getElementById('time').value;
  if (!pickup || !dropoff) return alert('Enter pickup and dropoff');

  const est = calculateEstimate();
  const ride = {
    id: Date.now(),
    type,
    pickup,
    dropoff,
    scheduled: type === 'scheduled' ? `${date} ${time}` : null,
    estimate: est,
    status: type === 'instant' ? 'matching' : 'scheduled',
    created: new Date().toISOString()
  };

  const rides = load(STORE.rides) || [];
  rides.unshift(ride);
  save(STORE.rides, rides);

  if (type === 'instant') {
    currentRide = ride;
    simulateInstant(ride);
  }
  renderRides();
  showScreen('rides');
  alert(type === 'instant' ? 'Matching you with a nearby driver...' : 'Ride scheduled!');
}

function simulateInstant(ride) {
  const steps = ['matching', 'assigned', 'en route', 'arrived', 'in trip', 'completed'];
  let i = 0;
  const interval = setInterval(() => {
    i++;
    if (i >= steps.length) {
      clearInterval(interval);
      return;
    }
    ride.status = steps[i];
    const rides = load(STORE.rides) || [];
    const idx = rides.findIndex(r => r.id === ride.id);
    if (idx >= 0) rides[idx] = ride;
    save(STORE.rides, rides);
    renderRides();
  }, 4000);
}

function renderRides() {
  const rides = load(STORE.rides) || [];
  const el = document.getElementById('rides-list');
  if (!rides.length) {
    el.innerHTML = '<p class="muted">No rides yet. Hop on and place an order!</p>';
    return;
  }
  el.innerHTML = rides.map(r => `
    <div class="ride-item card">
      <div><strong>${r.pickup} → ${r.dropoff}</strong></div>
      <div style="font-size:0.85rem;color:var(--muted);margin:0.3rem 0">
        ${r.type === 'scheduled' ? 'Scheduled: ' + r.scheduled : 'Instant'} • ${r.estimate}
      </div>
      <span class="status">${r.status}</span>
    </div>
  `).join('');
}

function useCurrentLocation() {
  if (!navigator.geolocation) return alert('Geolocation not supported');
  navigator.geolocation.getCurrentPosition(pos => {
    const { latitude, longitude } = pos.coords;
    document.getElementById('pickup').value = `Current Location (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
    pickupMarker.setLatLng([latitude, longitude]);
    map.setView([latitude, longitude], 14);
  }, () => alert('Could not get location'));
}

document.addEventListener('DOMContentLoaded', () => {
  initMap();
  renderProfile();
  renderRides();

  document.querySelectorAll('nav button').forEach(btn => {
    btn.addEventListener('click', () => showScreen(btn.dataset.screen));
  });

  document.querySelectorAll('.toggle button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.toggle button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('scheduled-fields').classList.toggle('hidden', btn.dataset.type !== 'scheduled');
    });
  });

  document.getElementById('hop-form').addEventListener('submit', hopOn);
  document.getElementById('ride-form').addEventListener('submit', placeRide);
  document.getElementById('use-location').addEventListener('click', useCurrentLocation);

  // Pre-fill places datalist
  const list = document.getElementById('places');
  PLACES.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.label;
    list.appendChild(opt);
  });

  showScreen(load(STORE.profile) ? 'book' : 'home');
});

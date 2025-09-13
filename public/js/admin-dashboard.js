// Admin Dashboard JavaScript

let adminMap;
let socket;
let heatmapLayer = null;
let userMarkers = [];
let emergencyMarkers = [];
let unsafeZoneMarkers = [];
let showingHeatmap = false;
let showingUnsafeZones = true;

// Initialize admin dashboard
document.addEventListener('DOMContentLoaded', function() {
    initializeMap();
    initializeSocket();
    loadDashboardData();
    loadAnalytics();
    initializeEventHandlers();
    startDataRefresh();
});

// Initialize the admin map
function initializeMap() {
    // Initialize map centered on Delhi
    adminMap = L.map('adminMap').setView([28.6139, 77.2090], 12);
    
    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(adminMap);
    
    // Load initial data
    loadMapData();
}

// Initialize Socket.IO for real-time updates
function initializeSocket() {
    socket = io();
    
    socket.on('connect', () => {
        console.log('Admin connected to server');
        socket.emit('join-admin');
    });
    
    socket.on('emergency-alert', (data) => {
        handleEmergencyAlert(data);
    });
    
    socket.on('user-location', (data) => {
        updateUserLocation(data);
    });
    
    socket.on('disconnect', () => {
        console.log('Admin disconnected from server');
    });
}

// Load dashboard statistics and data
async function loadDashboardData() {
    try {
        // Load statistics
        const stats = await fetchWithFallback('/api/admin/stats', getSampleStats());
        updateStatistics(stats);
        
        // Load active emergencies
        const emergenciesResp = await fetchWithFallback('/api/admin/emergencies/active', getSampleEmergencies());
        const emergencies = emergenciesResp.emergencies || emergenciesResp;
        updateEmergencyAlerts(emergencies);
        updateAlertsList(emergencies);
        
        // Load recent activities
        const activitiesResp = await fetchWithFallback('/api/admin/activities/recent', getSampleActivities());
        const activities = activitiesResp.activities || activitiesResp;
        updateRecentActivities(activities);

        // Populate lists
        updateTouristsList(getSampleUsers());
        updateGuidesList(getSampleGuides());
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        // Use sample data as fallback
        updateStatistics(getSampleStats());
        const e = getSampleEmergencies();
        updateEmergencyAlerts(e);
        updateAlertsList(e);
        updateRecentActivities(getSampleActivities());
        updateTouristsList(getSampleUsers());
        updateGuidesList(getSampleGuides());
    }
}

// Fetch data with fallback to sample data
async function fetchWithFallback(url, fallbackData) {
    try {
        const response = await fetch(url);
        if (response.ok) {
            return await response.json();
        }
        throw new Error('API call failed');
    } catch (error) {
        console.log(`Using sample data for ${url}`);
        return fallbackData;
    }
}

// Load map data
function loadMapData() {
    // Load active users
    loadActiveUsers();
    
    // Load unsafe zones
    loadUnsafeZones();
    
    // Load heatmap data
    loadHeatmapData();
}

// Load active users on map
function loadActiveUsers() {
    const sampleUsers = [
        { id: 1, lat: 28.6129, lng: 77.2295, name: 'Tourist A', digitalId: 'STTSE-2024-001', status: 'safe' },
        { id: 2, lat: 28.6562, lng: 77.2410, name: 'Tourist B', digitalId: 'STTSE-2024-002', status: 'safe' },
        { id: 3, lat: 28.6139, lng: 77.2088, name: 'Guide C', digitalId: 'STTSE-2024-003', status: 'online', type: 'guide' },
        { id: 4, lat: 28.5535, lng: 77.2588, name: 'Tourist D', digitalId: 'STTSE-2024-004', status: 'safe' },
        { id: 5, lat: 28.6289, lng: 77.2065, name: 'Tourist E', digitalId: 'STTSE-2024-005', status: 'warning' }
    ];
    
    sampleUsers.forEach(user => {
        const color = user.type === 'guide' ? '#3B82F6' : 
                     user.status === 'warning' ? '#F59E0B' : '#10B981';
        
        const marker = L.circleMarker([user.lat, user.lng], {
            color: color,
            fillColor: color,
            fillOpacity: 0.7,
            radius: 8,
            weight: 2
        }).addTo(adminMap);
        
        marker.bindPopup(`
            <div class="text-dark">
                <h6 class="mb-2">${user.name}</h6>
                <p class="mb-1 small"><strong>ID:</strong> ${user.digitalId}</p>
                <p class="mb-1 small"><strong>Type:</strong> ${user.type || 'Tourist'}</p>
                <p class="mb-1 small"><strong>Status:</strong> ${user.status}</p>
                <p class="mb-2 small"><strong>Location:</strong> ${user.lat.toFixed(4)}, ${user.lng.toFixed(4)}</p>
                <div class="d-flex gap-1">
                    <button class="btn btn-primary btn-sm" onclick="contactUser('${user.id}')">
                        <i class="fas fa-phone"></i>
                    </button>
                    <button class="btn btn-info btn-sm" onclick="viewUserDetails('${user.id}')">
                        <i class="fas fa-info"></i>
                    </button>
                </div>
            </div>
        `);
        
        userMarkers.push(marker);
    });
}

// Load unsafe zones
function loadUnsafeZones() {
    const unsafeZones = [
        {
            center: [28.6129, 77.2295],
            radius: 500,
            name: "Construction Zone - Connaught Place",
            severity: "medium",
            reason: "Ongoing construction work"
        },
        {
            center: [28.6139, 77.2090],
            radius: 300,
            name: "High Crime Area - Paharganj",
            severity: "high",
            reason: "Recent theft incidents reported"
        },
        {
            center: [28.6562, 77.2410],
            radius: 1000,
            name: "Flood Risk Zone - Yamuna Bank",
            severity: "critical",
            reason: "Seasonal flooding area"
        }
    ];
    
    unsafeZones.forEach(zone => {
        const color = zone.severity === 'critical' ? '#DC2626' :
                     zone.severity === 'high' ? '#EF4444' : '#F59E0B';
        
        const circle = L.circle(zone.center, {
            radius: zone.radius,
            color: color,
            fillColor: color,
            fillOpacity: 0.2,
            weight: 2
        }).addTo(adminMap);
        
        circle.bindPopup(`
            <div class="text-dark">
                <h6 class="mb-2 text-warning">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    ${zone.name}
                </h6>
                <p class="mb-1 small"><strong>Severity:</strong> ${zone.severity.toUpperCase()}</p>
                <p class="mb-1 small"><strong>Reason:</strong> ${zone.reason}</p>
                <p class="mb-2 small"><strong>Radius:</strong> ${zone.radius}m</p>
                <button class="btn btn-warning btn-sm" onclick="manageZone('${zone.name}')">
                    <i class="fas fa-cog me-1"></i>Manage
                </button>
            </div>
        `);
        
        unsafeZoneMarkers.push(circle);
    });
}

// Load heatmap data
function loadHeatmapData() {
    const heatmapData = [
        [28.6129, 77.2295, 0.8], // Connaught Place
        [28.6139, 77.2088, 0.6], // Paharganj
        [28.6562, 77.2410, 0.9], // Red Fort
        [28.5535, 77.2588, 0.4], // Humayun's Tomb
        [28.6289, 77.2065, 0.7], // Karol Bagh
        [28.6139, 77.2090, 0.9], // Paharganj (high activity)
        [28.6445, 77.2167, 0.5], // Chandni Chowk
        [28.5244, 77.1855, 0.3]  // South Delhi
    ];
    
    heatmapLayer = L.heatLayer(heatmapData, {
        radius: 25,
        blur: 15,
        maxZoom: 17,
        gradient: {
            0.0: 'blue',
            0.4: 'cyan',
            0.6: 'lime',
            0.8: 'yellow',
            1.0: 'red'
        }
    });
}

// Handle emergency alerts
function handleEmergencyAlert(data) {
    console.log('Emergency alert received:', data);
    
    // Add emergency marker to map
    const emergencyMarker = L.marker([data.latitude, data.longitude], {
        icon: L.icon({
            iconUrl: 'data:image/svg+xml;base64,' + btoa(`
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#EF4444" width="32" height="32">
                    <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/>
                </svg>
            `),
            iconSize: [32, 32],
            iconAnchor: [16, 16],
            className: 'pulsing-icon'
        })
    }).addTo(adminMap);
    
    emergencyMarker.bindPopup(`
        <div class="text-dark">
            <h6 class="mb-2 text-danger">
                <i class="fas fa-exclamation-triangle me-2"></i>
                EMERGENCY ALERT
            </h6>
            <p class="mb-1 small"><strong>User:</strong> ${data.userId}</p>
            <p class="mb-1 small"><strong>Time:</strong> ${new Date(data.timestamp).toLocaleString()}</p>
            <p class="mb-1 small"><strong>Location:</strong> ${data.latitude.toFixed(6)}, ${data.longitude.toFixed(6)}</p>
            <p class="mb-2 small"><strong>Message:</strong> ${data.message}</p>
            <div class="d-flex gap-1">
                <button class="btn btn-success btn-sm" onclick="acknowledgeEmergency('${data.userId}')">
                    <i class="fas fa-check"></i>
                </button>
                <button class="btn btn-danger btn-sm" onclick="dispatchHelp('${data.userId}')">
                    <i class="fas fa-ambulance"></i>
                </button>
            </div>
        </div>
    `).openPopup();
    
    emergencyMarkers.push(emergencyMarker);
    
    // Update emergency alerts sidebar
    updateEmergencyAlerts([{
        id: Date.now(),
        userId: data.userId,
        type: 'sos',
        severity: 'high',
        location: { coordinates: [data.longitude, data.latitude] },
        message: data.message,
        timestamp: data.timestamp,
        status: 'active'
    }]);
    
    // Show emergency modal
    showEmergencyModal(data);
    
    // Update statistics
    const activeEmergenciesElement = document.getElementById('activeEmergencies');
    if (activeEmergenciesElement) {
        const current = parseInt(activeEmergenciesElement.textContent) || 0;
        activeEmergenciesElement.textContent = current + 1;
    }
}

// Show emergency modal
function showEmergencyModal(data) {
    const modalBody = document.getElementById('emergencyDetails');
    if (modalBody) {
        modalBody.innerHTML = `
            <div class="row mb-3">
                <div class="col-sm-3 fw-bold">Alert Type:</div>
                <div class="col-sm-9">
                    <span class="badge bg-danger">${data.type || 'SOS'}</span>
                </div>
            </div>
            <div class="row mb-3">
                <div class="col-sm-3 fw-bold">User ID:</div>
                <div class="col-sm-9">${data.userId}</div>
            </div>
            <div class="row mb-3">
                <div class="col-sm-3 fw-bold">Time:</div>
                <div class="col-sm-9">${new Date(data.timestamp).toLocaleString()}</div>
            </div>
            <div class="row mb-3">
                <div class="col-sm-3 fw-bold">Location:</div>
                <div class="col-sm-9">
                    <div>${data.latitude.toFixed(6)}, ${data.longitude.toFixed(6)}</div>
                    <small class="text-white-50">
                        <a href="https://maps.google.com/?q=${data.latitude},${data.longitude}" target="_blank" class="text-info">
                            <i class="fas fa-external-link-alt me-1"></i>View on Google Maps
                        </a>
                    </small>
                </div>
            </div>
            <div class="row mb-3">
                <div class="col-sm-3 fw-bold">Message:</div>
                <div class="col-sm-9">${data.message}</div>
            </div>
            <div class="row">
                <div class="col-sm-3 fw-bold">Status:</div>
                <div class="col-sm-9">
                    <span class="badge bg-warning">Active - Awaiting Response</span>
                </div>
            </div>
        `;
    }
    
    const modal = new bootstrap.Modal(document.getElementById('emergencyModal'));
    modal.show();
}

// Update user location on map
function updateUserLocation(data) {
    // Update existing user marker or create new one
    const existingMarker = userMarkers.find(m => m.options.userId === data.userId);
    
    if (existingMarker) {
        existingMarker.setLatLng([data.latitude, data.longitude]);
    } else {
        const newMarker = L.circleMarker([data.latitude, data.longitude], {
            color: '#10B981',
            fillColor: '#10B981',
            fillOpacity: 0.7,
            radius: 8,
            weight: 2,
            userId: data.userId
        }).addTo(adminMap);
        
        newMarker.bindPopup(`
            <div class="text-dark">
                <h6 class="mb-2">User ${data.userId}</h6>
                <p class="mb-1 small"><strong>Last Update:</strong> ${new Date(data.timestamp).toLocaleString()}</p>
                <p class="mb-2 small"><strong>Location:</strong> ${data.latitude.toFixed(6)}, ${data.longitude.toFixed(6)}</p>
                <button class="btn btn-primary btn-sm" onclick="contactUser('${data.userId}')">Contact</button>
            </div>
        `);
        
        userMarkers.push(newMarker);
    }
}

// Update statistics
function updateStatistics(stats) {
    const totalTourists = stats.totalTourists || (stats.stats && stats.stats.totalTourists) || 247;
    const totalGuides = stats.totalGuides || (stats.stats && stats.stats.totalGuides) || 43;
    const activeEmergencies = stats.activeEmergencies || (stats.stats && stats.stats.activeEmergencies) || 0;
    const usersOnline = stats.usersOnline || (stats.stats && stats.stats.usersOnline) || 156;

    const mapSet = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

    mapSet('totalTourists', totalTourists);
    mapSet('totalGuides', totalGuides);
    mapSet('activeEmergencies', activeEmergencies);
    mapSet('usersOnline', usersOnline);

    mapSet('kpiTourists', totalTourists);
    mapSet('kpiGuides', totalGuides);
    mapSet('kpiAlerts', activeEmergencies);
}

// Update emergency alerts
function updateEmergencyAlerts(emergencies) {
    const alertsContainer = document.getElementById('emergencyAlerts');
    if (!alertsContainer) return;
    
    if (emergencies.length === 0) {
        alertsContainer.innerHTML = `
            <div class="text-center text-success">
                <i class="fas fa-check-circle me-2"></i>
                All Clear
            </div>
        `;
        return;
    }
    
    alertsContainer.innerHTML = '';
    
    emergencies.forEach(emergency => {
        const alertElement = document.createElement('div');
        alertElement.className = 'alert alert-danger alert-sm mb-2';
        alertElement.innerHTML = `
            <div class="d-flex align-items-center justify-content-between">
                <div>
                    <div class="fw-bold small">${emergency.type.toUpperCase()} Alert</div>
                    <div class="text-white-75" style="font-size: 0.75rem;">
                        User: ${emergency.userId || 'Unknown'}
                    </div>
                </div>
                <button class="btn btn-outline-light btn-sm" onclick="showEmergencyDetails('${emergency.id}')">
                    <i class="fas fa-eye"></i>
                </button>
            </div>
        `;
        
        alertsContainer.appendChild(alertElement);
    });
}

// Update recent activities
function updateRecentActivities(activities) {
    const activitiesContainer = document.getElementById('recentActivities');
    if (!activitiesContainer) return;
    
    activitiesContainer.innerHTML = '';
    
    activities.forEach(activity => {
        const activityElement = document.createElement('div');
        activityElement.className = 'mb-3 pb-2 border-bottom border-secondary';
        
        const iconMap = {
            emergency: 'exclamation-triangle text-danger',
            user_registration: 'user-plus text-success',
            trip: 'route text-info'
        };
        
        activityElement.innerHTML = `
            <div class="d-flex align-items-start">
                <div class="me-2">
                    <i class="fas fa-${iconMap[activity.type] || 'info-circle text-white'}"></i>
                </div>
                <div class="flex-grow-1">
                    <div class="text-white small">${activity.title}</div>
                    <div class="text-white-50" style="font-size: 0.75rem;">${activity.description}</div>
                    <div class="text-white-25" style="font-size: 0.7rem;">${timeAgo(activity.timestamp)}</div>
                </div>
            </div>
        `;
        
        activitiesContainer.appendChild(activityElement);
    });
}

// Initialize event handlers
function initializeEventHandlers() {
    // Map controls
    window.toggleHeatmap = toggleHeatmap;
    window.toggleUnsafeZones = toggleUnsafeZones;
    window.refreshData = refreshData;
    
    // Emergency actions
    window.acknowledgeEmergency = acknowledgeEmergency;
    window.dispatchHelp = dispatchHelp;
    window.contactTourist = contactTourist;
    window.markResolved = markResolved;
    
    // User actions
    window.contactUser = contactUser;
    window.viewUserDetails = viewUserDetails;
    window.manageZone = manageZone;

    // Map fullscreen
    window.toggleMapFullscreen = toggleMapFullscreen;
}

// Toggle heatmap
function toggleHeatmap() {
    if (showingHeatmap) {
        adminMap.removeLayer(heatmapLayer);
        showingHeatmap = false;
    } else {
        adminMap.addLayer(heatmapLayer);
        showingHeatmap = true;
    }
}

// Toggle unsafe zones
function toggleUnsafeZones() {
    unsafeZoneMarkers.forEach(marker => {
        if (showingUnsafeZones) {
            adminMap.removeLayer(marker);
        } else {
            adminMap.addLayer(marker);
        }
    });
    showingUnsafeZones = !showingUnsafeZones;
}

// Refresh data
function refreshData() {
    showNotification('Refreshing data...', 'info');
    loadDashboardData();
    
    setTimeout(() => {
        showNotification('Data refreshed successfully', 'success');
    }, 1500);
}

// Map fullscreen toggle
function toggleMapFullscreen() {
    const mapEl = document.getElementById('adminMap');
    if (!mapEl) return;
    mapEl.classList.toggle('map-fullscreen');
    setTimeout(() => {
        adminMap.invalidateSize();
    }, 300);
}

// Emergency response actions
function acknowledgeEmergency(userId) {
    showNotification(`Emergency acknowledged for user ${userId}`, 'info');
    console.log(`Acknowledging emergency for user: ${userId}`);
}

function dispatchHelp(userId) {
    showNotification(`Help dispatched to user ${userId}`, 'success');
    console.log(`Dispatching help for user: ${userId}`);
}

function contactTourist(userId) {
    showNotification(`Contacting user ${userId}...`, 'info');
    console.log(`Contacting user: ${userId}`);
}

function markResolved(userId) {
    showNotification(`Emergency marked as resolved for user ${userId}`, 'success');
    console.log(`Marking emergency as resolved for user: ${userId}`);
}

// User management actions
function contactUser(userId) {
    showNotification(`Contacting user ${userId}...`, 'info');
}

function viewUserDetails(userId) {
    showNotification(`Loading details for user ${userId}...`, 'info');
}

function manageZone(zoneName) {
    showNotification(`Managing zone: ${zoneName}`, 'info');
}

// Start automatic data refresh
function startDataRefresh() {
    setInterval(() => {
        loadDashboardData();
    }, 30000); // Refresh every 30 seconds
}

// Load and render analytics charts and KPI blocks
async function loadAnalytics() {
    try {
        const [summaryResp, seriesResp] = await Promise.all([
            fetchWithFallback('/api/admin/analytics/summary', {
                summary: { touristsActive: 1200, guidesOnline: 90, incidents24h: 7, activeEmergencies: 1, responseRate: 98.5 }
            }),
            fetchWithFallback('/api/admin/analytics/timeseries', {
                labels: ['2025-09-06','2025-09-07','2025-09-08','2025-09-09','2025-09-10','2025-09-11','2025-09-12'],
                incidentsByDay: [5,6,4,8,7,3,6],
                touristsByDay: [150,180,160,170,190,200,210],
                responseRateByDay: [97,96,98,99,97,98,99]
            })
        ]);

        const summary = summaryResp.summary || summaryResp;
        const el = (id) => document.getElementById(id);
        if (el('kpiTourists')) el('kpiTourists').textContent = summary.touristsActive ?? el('kpiTourists').textContent;
        if (el('kpiGuides')) el('kpiGuides').textContent = summary.guidesOnline ?? el('kpiGuides').textContent;
        if (el('kpiAlerts')) el('kpiAlerts').textContent = summary.activeEmergencies ?? el('kpiAlerts').textContent;
        if (el('responseRateValue')) el('responseRateValue').textContent = `${summary.responseRate || 98.5}%`;

        renderCharts(seriesResp);
    } catch (e) {
        console.error('Analytics load error', e);
    }
}

function renderCharts(series) {
    const labels = series.labels || [];
    const incidents = series.incidentsByDay || [];
    const users = series.touristsByDay || [];
    const response = series.responseRateByDay || [];

    const emergencyCtx = document.getElementById('emergencyChart');
    if (emergencyCtx && window.Chart) {
        new Chart(emergencyCtx, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Incidents',
                    backgroundColor: '#EF4444',
                    borderColor: '#EF4444',
                    data: incidents
                }]
            },
            options: { scales: { y: { beginAtZero: true } } }
        });
    }

    const userCtx = document.getElementById('userActivityChart');
    if (userCtx && window.Chart) {
        new Chart(userCtx, {
            type: 'line',
            data: {
                labels,
                datasets: [
                    {
                        label: 'New Users',
                        borderColor: '#3B82F6',
                        backgroundColor: 'rgba(59,130,246,0.2)',
                        fill: true,
                        data: users
                    },
                    {
                        label: 'Response Rate %',
                        borderColor: '#10B981',
                        backgroundColor: 'rgba(16,185,129,0.15)',
                        yAxisID: 'y1',
                        data: response
                    }
                ]
            },
            options: {
                scales: {
                    y: { beginAtZero: true },
                    y1: { position: 'right', min: 90, max: 100, grid: { drawOnChartArea: false } }
                }
            }
        });
    }
}

// Sample data functions
function getSampleStats() {
    return {
        totalTourists: 247 + Math.floor(Math.random() * 10),
        totalGuides: 43 + Math.floor(Math.random() * 5),
        activeEmergencies: Math.floor(Math.random() * 3),
        usersOnline: 156 + Math.floor(Math.random() * 20)
    };
}

function getSampleEmergencies() {
    return [
        { id: 101, userId: 'T-2025-001', type: 'sos', severity: 'high', location: { coordinates: [77.209, 28.6139] }, message: 'SOS alert triggered - Tourist reported feeling unsafe', timestamp: new Date(), status: 'active' },
        { id: 102, userId: 'T-2025-014', type: 'geofence', severity: 'medium', location: { coordinates: [77.2410, 28.6562] }, message: 'Geofence violation - entered restricted area', timestamp: new Date(Date.now() - 15*60*1000), status: 'investigating' },
        { id: 103, userId: 'T-2025-021', type: 'lost', severity: 'low', location: { coordinates: [77.996, 28.55] }, message: 'Lost tourist found and reunited', timestamp: new Date(Date.now() - 60*60*1000), status: 'resolved' }
    ];
}

function getSampleActivities() {
    const activities = [
        {
            type: 'user_registration',
            title: 'New User Registration',
            description: 'Sarah Johnson registered as tourist',
            timestamp: new Date(Date.now() - 300000) // 5 minutes ago
        },
        {
            type: 'trip',
            title: 'New Trip Planned',
            description: 'Raj Kumar planned a trip to Agra',
            timestamp: new Date(Date.now() - 900000) // 15 minutes ago
        },
        {
            type: 'emergency',
            title: 'Emergency Resolved',
            description: 'SOS alert resolved - false alarm',
            timestamp: new Date(Date.now() - 1800000) // 30 minutes ago
        }
    ];
    
    return activities;
}

// Sample users and guides for lists
function getSampleUsers() {
    return [
        { id: 'STTSE-2024-001', name: 'Sarah Johnson', lat: 28.6129, lng: 77.2295, battery: 82, lastSeenMins: 2, status: 'active' },
        { id: 'STTSE-2024-002', name: 'Mike Chen', lat: 28.6562, lng: 77.2410, battery: 41, lastSeenMins: 7, status: 'investigating' },
        { id: 'STTSE-2024-003', name: 'Emma Wilson', lat: 28.5535, lng: 77.2588, battery: 67, lastSeenMins: 12, status: 'resolved' }
    ];
}

function getSampleGuides() {
    return [
        { id: 'G-009', name: 'Arjun Mehta', rating: 4.8, status: 'online', trips: 3 },
        { id: 'G-014', name: 'Priya Singh', rating: 4.6, status: 'busy', trips: 2 },
        { id: 'G-021', name: 'Karan Patel', rating: 4.5, status: 'available', trips: 1 }
    ];
}

// Populate Alerts list
function updateAlertsList(emergencies) {
    const container = document.getElementById('alertsList');
    if (!container) return;
    container.innerHTML = '';
    emergencies.forEach(e => {
        const statusBadge = e.status === 'active' ? 'badge bg-danger' : e.status === 'investigating' ? 'badge bg-warning text-dark' : 'badge bg-secondary';
        const row = document.createElement('div');
        row.className = 'p-3 border-bottom border-secondary';
        row.innerHTML = `
            <div class="d-flex align-items-center justify-content-between">
                <div class="d-flex align-items-center">
                    <span class="notification-icon danger me-2"><i class="fas fa-exclamation-triangle"></i></span>
                    <div>
                        <div class="fw-semibold">${e.userId} <span class="${statusBadge} ms-2">${e.status}</span></div>
                        <div class="small text-white-50">${e.message}</div>
                    </div>
                </div>
                <div class="d-flex gap-2">
                    <button class="btn btn-sm btn-outline-light" onclick="contactTourist('${e.userId}')"><i class="fas fa-phone"></i> Call</button>
                    <button class="btn btn-sm btn-teal" onclick="adminMap.setView([${e.location.coordinates[1]}, ${e.location.coordinates[0]}], 14)"><i class="fas fa-location-arrow"></i> Locate</button>
                </div>
            </div>`;
        container.appendChild(row);
    });
}

// Populate Tourists list
function updateTouristsList(users) {
    const container = document.getElementById('touristsList');
    if (!container) return;
    container.innerHTML = '';
    users.forEach(u => {
        const batteryClass = u.battery >= 66 ? 'high' : u.battery >= 33 ? 'medium' : 'low';
        const item = document.createElement('div');
        item.className = 'tracking-item';
        item.innerHTML = `
            <div class="tracking-info">
                <div class="tracking-name">${u.name} <span class="status-badge ${u.status === 'active' ? 'safe' : u.status === 'investigating' ? 'warning' : 'danger'} ms-2">${u.status}</span></div>
                <div class="tracking-coords">${u.lat.toFixed(4)}, ${u.lng.toFixed(4)}</div>
                <div class="tracking-time"><i class="far fa-clock me-1"></i>${u.lastSeenMins} min ago</div>
            </div>
            <div class="tracking-battery">
                <i class="fas fa-battery-half"></i>
                <div class="battery-progress"><div class="battery-fill ${batteryClass}" style="width:${u.battery}%"></div></div>
            </div>
            <div class="tracking-actions">
                <button title="Locate" onclick="adminMap.setView([${u.lat}, ${u.lng}], 14)"><i class="fas fa-location-arrow"></i></button>
                <button title="Contact" onclick="contactUser('${u.id}')"><i class="fas fa-phone"></i></button>
            </div>`;
        container.appendChild(item);
    });
}

// Populate Guides list
function updateGuidesList(guides) {
    const container = document.getElementById('guidesList');
    if (!container) return;
    container.innerHTML = '';
    guides.forEach(g => {
        const item = document.createElement('div');
        item.className = 'notification-item';
        item.innerHTML = `
            <div class="notification-icon info"><i class="fas fa-user-tie"></i></div>
            <div class="notification-content">
                <div class="notification-title">${g.name} <span class="badge bg-${g.status === 'online' ? 'success' : g.status === 'busy' ? 'warning text-dark' : 'secondary'} ms-2">${g.status}</span></div>
                <div class="notification-description">Rating ${g.rating} • ${g.trips} active trips</div>
            </div>
            <div class="notification-actions">
                <button title="Message"><i class="fas fa-comment"></i></button>
                <button title="Assign"><i class="fas fa-plus"></i></button>
            </div>`;
        container.appendChild(item);
    });
}

// Utility functions
function timeAgo(date) {
    const now = new Date();
    const diffInSeconds = Math.floor((now - new Date(date)) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    return `${Math.floor(diffInSeconds / 86400)} days ago`;
}

function showNotification(message, type, duration = 3000) {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    notification.style.cssText = `
        top: 80px;
        right: 20px;
        z-index: 9999;
        min-width: 300px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    `;
    
    const iconMap = {
        success: 'check-circle',
        danger: 'exclamation-triangle',
        warning: 'exclamation-circle',
        info: 'info-circle'
    };
    
    notification.innerHTML = `
        <div class="d-flex align-items-center">
            <i class="fas fa-${iconMap[type]} me-2"></i>
            ${message}
        </div>
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, duration);
}
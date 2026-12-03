// Schedule Logic

// State
let firebase;
let connected = false;
let busy = false;
let generation = 0;
let unsubscribe;
let status, retry, eventError;
let modalSession = 0;

// State
let currentDay = new Date().getDay(); // 0 = Sun
let currentView = 'day'; // 'day' or 'week'
let events = [];

const HOURS_IN_DAY = 24;
const PIXELS_PER_HOUR = 60; // Matches CSS

// DOM Elements
const scheduleSection = document.getElementById('schedule-section');
const eventsContainer = document.getElementById('events-container');
const timeColumn = document.querySelector('.time-column');

const dailyNav = document.getElementById('daily-nav');
const daysRow = document.getElementById('days-row');
const weeklyHeader = document.getElementById('weekly-header');

const viewDayBtn = document.getElementById('view-day-btn');
const viewWeekBtn = document.getElementById('view-week-btn');

const currentTimeDisplay = document.getElementById('current-time');
const currentDayName = document.getElementById('current-day-name');

const prevDayBtn = document.getElementById('prev-day');
const nextDayBtn = document.getElementById('next-day');
const currentTimeLine = document.getElementById('current-time-line');

// Modal Elements
const modal = document.getElementById('event-modal');
const addEventBtn = document.getElementById('add-event-btn');
const cancelEventBtn = document.getElementById('cancel-event-btn');
const saveEventBtn = document.getElementById('save-event-btn');
const deleteEventBtn = document.getElementById('delete-event-btn');
const eventForm = document.getElementById('event-form');

// Inputs
const titleInput = document.getElementById('event-title');
const dayInput = document.getElementById('event-day');
const startInput = document.getElementById('event-start');
const endInput = document.getElementById('event-end');
const idInput = document.getElementById('event-id');

// --- Initialization ---

export function initSchedule() {
    setupStatus();
    renderTimeColumn();
    renderDayNavigation();
    loadEvents(); 
    startClock();
    setupEventListeners();
    updateView(); // Initial Render
}

export function scrollToCurrentTime() {
    const now = new Date();
    const hours = now.getHours();
    // Use the time-slot element which is more reliable than calculating pixels manually
    // Find the slot for current hour
    const hourSlot = document.querySelector(`.time-slot[data-hour="${hours}"]`);
    
    if (hourSlot) {
        hourSlot.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
        // Fallback
        const scrollContainer = document.querySelector('.schedule-grid-wrapper');
        if (scrollContainer) {
            scrollContainer.scrollTop = hours * PIXELS_PER_HOUR - 100;
        }
    }
}

function renderTimeColumn() {
    timeColumn.innerHTML = '';
    // Clear grid lines from events container to avoid duplicates if re-rendered
    const oldLines = eventsContainer.querySelectorAll('.grid-line');
    oldLines.forEach(l => l.remove());

    for (let i = 0; i < HOURS_IN_DAY; i++) {
        const timeSlot = document.createElement('div');
        timeSlot.className = 'time-slot';
        timeSlot.setAttribute('data-hour', i); // For scrolling
        timeSlot.textContent = `${i.toString().padStart(2, '0')}:00`;
        timeSlot.style.top = `${i * PIXELS_PER_HOUR}px`;
        timeSlot.style.height = `${PIXELS_PER_HOUR}px`;
        // timeSlot.style.position = 'absolute'; // Now handled by CSS partly, but top needs JS
        timeColumn.appendChild(timeSlot);

        // Add grid line to events column
        const line = document.createElement('div');
        line.className = 'grid-line';
        line.style.top = `${i * PIXELS_PER_HOUR}px`;
        eventsContainer.appendChild(line);
    }
}

function renderDayNavigation() {
    daysRow.innerHTML = '';
    const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    
    days.forEach((day, index) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `day-tab ${index === currentDay ? 'active' : ''}`;
        btn.textContent = day;
        btn.setAttribute('aria-label', `Ver ${day}`);
        btn.setAttribute('aria-pressed', index === currentDay ? 'true' : 'false');
        btn.addEventListener('click', () => changeDay(index));
        daysRow.appendChild(btn);
    });
}

function setupEventListeners() {
    // Navigation
    prevDayBtn.addEventListener('click', () => {
        let newDay = currentDay - 1;
        if (newDay < 0) newDay = 6;
        changeDay(newDay);
    });

    nextDayBtn.addEventListener('click', () => {
        let newDay = currentDay + 1;
        if (newDay > 6) newDay = 0;
        changeDay(newDay);
    });

    // View Toggles
    viewDayBtn.addEventListener('click', () => switchView('day'));
    viewWeekBtn.addEventListener('click', () => switchView('week'));

    // Modal
    addEventBtn.addEventListener('click', () => openModal());
    cancelEventBtn.addEventListener('click', () => closeModal());
    deleteEventBtn.addEventListener('click', deleteCurrentEvent);
    
    eventForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveEvent();
    });
}

// --- Logic ---

function changeDay(index) {
    currentDay = index;
    // If we are in week view, changing day might just highlight column? 
    // For simplicity, stay in current view but update state.
    if (currentView === 'day') {
        updateView();
    }
    updateClock();
}

function switchView(view) {
    currentView = view;
    
    if (view === 'day') {
        viewDayBtn.classList.add('active');
        viewWeekBtn.classList.remove('active');
        dailyNav.classList.remove('hidden');
        weeklyHeader.classList.add('hidden');
        eventsContainer.classList.remove('week-view');
    } else {
        viewWeekBtn.classList.add('active');
        viewDayBtn.classList.remove('active');
        dailyNav.classList.add('hidden');
        weeklyHeader.classList.remove('hidden');
        eventsContainer.classList.add('week-view');
    }

    renderEvents();
    updateClock();
}

function updateView() {
    // Update Header Text (Day View Only)
    const daysFull = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    if (currentDayName) currentDayName.textContent = daysFull[currentDay];

    // Update Tabs
    const tabs = document.querySelectorAll('.day-tab');
    
    tabs.forEach((tab, idx) => {
        if (idx === currentDay) {
            tab.classList.add('active');
            tab.setAttribute('aria-pressed', 'true');
            
            // Auto-scroll logic: Center the active tab
            const scrollLeft = tab.offsetLeft - (daysRow.offsetWidth / 2) + (tab.offsetWidth / 2);
            daysRow.scrollTo({ left: scrollLeft, behavior: 'smooth' });
            
        } else {
            tab.classList.remove('active');
            tab.setAttribute('aria-pressed', 'false');
        }
    });

    // Weekend Styling (Day View Only)
    if (currentView === 'day') {
        if (currentDay === 0 || currentDay === 6) {
            eventsContainer.classList.add('is-weekend');
        } else {
            eventsContainer.classList.remove('is-weekend');
        }
    } else {
        eventsContainer.classList.remove('is-weekend'); // Week view has mixed days
    }

    renderEvents();
}

function renderEvents() {
    // Clear existing events (keep grid lines)
    const existingEvents = document.querySelectorAll('.event-card');
    existingEvents.forEach(el => el.remove());

    let eventsToRender = [];

    if (currentView === 'day') {
        // Filter for current day
        eventsToRender = events.filter(e => parseInt(e.day) === currentDay);
    } else {
        // Show all events
        eventsToRender = events;
    }

    eventsToRender.forEach(event => {
        const el = document.createElement('button');
        el.type = 'button';
        el.setAttribute('aria-label', `${event.title}, ${event.start} - ${event.end}`);
        el.className = `event-card event-${event.color || 'blue'}`;
        
        // Calculate Vertical Position
        const [startH, startM] = event.start.split(':').map(Number);
        const [endH, endM] = event.end.split(':').map(Number);
        const startMinutes = startH * 60 + startM;
        const duration = (endH * 60 + endM) - startMinutes;

        const top = (startMinutes / 60) * PIXELS_PER_HOUR;
        const height = (duration / 60) * PIXELS_PER_HOUR;

        el.style.top = `${top}px`;
        el.style.height = `${height}px`;

        // Calculate Horizontal Position
        if (currentView === 'day') {
            el.style.left = '5px';
            el.style.right = '5px';
            el.style.width = 'auto';
        } else {
            // Week View: Calculate width based on 7 columns
            const dayIndex = parseInt(event.day);
            const colWidth = 100 / 7;
            el.style.left = `${dayIndex * colWidth}%`;
            el.style.width = `${colWidth}%`;
            el.style.right = 'auto'; // Reset right property from CSS
            // Add margin inside the column
            el.style.borderLeft = '2px solid rgba(0,0,0,0.1)'; 
            // In week view, reduce padding/text size
            el.style.padding = '2px';
            el.style.fontSize = '0.6rem';
        }

        const title = document.createElement('span');
        title.className = 'event-title';
        title.textContent = currentView === 'day' ? event.title : event.title.split(' ')[0];
        if (currentView === 'week') {
            title.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%';
        }
        el.appendChild(title);
        if (currentView === 'day') {
            const time = document.createElement('span');
            time.className = 'event-time';
            time.textContent = `${event.start} - ${event.end}`;
            el.appendChild(time);
        }

        el.addEventListener('click', (e) => {
            e.stopPropagation();
            openModal(event);
        });

        eventsContainer.appendChild(el);
    });
}

// --- Data Management ---
const CACHE_KEY = 'refugio_schedule_cache';
const colors = ['blue', 'pink', 'green', 'orange', 'purple'];

function validEvent(event) {
    const time = value => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
    return event && typeof event.id === 'string' && event.id.length > 0 &&
        typeof event.title === 'string' && event.title.trim().length > 0 &&
        (typeof event.day === 'number' || /^[0-6]$/.test(event.day)) &&
        Number.isInteger(Number(event.day)) && Number(event.day) >= 0 && Number(event.day) <= 6 &&
        colors.includes(event.color) && time(event.start) && time(event.end) && event.start < event.end;
}

function setupStatus() {
    const header = document.querySelector('.schedule-header');
    status = document.getElementById('schedule-status') || document.createElement('span');
    status.id = 'schedule-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    if (!status.parentNode) header.appendChild(status);
    retry = document.getElementById('schedule-retry-btn') || document.createElement('button');
    retry.id = 'schedule-retry-btn';
    retry.type = 'button';
    retry.textContent = 'Reintentar conexión';
    if (!retry.parentNode) header.appendChild(retry);
    retry.addEventListener('click', connect);
    eventError = document.getElementById('event-error') || document.createElement('p');
    eventError.id = 'event-error';
    eventError.setAttribute('role', 'alert');
    if (!eventError.parentNode) eventForm.appendChild(eventError);
}

function setConnection(online, message, canRetry) {
    connected = online;
    status.textContent = message;
    retry.hidden = !canRetry;
    retry.disabled = busy;
    addEventBtn.disabled = !online || busy;
    saveEventBtn.disabled = !online || busy;
    deleteEventBtn.disabled = !online || busy;
}

function readCache() {
    for (const key of [CACHE_KEY, 'refugio_schedule']) {
        try {
            const value = localStorage.getItem(key);
            if (value === null) continue;
            const parsed = JSON.parse(value);
            if (Array.isArray(parsed)) return parsed.filter(validEvent);
        } catch (_) { /* Storage is optional. */ }
    }
    return [];
}

function cacheSnapshot(snapshot) {
    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot));
        return true;
    } catch (_) {
        return false;
    }
}

function loadEvents() {
    events = readCache();
    renderEvents();
    connect();
}

async function connect() {
    const attempt = ++generation;
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
    setConnection(false, 'Conectando. Datos guardados en modo de solo lectura.', false);
    try {
        firebase = await import('./firebase-config.js');
        if (attempt !== generation) return;
        if (!firebase.db) throw new Error('Database unavailable');
        const stop = firebase.onSnapshot(firebase.collection(firebase.db, 'events'), { includeMetadataChanges: true }, snapshot => {
            if (attempt !== generation) return;
            const incoming = [];
            snapshot.forEach(item => incoming.push({ ...item.data(), id: item.id }));
            const confirmed = snapshot.metadata?.fromCache === false && !snapshot.metadata.hasPendingWrites;
            if (!confirmed) {
                // An empty SDK cache must not hide our last server-confirmed snapshot.
                if (incoming.length) events = incoming.filter(validEvent);
                setConnection(false, 'Datos locales sin confirmar. Modo de solo lectura.', true);
                renderEvents();
                return;
            }
            events = incoming.filter(validEvent);
            const cacheOk = cacheSnapshot(incoming);
            const invalid = events.length !== incoming.length;
            setConnection(true, `${invalid ? 'Se omitieron actividades inválidas. ' : ''}${cacheOk ? 'Horario actualizado.' : 'Horario actualizado; no se pudo guardar una copia local.'}`, false);
            renderEvents();
        }, () => {
            if (attempt !== generation) return;
            setConnection(false, 'No se pudo cargar el horario. Datos guardados en modo de solo lectura.', true);
        });
        if (attempt === generation) unsubscribe = stop;
        else if (stop) stop();
    } catch (_) {
        if (attempt === generation) setConnection(false, 'No se pudo conectar. Datos guardados en modo de solo lectura.', true);
    }
}

function setBusy(value) {
    busy = value;
    addEventBtn.disabled = !connected || busy;
    saveEventBtn.disabled = !connected || busy;
    deleteEventBtn.disabled = !connected || busy;
    cancelEventBtn.disabled = busy;
    retry.disabled = busy;
    eventForm.setAttribute('aria-busy', String(busy));
}

async function saveEvent() {
    if (!connected || busy) return;
    const formData = {
        title: titleInput.value,
        day: Number(dayInput.value),
        start: startInput.value,
        end: endInput.value,
        color: document.querySelector('input[name="event-color"]:checked')?.value
    };
    if (!validEvent({ id: idInput.value || 'new', ...formData })) {
        eventError.textContent = 'Verifica la actividad y sus horarios.';
        return;
    }
    eventError.textContent = '';
    const session = modalSession;
    setBusy(true);
    try {
        if (idInput.value) await firebase.updateDoc(firebase.doc(firebase.db, 'events', idInput.value), formData);
        else await firebase.addDoc(firebase.collection(firebase.db, 'events'), formData);
        if (session === modalSession) closeModal();
    } catch (_) {
        if (session === modalSession) eventError.textContent = 'Error al guardar. Inténtalo nuevamente.';
        else status.textContent = 'Error al guardar la actividad anterior. La actividad actual no se modificó.';
    } finally { setBusy(false); }
}

async function deleteCurrentEvent() {
    const id = idInput.value;
    if (!connected || busy || !id || !confirm('¿Seguro que quieres eliminar esta actividad?')) return;
    eventError.textContent = '';
    const session = modalSession;
    setBusy(true);
    try {
        await firebase.deleteDoc(firebase.doc(firebase.db, 'events', id));
        if (session === modalSession) closeModal();
    } catch (_) {
        if (session === modalSession) eventError.textContent = 'Error al eliminar. Inténtalo nuevamente.';
        else status.textContent = 'Error al eliminar la actividad anterior. La actividad actual no se modificó.';
    } finally { setBusy(false); }
}

// --- Modal ---

function openModal(event = null) {
    modalSession++;
    eventError.textContent = '';
    if (event) {
        idInput.value = event.id;
        titleInput.value = event.title;
        dayInput.value = event.day;
        startInput.value = event.start;
        endInput.value = event.end;
        
        const radios = document.querySelectorAll('input[name="event-color"]');
        radios.forEach(r => {
            if (r.value === event.color) r.checked = true;
        });

        deleteEventBtn.classList.remove('hidden');
    } else {
        eventForm.reset();
        idInput.value = '';
        dayInput.value = currentView === 'day' ? currentDay : 0; // Default to Sunday if in week view, or current day
        
        const now = new Date();
        const nextHour = Math.min(now.getHours() + 1, 23);
        startInput.value = `${nextHour.toString().padStart(2,'0')}:00`;
        endInput.value = nextHour === 23 ? '23:59' : `${(nextHour + 1).toString().padStart(2,'0')}:00`;
        
        deleteEventBtn.classList.add('hidden');
    }
    
    modal.showModal();
}

function closeModal() {
    modal.close();
}

// --- Clock ---

function startClock() {
    setInterval(updateClock, 60000); // Every minute
    updateClock();
}

function updateClock() {
    const now = new Date();
    const hours = now.getHours();
    const mins = now.getMinutes();
    
    if(currentTimeDisplay) currentTimeDisplay.textContent = `${hours.toString().padStart(2,'0')}:${mins.toString().padStart(2,'0')}`;

    // Update Line Position
    const totalMinutes = hours * 60 + mins;
    const top = (totalMinutes / 60) * PIXELS_PER_HOUR;
    currentTimeLine.style.top = `${top}px`;

    // Show line logic
    const todayIndex = new Date().getDay();
    if (currentView === 'week') {
         currentTimeLine.style.display = 'block';
         // In week view, line should span full width? Yes, simple implementation
    } else {
        if (todayIndex === currentDay) {
            currentTimeLine.style.display = 'block';
        } else {
            currentTimeLine.style.display = 'none';
        }
    }
}

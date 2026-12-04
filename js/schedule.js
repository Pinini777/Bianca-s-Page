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
let currentView = 'day';
let calendar;
let events = [];

const calendarElement = document.getElementById('agenda-calendar');
const currentTimeDisplay = document.getElementById('current-time');
const currentDayName = document.getElementById('current-day-name');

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
    setupEventListeners();
    setupCalendar();
    loadEvents();
    startClock();
}

function setupCalendar() {
    if (!window.FullCalendar?.Calendar || document.getElementById('calendar-theme-script')?.dataset.failed === 'true') {
        const message = document.createElement('p');
        message.textContent = 'No se pudo cargar la agenda. Recargá la página para intentarlo de nuevo.';
        const reload = document.createElement('button');
        reload.type = 'button';
        reload.textContent = 'Recargar página';
        reload.addEventListener('click', () => location.reload());
        calendarElement.replaceChildren(message, reload);
        document.querySelectorAll('.agenda-toolbar button').forEach(button => { button.disabled = true; });
        return;
    }
    const initialView = matchMedia('(max-width: 700px)').matches ? 'timeGridDay' : 'timeGridWeek';
    calendarElement.dataset.view = initialView;
    calendar = new window.FullCalendar.Calendar(calendarElement, {
        themeSystem: 'monarch',
        initialView,
        headerToolbar: false,
        titleFormat: { year: 'numeric', month: 'short', day: 'numeric' },
        locale: 'es',
        firstDay: 0,
        allDaySlot: false,
        nowIndicator: true,
        nowIndicatorLineClass: 'agenda-now-line',
        height: 680,
        slotDuration: '00:30:00',
        slotMinHeight: 44,
        slotEventOverlap: false,
        slotHeaderInterval: '01:00',
        slotHeaderFormat: { hour: '2-digit', minute: '2-digit', hour12: false },
        eventTimeFormat: { hour: '2-digit', minute: '2-digit', hour12: false },
        eventMinHeight: 44,
        eventInteractive: false,
        noEventsText: 'No hay actividades para esta semana.',
        eventContent(info) {
            const record = info.event.extendedProps.record;
            const content = document.createElement('button');
            content.type = 'button';
            content.className = `agenda-event agenda-event-${record.color}`;
            content.setAttribute('aria-label', `${record.title}, ${record.start} - ${record.end}`);
            content.textContent = `${record.start}–${record.end} ${record.title}`;
            content.addEventListener('click', event => { event.stopPropagation(); openModal(record); });
            content.addEventListener('keydown', event => event.stopPropagation());
            return { domNodes: [content] };
        },
        eventDidMount(info) {
            info.el.classList.add('agenda-event-shell');
            info.el.style.setProperty('--fc-event-color', 'transparent');
            info.el.removeAttribute('tabindex');
            info.el.removeAttribute('role');
        },
        datesSet(info) {
            calendarElement.dataset.view = info.view.type;
            document.getElementById('agenda-range-title').textContent = info.view.title;
            document.querySelector('.agenda-calendar-viewport').tabIndex = info.view.type === 'timeGridWeek' ? 0 : -1;
            document.querySelectorAll('[data-agenda-view]').forEach(button => {
                const selected = button.dataset.agendaView === info.view.type;
                button.setAttribute('aria-selected', String(selected));
                button.tabIndex = selected ? 0 : -1;
            });
            currentView = info.view.type === 'timeGridDay' ? 'day' : 'week';
            // A local date string avoids converting a weekday through UTC.
            const date = new Date(info.startStr.slice(0, 10) + 'T12:00:00');
            if (currentView === 'day' && !Number.isNaN(date.getTime())) currentDay = date.getDay();
        }
    });
}

export function scrollToCurrentTime() {
    if (!calendar) return;
    calendar.render();
    const now = new Date();
    calendar.scrollToTime(`${String(now.getHours()).padStart(2, '0')}:00:00`);
}

function setupEventListeners() {
    for (const [id, method] of [['agenda-prev-btn', 'prev'], ['agenda-next-btn', 'next'], ['agenda-today-btn', 'today']]) {
        document.getElementById(id).addEventListener('click', () => calendar?.[method]());
    }
    const views = [...document.querySelectorAll('[data-agenda-view]')];
    views.forEach((button, index) => {
        button.addEventListener('click', () => {
            if (!calendar) return;
            calendarElement.dataset.view = button.dataset.agendaView;
            calendar.changeView(button.dataset.agendaView);
        });
        button.addEventListener('keydown', event => {
            const key = event.key;
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;
            event.preventDefault();
            const next = key === 'Home' ? 0 : key === 'End' ? views.length - 1 : (index + (key === 'ArrowRight' ? 1 : -1) + views.length) % views.length;
            views[next].focus();
            views[next].click();
        });
    });
    addEventBtn.addEventListener('click', () => openModal());
    cancelEventBtn.addEventListener('click', closeModal);
    deleteEventBtn.addEventListener('click', deleteCurrentEvent);
    eventForm.addEventListener('submit', e => { e.preventDefault(); saveEvent(); });
}

function renderEvents() {
    if (!calendar) return;
    calendar.removeAllEvents();
    events.forEach(record => calendar.addEvent({
        id: record.id,
        title: record.title,
        daysOfWeek: [Number(record.day)],
        startTime: record.start,
        endTime: record.end,
        extendedProps: { record }
    }));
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
        dayInput.value = currentDay;
        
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

    if (currentDayName) currentDayName.textContent = now.toLocaleDateString('es-AR', { weekday: 'long' });
}

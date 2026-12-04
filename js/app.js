import { emotions } from './data.js';
import { initSchedule, scrollToCurrentTime } from './schedule.js';
import { initPhotoDeck } from './photo-deck.js';
import { updateVerseArt } from './verse-art.js';

const sections = {
    welcome: document.getElementById('welcome-section'),
    emotions: document.getElementById('emotions-section'),
    schedule: document.getElementById('schedule-section'),
    verse: document.getElementById('verse-section')
};
const emotionsGrid = document.getElementById('emotions-grid');
const verseText = document.getElementById('verse-text');
const verseReference = document.getElementById('verse-reference');
const lastVerse = new Map();
let currentEmotion = null;
let currentView = 'welcome';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let verseAnimations = [];

function cancelVerseAnimations() {
    verseAnimations.forEach(animation => animation.cancel());
    verseAnimations = [];
}

reducedMotion.addEventListener('change', event => {
    if (event.matches) cancelVerseAnimations();
});

function animateVerseChange() {
    cancelVerseAnimations();
    if (reducedMotion.matches || currentView !== 'verse') return;
    for (const element of document.querySelectorAll('.verse-content, .verse-art img')) {
        verseAnimations.push(element.animate(
            [{ opacity: 0.65, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }],
            { duration: 300, easing: 'ease-out' }
        ));
    }
}

function switchSection(view, historyMode = 'push') {
    if (!sections[view]) view = 'welcome';
    if (view === 'verse' && !currentEmotion) view = 'emotions';
    currentView = view;
    for (const [name, section] of Object.entries(sections)) {
        const active = name === view;
        section.classList.toggle('hidden', !active);
        section.classList.toggle('active', active);
    }
    for (const link of document.querySelectorAll('.site-header nav a')) {
        if (link.hash === `#${view === 'verse' ? 'emotions' : view}`) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
    }
    if (historyMode !== 'none') {
        history[historyMode === 'replace' ? 'replaceState' : 'pushState'](null, '', `#${view}`);
    } else if (location.hash !== `#${view}`) {
        history.replaceState(null, '', `#${view}`);
    }
    sections[view].focus({ preventScroll: true });
    window.scrollTo(0, 0);
    if (view === 'schedule') scrollToCurrentTime();
}

function renderEmotions() {
    emotionsGrid.replaceChildren();
    emotions.forEach(emotion => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'emotion-card';
        const icon = document.createElement('span');
        icon.className = 'emotion-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = emotion.icon;
        const label = document.createElement('span');
        label.className = 'emotion-label';
        label.textContent = emotion.label;
        card.append(icon, label);
        card.addEventListener('click', () => {
            currentEmotion = emotion;
            document.getElementById('verse-emotion').textContent = `${emotion.icon} ${emotion.label}`;
            showRandomVerse(emotion);
            switchSection('verse');
        });
        emotionsGrid.appendChild(card);
    });
}

function showRandomVerse(emotion) {
    const { verses, id } = emotion;
    let index = Math.floor(Math.random() * verses.length);
    if (verses.length > 1 && index === lastVerse.get(id)) index = (index + 1) % verses.length;
    lastVerse.set(id, index);
    verseText.textContent = `"${verses[index].text}"`;
    verseReference.textContent = verses[index].reference;
    updateVerseArt(verses[index].reference);
    animateVerseChange();
    verseText.style.opacity = '1';
    verseReference.style.opacity = '1';
}

document.getElementById('start-btn').addEventListener('click', () => switchSection('emotions'));
document.getElementById('back-btn').addEventListener('click', () => switchSection('emotions'));
document.getElementById('new-verse-btn').addEventListener('click', () => {
    if (currentView === 'verse' && currentEmotion) showRandomVerse(currentEmotion);
});
document.getElementById('open-schedule-btn').addEventListener('click', () => switchSection('schedule'));
document.getElementById('schedule-back-btn').addEventListener('click', () => switchSection('emotions'));
for (const id of ['home-btn-verse', 'home-btn-schedule']) {
    document.getElementById(id).addEventListener('click', () => {
        currentEmotion = null;
        switchSection('welcome');
    });
}
window.addEventListener('popstate', () => switchSection(location.hash.slice(1) || 'welcome', 'none'));
window.addEventListener('hashchange', () => {
    const target = location.hash.slice(1) || 'welcome';
    if (target !== currentView) switchSection(target, 'none');
});

renderEmotions();
initPhotoDeck();
initSchedule();
switchSection(location.hash.slice(1) || 'welcome', 'replace');

import { memories } from './memories.js';

const illustration = { src: 'assets/illustrations/couple-light-beard-v2.png', alt: 'Ilustración de una pareja y un pájaro' };

export function initPhotoDeck() {
    const host = document.querySelector('#photo-deck');
    if (!host || host.dataset.initialized === 'true') return;
    host.dataset.initialized = 'true';
    host.classList.add('photo-deck');

    const cards = [illustration, ...memories];
    const stack = document.createElement('div');
    stack.className = 'photo-deck__stack';
    const previews = Array.from({ length: Math.min(2, memories.length) }, () => {
        const preview = document.createElement('div');
        preview.className = 'photo-deck__preview';
        preview.setAttribute('aria-hidden', 'true');
        return preview;
    });
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'memory-card';
    button.setAttribute('aria-label', 'Ver el siguiente recuerdo');
    const image = document.createElement('img');
    image.src = illustration.src;
    image.alt = illustration.alt;
    const caption = document.createElement('span');
    caption.className = 'memory-card__caption';
    caption.textContent = 'Tocá la carta para ver nuestros recuerdos';
    button.append(image, caption);
    const status = document.createElement('p');
    status.className = 'photo-deck__status';
    status.setAttribute('aria-live', 'polite');
    stack.append(...previews, button);
    host.replaceChildren(stack, status);

    let index = 0;
    let requested = 0;
    let revision = 0;
    let nextImage;
    let nextIndex = -1;
    let animation;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) animation?.cancel(); });

    function preload(i) {
        if (i === nextIndex) return nextImage;
        const candidate = new Image();
        candidate.src = cards[i].src;
        nextIndex = i;
        nextImage = candidate;
        return candidate;
    }
    function show(i, message) {
        index = i;
        image.src = cards[i].src;
        image.alt = cards[i].alt;
        previews.forEach((preview, offset) => {
            preview.style.backgroundImage = `url("${cards[(i + offset + 1) % cards.length].src}")`;
        });
        status.textContent = message || (i === 0 ? 'Ilustración inicial' : `Recuerdo ${i} de ${memories.length}`);
        preload((i + 1) % cards.length);
    }
    function resetDeck(message) {
        animation?.cancel();
        revision++;
        requested = 0;
        show(0, message);
    }
    button.addEventListener('click', async () => {
        animation?.cancel();
        const target = (requested + 1) % cards.length;
        requested = target;
        const currentRevision = ++revision;
        const candidate = preload(target);
        let timer;
        try {
            await Promise.race([
                candidate.decode(),
                new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Image timed out')), 6000); })
            ]);
            if (currentRevision !== revision) return;
            show(target);
            if (!reducedMotion.matches && button.animate) {
                animation = button.animate([{ transform: 'perspective(800px) rotateY(-18deg) translateX(10px) rotate(-3deg)', opacity: 0.75 }, { transform: 'rotate(-2deg)', opacity: 1 }], { duration: 240, easing: 'ease-out' });
            }
        } catch {
            if (currentRevision === revision) resetDeck('No se pudo cargar el recuerdo. Volviste a la ilustración.');
        } finally {
            clearTimeout(timer);
        }
    });
    show(0);
}

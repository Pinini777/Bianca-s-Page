const art = document.getElementById('verse-art');
const illustration = document.getElementById('verse-illustration');
let index = 0;

illustration.addEventListener('error', () => { art.hidden = true; });

export function updateVerseArt() {
    index = index % 4 + 1;
    art.hidden = false;
    illustration.src = `assets/illustrations/devotional/jesus-companions-0${index}.png`;
}

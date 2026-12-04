const art = document.getElementById('verse-art');
const illustration = document.getElementById('verse-illustration');
const descriptions = [
    'Jesús abraza a un labrador con alitas y una catita descansa en su hombro',
    'Jesús acaricia a un labrador con alitas mientras una catita se posa en su mano',
    'Jesús camina con un labrador con alitas y una catita vuela a su lado',
    'Jesús acaricia a un labrador con alitas junto a una catita',
    'Jesús sonríe con los brazos abiertos',
    'Jesús sonríe con las manos sobre el corazón',
    'Jesús abraza a un labrador con alitas',
    'Jesús camina junto a un labrador con alitas',
    'Jesús sostiene una catita argentina en su mano',
    'Jesús sonríe a una catita argentina sobre su hombro',
    'Jesús comparte un momento alegre con una catita y un labrador con alitas'
];
let index = 0;

illustration.addEventListener('error', () => { art.hidden = true; });

export function updateVerseArt() {
    const number = String(index + 1).padStart(2, '0');
    illustration.alt = descriptions[index];
    illustration.src = `assets/illustrations/devotional/jesus-companions-${number}.png`;
    art.hidden = false;
    index = (index + 1) % descriptions.length;
}

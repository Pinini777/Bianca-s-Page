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
    'Jesús comparte un momento alegre con una catita y un labrador con alitas',
    'Jesús sonríe y extiende una mano para dar la bienvenida',
    'Jesús sonríe con los brazos sobre el corazón',
    'Jesús sostiene la patita de un labrador con alitas',
    'Jesús sonríe a una catita argentina posada en su mano',
    'Jesús descansa junto a una catita y un labrador con alitas',
    'Jesús sentado extiende una mano con una sonrisa',
    'Jesús sonríe con las manos sobre el corazón',
    'Jesús acaricia a un labrador con alitas junto a su oreja',
    'Jesús sonríe a una catita argentina sobre su mano',
    'Jesús comparte un momento alegre con una catita y un labrador con alitas'
];

// Keep existing verse assignments stable when adding new illustrations.
const featuredReferences = {
    'Salmos 4:8': 16,
    'Isaías 40:29': 17,
    'Salmos 23:2': 18,
    'Salmos 91:4': 19,
    'Mateo 11:28': 20
};

illustration.addEventListener('error', () => { art.hidden = true; });

export function updateVerseArt(reference) {
    let hash = 2166136261;
    for (const character of reference) {
        hash = Math.imul(hash ^ character.codePointAt(0), 16777619);
    }
    const index = Object.hasOwn(featuredReferences, reference)
        ? featuredReferences[reference]
        : (hash >>> 0) % 16;
    const number = String(index + 1).padStart(2, '0');
    illustration.alt = descriptions[index];
    illustration.src = `assets/illustrations/devotional/jesus-companions-${number}.png`;
    art.hidden = false;
}

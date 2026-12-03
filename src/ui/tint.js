// 「색 아이콘」 (5.1): things you own or count get a soft colour inside their line drawing — the frame of the screen
// (buttons, menus, pins) stays plain line. One colour per thing, the same one its pixel picture has, so the small line
// icon and the big pixel one read as one set. [fill, ink]: the pastel inside and the darker line.
const C = {
    gold: ['#ffe08a', '#b07d12'], coin: ['#ffd76a', '#a8740c'], red: ['#ffa3a3', '#d63c3c'], pink: ['#ffb3c6', '#d6336c'], orange: ['#ffcc99', '#c8681a'],
    bread: ['#f7d39c', '#b06a1e'], brown: ['#e6c7a3', '#8a5a2b'], green: ['#b9e7a5', '#3f8f2f'], mint: ['#b5ecd9', '#21907a'], sky: ['#b3dcff', '#1f74c4'],
    blue: ['#a9c8ff', '#2f5fc4'], purple: ['#d7c2ff', '#7048e8'], lilac: ['#ecd2ff', '#9a46c9'], gray: ['#e1e6ec', '#5c6b7a'], steel: ['#d3dce6', '#4a5a6c'],
    paper: ['#fbefd0', '#9c7a34'], cream: ['#fff3d6', '#9a7b45'], white: ['#ffffff', '#5b5b7a'], dark: ['#c9ccd6', '#3d4252'], water: ['#bfe6ff', '#1b84c7'],
};
const BY = {
    gold: 'key crown trophy medal bell hourglass lamp alarm-clock clock watch whistle ticket certificate',
    coin: 'coins banknote wallet',
    red: 'apple cherry bomb fuel fire-extinguisher drum ribbon cigarette',
    pink: 'heart gift balloon candy lollipop party-popper perfume-bottle',
    orange: 'carrot citrus pizza hamburger drumstick ham beef shrimp basketball',
    bread: 'croissant cookie cake-slice donut sandwich popcorn dessert',
    brown: 'coffee bean nut backpack briefcase luggage handbag paper-bag box package archive amphora guitar sport-shoe footprints anvil',
    green: 'sprout leaf clover salad grape wheat bottle-wine',
    mint: 'soap-dispenser-droplet toothbrush spray-can pill bandage briefcase-medical stethoscope',
    sky: 'shield glass-water milk cup-soda umbrella snowflake martini',
    blue: 'book notebook id-card credit-card gamepad-2 laptop tablet smartphone tv usb disc-3 cassette-tape',
    purple: 'flask-conical wand-sparkles gem sparkles venetian-mask playing-cards dices puzzle',
    lilac: 'flower-2 spool mirror-round shell origami',
    gray: 'sword swords pocket-knife scissors axe pickaxe shovel hammer wrench drill toolbox magnet link lock cable plug battery',
    steel: 'camera binoculars telescope headphones mic radio piano dumbbell bow-arrow crosshair fishing-rod',
    paper: 'scroll map file-text newspaper receipt sticky-note mail clipboard stamp image pen pencil ruler brush palette',
    cream: 'egg bone skull ghost tent feather paw-print rabbit',
    white: 'dice-5 volleyball',
    dark: 'hat-glasses glasses compass hard-hat chef-hat',
    water: 'droplet fish bath thermometer syringe',
};
export const TINT = {};
for (const [c, names] of Object.entries(BY)) for (const n of names.split(' ')) TINT[n] = C[c];
TINT.soup = TINT['cooking-pot'] = TINT['bowl-chopsticks'] = TINT.utensils = C.orange;
TINT.beer = TINT.popsicle = TINT.banana = C.gold;
TINT.bed = TINT.shirt = C.sky;
TINT.mountain = TINT.motorbike = TINT.car = C.steel;
// gauges next to their bar (❤️ 체력 · ⚡ 기운 · 🌙 졸림 …)
TINT.zap = C.gold; TINT.moon = C.purple; TINT.brain = C.pink; TINT.smile = C.gold; TINT.sun = C.orange; TINT.activity = C.red; TINT.star = C.gold;
TINT.flame = C.orange; TINT.flashlight = C.gold; TINT.trash = C.gray; TINT.book_open = C.blue; TINT['book-open'] = C.blue;
// any other thing: a warm neutral, so an unknown name still sits with the rest
export const PLAIN = C.cream;
export const tintOf = (name) => TINT[name] ?? null;

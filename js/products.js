// ======بيانات المنتجات :: start======
// كل العطور بمكان واحد، وبتستخدمها كل الصفحات (المتجر، المنتج، السلة)
var products = [
    { id: 'oud-noir',      name: 'Oud Noir',      family: 'woody',    gender: 'unisex', price: 120, old: null, rating: 4.9, reviews: 214, img: 'image/bottle-noir.svg',         badge: 'Best seller', notes: ['Oud', 'Amber', 'Vanilla'],         date: 3 },
    { id: 'rose-velvet',   name: 'Rose Velvet',   family: 'floral',   gender: 'her',    price: 95,  old: null, rating: 4.8, reviews: 168, img: 'image/bottle-rose.svg',         badge: null,          notes: ['Rose', 'Peony', 'Musk'],           date: 5 },
    { id: 'amber-dusk',    name: 'Amber Dusk',    family: 'oriental', gender: 'her',    price: 110, old: 135,  rating: 4.9, reviews: 302, img: 'image/bottle-amber.svg',        badge: '-20%',        notes: ['Amber', 'Saffron', 'Tonka'],       date: 2 },
    { id: 'fig-breeze',    name: 'Fig Breeze',    family: 'fresh',    gender: 'him',    price: 85,  old: null, rating: 4.7, reviews: 96,  img: 'image/bottle-fresh.svg',        badge: 'New',         notes: ['Fig', 'Bergamot', 'Green tea'],    date: 12 },
    { id: 'vanilla-silk',  name: 'Vanilla Silk',  family: 'oriental', gender: 'her',    price: 98,  old: null, rating: 4.8, reviews: 141, img: 'image/bottle-vanilla.svg',      badge: null,          notes: ['Vanilla', 'Sandalwood', 'Musk'],   date: 7 },
    { id: 'cedar-smoke',   name: 'Cedar Smoke',   family: 'woody',    gender: 'him',    price: 115, old: null, rating: 4.6, reviews: 88,  img: 'image/bottle-cedar.svg',        badge: null,          notes: ['Cedar', 'Vetiver', 'Leather'],     date: 6 },
    { id: 'white-musk',    name: 'White Musk',    family: 'fresh',    gender: 'unisex', price: 80,  old: null, rating: 4.7, reviews: 203, img: 'image/bottle-musk.svg',         badge: null,          notes: ['Musk', 'Lily', 'Cotton'],          date: 4 },
    { id: 'lavender-mist', name: 'Lavender Mist', family: 'floral',   gender: 'unisex', price: 90,  old: null, rating: 4.5, reviews: 64,  img: 'image/bottle-lavender.svg',     badge: 'New',         notes: ['Lavender', 'Iris', 'Tonka'],       date: 11 },
    { id: 'citrus-bloom',  name: 'Citrus Bloom',  family: 'fresh',    gender: 'her',    price: 75,  old: 90,   rating: 4.6, reviews: 120, img: 'image/bottle-citrus.svg',       badge: '-15%',        notes: ['Lemon', 'Neroli', 'Orange blossom'], date: 8 },
    { id: 'royal-oud',     name: 'Royal Oud',     family: 'woody',    gender: 'him',    price: 140, old: null, rating: 4.9, reviews: 176, img: 'image/bottle-noir-round.svg',   badge: 'Best seller', notes: ['Oud', 'Rose', 'Patchouli'],        date: 1 },
    { id: 'saffron-rose',  name: 'Saffron Rose',  family: 'oriental', gender: 'unisex', price: 125, old: null, rating: 4.8, reviews: 97,  img: 'image/bottle-rose-square.svg',  badge: null,          notes: ['Saffron', 'Rose', 'Amber'],        date: 9 },
    { id: 'golden-amber',  name: 'Golden Amber',  family: 'oriental', gender: 'him',    price: 105, old: null, rating: 4.7, reviews: 132, img: 'image/bottle-amber-round.svg',  badge: null,          notes: ['Amber', 'Benzoin', 'Cinnamon'],    date: 10 }
];

// السعر حسب الحجم (السعر الأساسي هو 50ml)
var sizes = { '30ml': 0.65, '50ml': 1, '100ml': 1.6 };

// أسماء العائلات للعرض
var familyNames = { woody: 'Woody', floral: 'Floral', oriental: 'Oriental', fresh: 'Fresh' };

// وصف كل عائلة، وقوة الثبات والفوحان (من 100)
var familyInfo = {
    woody:    { text: 'A deep, smoky scent built around rare woods and resins. It opens warm, settles into something soft and powerful, and leaves a trail people remember.', longevity: 92, sillage: 85, season: 'Autumn · Winter', time: 'Evening' },
    floral:   { text: 'A bouquet of fresh petals with a soft, powdery heart. Light enough for every day, romantic enough for a special night out.', longevity: 74, sillage: 68, season: 'Spring · Summer', time: 'Day' },
    oriental: { text: 'Warm spices and golden resins wrapped in sweet vanilla. A rich, comforting fragrance that feels like a hug and lasts well into the night.', longevity: 88, sillage: 80, season: 'Autumn · Winter', time: 'Day · Evening' },
    fresh:    { text: 'Bright, clean and full of energy. Citrus and green notes open crisp and airy, then dry down into a soft musky skin scent.', longevity: 66, sillage: 60, season: 'Spring · Summer', time: 'Day' }
};

// هرم النوتات: العليا والوسطى والقاعدة
var pyramidExtra = {
    woody:    { top: 'Bergamot', heart: 'Cedarwood', base: 'Smoked leather' },
    floral:   { top: 'Pink pepper', heart: 'Jasmine', base: 'White musk' },
    oriental: { top: 'Cardamom', heart: 'Labdanum', base: 'Benzoin' },
    fresh:    { top: 'Grapefruit', heart: 'Mint leaves', base: 'Ambrette' }
};

function pyramidFor(product) {
    var extra = pyramidExtra[product.family];
    return {
        top: [product.notes[0], extra.top],
        heart: [product.notes[1], extra.heart],
        base: [product.notes[2], extra.base]
    };
}

function findProduct(id) {
    for (var i = 0; i < products.length; i++) {
        if (products[i].id === id) return products[i];
    }
    return null;
}

function priceFor(product, size) {
    return Math.round(product.price * (sizes[size] || 1));
}
// ======بيانات المنتجات :: end======

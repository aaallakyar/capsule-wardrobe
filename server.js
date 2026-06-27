const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 5000;

const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR);
}

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(UPLOADS_DIR));

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOADS_DIR);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

let clothesDatabase = [];

function autoDetectCategory(title) {
    const name = title.toLowerCase();
    const topKeywords = ['футболка', 'топ', 'рубашка', 'блузка', 'свитер', 'худи', 'толстовка', 'пиджак', 'жакет', 'куртка', 'пальто', 'лонгслив', 'майка'];
    const bottomKeywords = ['джинсы', 'брюки', 'юбка', 'шорты', 'карго', 'легинсы', 'джоггеры'];
    const shoesKeywords = ['кеды', 'кроссовки', 'ботинки', 'туфли', 'сапоги', 'лоферы', 'сандалии', 'сланцы'];

    if (topKeywords.some(keyword => name.includes(keyword))) return 'top';
    if (bottomKeywords.some(keyword => name.includes(keyword))) return 'bottom';
    if (shoesKeywords.some(keyword => name.includes(keyword))) return 'shoes';
    return 'top';
}

app.get('/api/clothes', (req, res) => {
    res.json(clothesDatabase);
});

app.post('/api/clothes', upload.single('image'), (req, res) => {
    try {
        const { title, season } = req.body;
        if (!title || !season) {
            return res.status(400).json({ error: 'Поля обязательны.' });
        }

        const imageUrl = req.file 
            ? `http://localhost:${PORT}/uploads/${req.file.filename}`
            : `https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=200&auto=format&fit=crop`;

        const newClothingItem = {
            id: Date.now().toString(),
            title: title.trim(),
            season: season.toLowerCase(),
            category: autoDetectCategory(title),
            imageUrl: imageUrl
        };

        clothesDatabase.push(newClothingItem);
        res.status(201).json(newClothingItem);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера.' });
    }
});

app.get('/api/generate-outfits', (req, res) => {
    const targetSeason = req.query.season;
    if (!targetSeason) return res.status(400).json({ error: 'Укажите сезон.' });

    const seasonItems = clothesDatabase.filter(item => item.season === targetSeason.toLowerCase());
    const tops = seasonItems.filter(item => item.category === 'top');
    const bottoms = seasonItems.filter(item => item.category === 'bottom');
    const shoes = seasonItems.filter(item => item.category === 'shoes');

    if (tops.length === 0 || bottoms.length === 0 || shoes.length === 0) {
        return res.json([]); 
    }

    let outfits = [];
    let counter = 1;

    for (let t of tops) {
        for (let b of bottoms) {
            for (let s of shoes) {
                if (outfits.length >= 5) break;
                outfits.push({
                    id: `outfit-${Date.now()}-${counter}`,
                    title: `Готовый образ #${counter}`,
                    items: [t, b, s]
                });
                counter++;
            }
            if (outfits.length >= 5) break;
        }
        if (outfits.length >= 5) break;
    }
    res.json(outfits);
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.delete('/api/clothes/:id', (req, res) => {
    const { id } = req.params;
    clothesDatabase = clothesDatabase.filter(item => item.id !== id);
    res.status(200).json({ success: true, message: 'Вещь удалена из архива' });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
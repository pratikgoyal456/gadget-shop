const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Product, Order } = require('./models');

const app = express();
app.use(express.json());
app.use(cors());

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-in-production';
if (!process.env.JWT_SECRET) {
    console.warn('⚠ JWT_SECRET not set in environment — using an insecure development default. Set JWT_SECRET before deploying.');
}

mongoose.connect(process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/ecommerce')
    .then(() => console.log('Connected to MongoDB.'))
    .catch(err => console.error(err));

// Verifies the bearer token and attaches req.userId. Rejects the request otherwise.
function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Please log in to continue.' });
    }
    try {
        const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
        req.userId = decoded.userId;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Your session has expired. Please log in again.' });
    }
}

// Registration
app.post('/api/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'Username, email, and password are all required.' });
        }
        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters.' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({ username, email, password: hashedPassword });
        await user.save();
        res.status(201).json({ message: 'Account created! You can now log in.' });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(400).json({ error: 'That email or username is already taken.' });
        }
        res.status(400).json({ error: err.message });
    }
});

// Login
app.post('/api/login', async (req, res) => {
    const user = await User.findOne({ email: req.body.email });
    if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
        return res.status(400).json({ error: 'Invalid email or password.' });
    }
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '2h' });
    res.json({ token, username: user.username });
});

// Products List
app.get('/api/products', async (req, res) => {
    const products = await Product.find();
    res.json(products);
});

// Product Details
app.get('/api/products/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ error: 'Product not found.' });
        res.json(product);
    } catch (err) {
        res.status(400).json({ error: 'Invalid product id.' });
    }
});

// Place an order — requires login, and always uses the authenticated user's id
// (never trusts a userId sent from the client).
app.post('/api/orders', requireAuth, async (req, res) => {
    try {
        const { items, totalAmount } = req.body;
        if (!items || items.length === 0) {
            return res.status(400).json({ error: 'Your cart is empty.' });
        }
        const order = new Order({
            userId: req.userId,
            items: items.map(i => ({
                productId: i.productId,
                name: i.name,
                price: i.price,
                quantity: i.quantity
            })),
            totalAmount
        });
        await order.save();
        res.status(201).json({ message: 'Order placed successfully!', order });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Order history for the logged-in user
app.get('/api/orders/mine', requireAuth, async (req, res) => {
    const orders = await Order.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(orders);
});

// Category Seeder
app.get('/api/seed', async (req, res) => {
    await Product.deleteMany({});
    await Product.insertMany([
        // Phones
        { name: "iPhone 15 Pro", price: 999, description: "Titanium design with A17 Pro chip.", image: "https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=400", category: "Phones", stock: 24, rating: 4.8 },
        { name: "Galaxy S24 Ultra", price: 1199, description: "Ultimate smartphone with built-in S Pen.", image: "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400", category: "Phones", stock: 18, rating: 4.7 },
        { name: "Pixel 9 Pro", price: 899, description: "Pure Android with best-in-class computational photography.", image: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400", category: "Phones", stock: 30, rating: 4.6 },
        { name: "OnePlus 12", price: 749, description: "Flagship speed with 100W fast charging.", image: "https://images.unsplash.com/photo-1598965675045-45c5e72c7d05?w=400", category: "Phones", stock: 15, rating: 4.5 },

        // TVs
        { name: "OLED 4K Smart TV 65\"", price: 1499, description: "Self-lit pixels for deepest ink-blacks.", image: "https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=400", category: "TVs", stock: 12, rating: 4.9 },
        { name: "QLED Crystal TV 55\"", price: 799, description: "Bright, vivid Quantum Dot colors.", image: "https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400", category: "TVs", stock: 20, rating: 4.4 },
        { name: "Mini-LED TV 75\"", price: 2199, description: "Massive screen with precise local dimming zones.", image: "https://images.unsplash.com/photo-1461151304267-38535e780c79?w=400", category: "TVs", stock: 8, rating: 4.7 },

        // Fridges
        { name: "French Door Smart Fridge", price: 2199, description: "Dual cooling system with digital screen.", image: "https://images.unsplash.com/photo-1571175432244-5f02585f8090?w=400", category: "Fridges", stock: 10, rating: 4.6 },
        { name: "Compact Retro Refrigerator", price: 450, description: "Sleek vintage design for apartments.", image: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=400", category: "Fridges", stock: 25, rating: 4.3 },
        { name: "Side-by-Side Fridge Freezer", price: 1699, description: "Family-sized storage with external water dispenser.", image: "https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=400", category: "Fridges", stock: 14, rating: 4.5 },

        // Laptops
        { name: "UltraBook Pro 14\"", price: 1599, description: "Featherlight chassis with all-day battery life.", image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400", category: "Laptops", stock: 16, rating: 4.8 },
        { name: "Gaming Laptop RTX Edition", price: 1899, description: "High-refresh display built for serious frame rates.", image: "https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=400", category: "Laptops", stock: 9, rating: 4.6 },
        { name: "2-in-1 Convertible Laptop", price: 999, description: "Flips into tablet mode with stylus support.", image: "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=400", category: "Laptops", stock: 22, rating: 4.4 },

        // Audio
        { name: "Noise-Cancelling Headphones", price: 349, description: "Studio-tuned sound with adaptive noise cancellation.", image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400", category: "Audio", stock: 40, rating: 4.7 },
        { name: "True Wireless Earbuds", price: 179, description: "Compact case with spatial audio support.", image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=400", category: "Audio", stock: 55, rating: 4.5 },
        { name: "Smart Home Speaker", price: 99, description: "Room-filling sound with a built-in voice assistant.", image: "https://images.unsplash.com/photo-1589003511549-8b6b2a5f6dc4?w=400", category: "Audio", stock: 60, rating: 4.2 }
    ]);
    res.send("Database Seeded with multiple categories successfully!");
});

app.listen(5000, () => console.log('Server running on http://localhost:5000'));
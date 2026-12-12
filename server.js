require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const User = require('./models/User');
const Product = require('./models/Product');
const Order = require('./models/Order');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('MongoDB Connected');
    await seedProducts();
  })
  .catch(err => console.error('MongoDB Error:', err));

const catalogTemplates = [
  {
    category: 'Mobiles',
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=700&q=80',
    names: ['Nova 5G Smartphone', 'Orbit Pro 5G', 'PixelEdge Max', 'Urban Lite Phone', 'Aero 5G', 'Pulse X Smartphone', 'Zenova 5G', 'Metro Smart Phone', 'Volt Pro 5G', 'Core Mini Phone', 'Vision Plus 5G', 'Swift 5G Phone'],
    basePrice: 9999,
  },
  {
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=700&q=80',
    names: ['Wireless Earbuds', 'Bluetooth Speaker', 'Noise-Cancelling Headphones', 'Portable Power Bank', 'Smart LED TV', '4K Streaming Stick', 'USB-C Hub', 'Wi-Fi Router', 'Smart Home Display', 'Digital Camera', 'Portable SSD', 'Wireless Mouse'],
    basePrice: 799,
  },
  {
    category: 'Fashion',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=700&q=80',
    names: ['Classic Cotton Shirt', 'Slim Fit Jeans', 'Casual Sneakers', 'Premium T-Shirt', 'Everyday Hoodie', 'Formal Trousers', 'Running Shoes', 'Denim Jacket', 'Sports Sandals', 'Chino Pants', 'Printed Kurta', 'Leather Belt'],
    basePrice: 599,
  },
  {
    category: 'Home & Kitchen',
    image: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=700&q=80',
    names: ['Non-Stick Cookware Set', 'Electric Kettle', 'Steel Dinner Set', 'Mixer Grinder', 'Kitchen Storage Jars', 'Pressure Cooker', 'Induction Cooktop', 'Food Processor', 'Chopping Board Set', 'Coffee Maker', 'Lunch Box Set', 'Kitchen Knife Set'],
    basePrice: 499,
  },
  {
    category: 'Appliances',
    image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=700&q=80',
    names: ['Air Purifier', 'Robot Vacuum Cleaner', 'Microwave Oven', 'Refrigerator', 'Front Load Washing Machine', 'Room Heater', 'Ceiling Fan', 'Dishwasher', 'Air Conditioner', 'Water Purifier', 'Steam Iron', 'Electric Oven'],
    basePrice: 1499,
  },
  {
    category: 'Books',
    image: 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=700&q=80',
    names: ['The Art of Focus', 'Modern India', 'Business Essentials', 'The Habit Blueprint', 'Creative Thinking', 'Mindful Living', 'Startup Stories', 'Science of Success', 'A Guide to Investing', 'Design for Everyone', 'World History', 'Everyday Psychology'],
    basePrice: 249,
  },
  {
    category: 'Beauty',
    image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=700&q=80',
    names: ['Vitamin C Face Serum', 'Hydrating Moisturizer', 'Matte Lipstick', 'Hair Growth Oil', 'Sunscreen SPF 50', 'Face Wash', 'Nail Polish Set', 'Perfume Spray', 'Kajal Pencil', 'Body Lotion', 'Face Mask Set', 'Makeup Brush Kit'],
    basePrice: 299,
  },
  {
    category: 'Sports',
    image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=700&q=80',
    names: ['Yoga Mat', 'Adjustable Dumbbells', 'Running T-Shirt', 'Fitness Resistance Bands', 'Sports Water Bottle', 'Cricket Bat', 'Football', 'Cycling Helmet', 'Treadmill', 'Exercise Bike', 'Badminton Racket', 'Gym Gloves'],
    basePrice: 399,
  },
  {
    category: 'Toys & Baby',
    image: 'https://images.unsplash.com/photo-1596461404969-9d104b3735f1?auto=format&fit=crop&w=700&q=80',
    names: ['Building Blocks Set', 'Remote Control Car', 'Educational Puzzle', 'Soft Teddy Bear', 'Kids Art Set', 'Musical Toy Keyboard', 'Baby Walker', 'Board Game', 'Dinosaur Figure Set', 'Learning Tablet', 'Stacking Rings', 'Science Experiment Kit'],
    basePrice: 349,
  },
  {
    category: 'Grocery',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80',
    names: ['Basmati Rice', 'Whole Wheat Flour', 'Cold-Pressed Oil', 'Premium Tea', 'Roasted Coffee', 'Organic Honey', 'Almonds', 'Cashew Nuts', 'Breakfast Cereal', 'Pasta Pack', 'Masala Combo', 'Protein Granola'],
    basePrice: 199,
  },
];

function buildCatalog() {
  return catalogTemplates.flatMap((template, categoryIndex) =>
    template.names.map((name, itemIndex) => {
      const uniqueImageId = categoryIndex * 100 + itemIndex + 1;
      const imageSeed = encodeURIComponent(`${template.category}-${name}-${uniqueImageId}`);

      return {
        name,
        price: template.basePrice + (itemIndex * 137) + (categoryIndex * 53),
        category: template.category,
        description: `${name} — a reliable, quality-tested choice for everyday use with great value and convenient delivery.`,
        image: `https://picsum.photos/seed/${imageSeed}/700/800`,
        stock: 10 + ((itemIndex * 7 + categoryIndex * 3) % 45),
      };
    })
  );
}

// Keep catalog items current and give every item a distinct image.
async function seedProducts() {
  const catalog = buildCatalog();
  await Product.bulkWrite(
    catalog.map((product) => ({
      updateOne: {
        filter: { name: product.name },
        update: { $set: product },
        upsert: true,
      },
    })),
    { ordered: false }
  );
  console.log(`${catalog.length} category-wise products synced with unique images.`);
}

// Auth Middleware
const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'Please login first' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// --- ROUTES ---

// 1. Register User
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Email already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword });
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 2. Login User
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 3. Get All Products
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 4. Create Order (Protected)
app.post('/api/orders', authMiddleware, async (req, res) => {
  try {
    const { items, totalAmount, shippingAddress } = req.body;
    const order = await Order.create({
      user: req.userId,
      items,
      totalAmount,
      shippingAddress
    });
    res.status(201).json({ message: 'Order placed successfully!', order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 5. Get User Orders (Protected)
app.get('/api/orders', authMiddleware, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.userId }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
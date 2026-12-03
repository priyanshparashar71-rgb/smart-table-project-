require('dotenv').config();
const connectDB = require('../config/db');
const Admin = require('../models/Admin');
const Table = require('../models/Table');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const Review = require('../models/Review');
const { generateTableQR } = require('./qrHelper');

const SAMPLE_MENU = [
  {
    name: 'Paneer Tikka Platter',
    description: 'Char-grilled cottage cheese marinated in spiced yogurt, served with mint chutney.',
    price: 260,
    category: 'Starters',
    image: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80',
    isVegetarian: true,
    prepTimeMinutes: 15,
    available: true,
  },
  {
    name: 'Crispy Veg Spring Rolls',
    description: 'Golden fried rolls stuffed with julienned vegetables and glass noodles.',
    price: 190,
    category: 'Starters',
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
    isVegetarian: true,
    prepTimeMinutes: 12,
    available: true,
  },
  {
    name: 'Paneer Butter Masala',
    description: 'Rich tomato and cashew gravy simmered with butter, cream, and soft paneer cubes.',
    price: 290,
    category: 'Main Course',
    image: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80',
    isVegetarian: true,
    prepTimeMinutes: 18,
    available: true,
  },
  {
    name: 'Butter Chicken',
    description: 'Tandoori chicken simmered in velvety spiced tomato-butter makhani sauce.',
    price: 340,
    category: 'Main Course',
    image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=600&q=80',
    isVegetarian: false,
    prepTimeMinutes: 20,
    available: true,
  },
  {
    name: 'Dal Makhani',
    description: 'Slow-cooked black lentils finished with fresh cream and aromatic tempering.',
    price: 230,
    category: 'Main Course',
    image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
    isVegetarian: true,
    prepTimeMinutes: 15,
    available: true,
  },
  {
    name: 'Hyderabadi Veg Dum Biryani',
    description: 'Fragrant basmati rice layered with spiced seasonal vegetables, saffron, and mint.',
    price: 240,
    category: 'Rice',
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
    isVegetarian: true,
    prepTimeMinutes: 20,
    available: true,
  },
  {
    name: 'Jeera Rice',
    description: 'Steamed long-grain basmati rice tempered with roasted cumin seeds and ghee.',
    price: 150,
    category: 'Rice',
    image: 'https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&w=600&q=80',
    isVegetarian: true,
    prepTimeMinutes: 10,
    available: true,
  },
  {
    name: 'Garlic Butter Naan',
    description: 'Soft tandoor-baked leavened flatbread brushed with roasted garlic and butter.',
    price: 75,
    category: 'Breads',
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80',
    isVegetarian: true,
    prepTimeMinutes: 8,
    available: true,
  },
  {
    name: 'Tandoori Roti',
    description: 'Whole wheat flatbread baked fresh in a traditional clay tandoor.',
    price: 40,
    category: 'Breads',
    image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=600&q=80',
    isVegetarian: true,
    prepTimeMinutes: 6,
    available: true,
  },
  {
    name: 'Warm Gulab Jamun (2 pcs)',
    description: 'Soft milk-solid dumplings soaked in cardamom and rose-scented sugar syrup.',
    price: 110,
    category: 'Desserts',
    image: 'https://images.unsplash.com/photo-1589119908995-c6837fa14848?auto=format&fit=crop&w=600&q=80',
    isVegetarian: true,
    prepTimeMinutes: 5,
    available: true,
  },
  {
    name: 'Chocolate Brownie Sundae',
    description: 'Warm fudge brownie topped with vanilla bean ice cream and dark chocolate drizzle.',
    price: 180,
    category: 'Desserts',
    image: 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=600&q=80',
    isVegetarian: true,
    prepTimeMinutes: 8,
    available: true,
  },
  {
    name: 'Classic Cold Coffee',
    description: 'Chilled espresso blended with creamy milk, vanilla ice cream, and cocoa dust.',
    price: 130,
    category: 'Beverages',
    image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80',
    isVegetarian: true,
    prepTimeMinutes: 5,
    available: true,
  },
  {
    name: 'Fresh Mint Mojito (Mocktail)',
    description: 'Sparkling lime cooler muddled with garden-fresh mint leaves and crushed ice.',
    price: 120,
    category: 'Beverages',
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80',
    isVegetarian: true,
    prepTimeMinutes: 5,
    available: true,
  },
];

const SAMPLE_REVIEWS = [
  {
    customerName: 'Aarav Sharma',
    tableNumber: 2,
    rating: 5,
    comment: 'Scanning the QR at the table made ordering effortless. Paneer Butter Masala and Garlic Naan arrived piping hot!',
  },
  {
    customerName: 'Priya Nair',
    tableNumber: 4,
    rating: 5,
    comment: 'Loved seeing live kitchen updates on my phone. Great ambiance and super quick service.',
  },
  {
    customerName: 'Rohan Verma',
    tableNumber: 1,
    rating: 4,
    comment: 'Hyderabadi Biryani and Cold Coffee were delicious. Very clean digital menu experience.',
  },
  {
    customerName: 'Sneha Kulkarni',
    tableNumber: 5,
    rating: 5,
    comment: 'Zero waiting for menus or bills. Smooth ordering and generous portions.',
  },
];

const ensureStaffAccounts = async () => {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@smarttableqr.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@1234';
  const kitchenEmail = process.env.KITCHEN_EMAIL || 'kitchen@smarttableqr.com';
  const kitchenPassword = process.env.KITCHEN_PASSWORD || 'Kitchen@1234';

  const existingAdmin = await Admin.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await Admin.create({
      name: 'Restaurant Admin',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
    });
  }

  const existingKitchen = await Admin.findOne({ email: kitchenEmail });
  if (!existingKitchen) {
    await Admin.create({
      name: 'Head Chef (KDS)',
      email: kitchenEmail,
      password: kitchenPassword,
      role: 'kitchen',
    });
  }
};

const seedDatabase = async ({ silent = false } = {}) => {
  await ensureStaffAccounts();

  const existingTables = await Table.countDocuments();
  let tables = [];
  if (existingTables === 0) {
    const tableConfigs = [
      { tableNumber: 1, name: 'Table 1', capacity: 2, location: 'Window Side', status: 'Available' },
      { tableNumber: 2, name: 'Table 2', capacity: 4, location: 'Main Hall', status: 'Occupied' },
      { tableNumber: 3, name: 'Table 3', capacity: 4, location: 'Main Hall', status: 'Available' },
      { tableNumber: 4, name: 'Table 4', capacity: 6, location: 'Family Lounge', status: 'Reserved' },
      { tableNumber: 5, name: 'Table 5', capacity: 4, location: 'Patio', status: 'Occupied' },
      { tableNumber: 6, name: 'Table 6', capacity: 2, location: 'Patio', status: 'Available' },
    ];

    for (const cfg of tableConfigs) {
      const { qrCodeUrl, qrCodeDataUrl } = await generateTableQR(cfg.tableNumber);
      const t = await Table.create({ ...cfg, qrCodeUrl, qrCodeDataUrl });
      tables.push(t);
    }
  } else {
    tables = await Table.find().sort({ tableNumber: 1 });
  }

  const existingMenu = await MenuItem.countDocuments();
  let menuItems = [];
  if (existingMenu === 0) {
    menuItems = await MenuItem.insertMany(SAMPLE_MENU);
  } else {
    menuItems = await MenuItem.find();
  }

  const existingOrders = await Order.countDocuments();
  if (existingOrders === 0 && tables.length >= 5 && menuItems.length >= 6) {
    const now = Date.now();
    const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);
    const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000);

    const buildItems = (pairs) => {
      const items = pairs.map(([idx, qty]) => {
        const m = menuItems[idx];
        return {
          menuItem: m._id,
          name: m.name,
          price: m.price,
          quantity: qty,
          subtotal: m.price * qty,
        };
      });
      const totalAmount = items.reduce((sum, i) => sum + i.subtotal, 0);
      return { items, totalAmount };
    };

    const seedOrders = [
      {
        orderNumber: 'ORD-SEED-1001',
        table: tables[0]._id,
        tableNumber: tables[0].tableNumber,
        customerName: 'Aarav Sharma',
        ...buildItems([[2, 1], [7, 2], [11, 2]]),
        status: 'Served',
        createdAt: daysAgo(3),
        updatedAt: daysAgo(3),
      },
      {
        orderNumber: 'ORD-SEED-1002',
        table: tables[2]._id,
        tableNumber: tables[2].tableNumber,
        customerName: 'Meera Patel',
        ...buildItems([[0, 1], [5, 2], [12, 2]]),
        status: 'Served',
        createdAt: daysAgo(2),
        updatedAt: daysAgo(2),
      },
      {
        orderNumber: 'ORD-SEED-1003',
        table: tables[3]._id,
        tableNumber: tables[3].tableNumber,
        customerName: 'Kabir Mehta',
        ...buildItems([[3, 2], [7, 3], [9, 2]]),
        status: 'Served',
        createdAt: daysAgo(1),
        updatedAt: daysAgo(1),
      },
      {
        orderNumber: 'ORD-SEED-1004',
        table: tables[1]._id,
        tableNumber: tables[1].tableNumber,
        customerName: 'Ananya Rao',
        customerNote: 'Less spicy please',
        ...buildItems([[0, 1], [2, 1], [7, 2]]),
        status: 'Preparing',
        createdAt: hoursAgo(1),
        updatedAt: hoursAgo(1),
      },
      {
        orderNumber: 'ORD-SEED-1005',
        table: tables[4]._id,
        tableNumber: tables[4].tableNumber,
        customerName: 'Vikram Singh',
        ...buildItems([[5, 1], [11, 2], [10, 1]]),
        status: 'Pending',
        createdAt: new Date(now - 10 * 60 * 1000),
        updatedAt: new Date(now - 10 * 60 * 1000),
      },
    ];

    await Order.insertMany(seedOrders);
  }

  const existingReviews = await Review.countDocuments();
  if (existingReviews === 0) {
    await Review.insertMany(SAMPLE_REVIEWS);
  }

  if (!silent) {
    console.log('Seed completed successfully.');
  }
};

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedDatabase({ silent: false });
      process.exit(0);
    } catch (error) {
      console.error('Seed failed:', error.message);
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase, ensureStaffAccounts };

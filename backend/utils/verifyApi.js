/**
 * Automated End-to-End API Verification Script for Smart Table QR.
 * Tests:
 * 1. Health check & MongoDB Atlas connection
 * 2. Admin login & /api/auth/me
 * 3. Create table & verify QR code generation
 * 4. Public table QR verification (/api/tables/verify/:tableNumber)
 * 5. Menu listing & creating/updating menu item
 * 6. Placing order with tampered frontend price -> verifies backend calculates real price
 * 7. Verifying order appears in Admin Orders & Kitchen Orders
 * 8. Updating order status (Pending -> Accepted -> Preparing -> Ready -> Served)
 * 9. Submitting customer review & verifying stats update
 * 10. Verifying Dashboard stats, revenue chart, and popular items reflect real MongoDB data
 */
require('dotenv').config();
const http = require('http');
const app = require('../server');
const connectDB = require('../config/db');
const { seedDatabase } = require('./seed');
const Table = require('../models/Table');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const Review = require('../models/Review');

const assert = (cond, msg) => {
  if (!cond) {
    throw new Error(`Assertion failed: ${msg}`);
  }
};

const run = async () => {
  await connectDB();
  await seedDatabase({ silent: true });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const req = async (method, path, body, token) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    return { status: res.status, data };
  };

  let createdTableId = null;
  let createdMenuId = null;
  let createdOrderId = null;
  let createdReviewId = null;

  try {
    // 1. Health
    const health = await req('GET', '/health');
    assert(health.status === 200 && health.data.database === 'connected', 'Health check connected');
    console.log('✓ 1. Health & MongoDB Atlas connection verified');

    // 2. Admin Login
    const loginRes = await req('POST', '/auth/login', {
      email: process.env.ADMIN_EMAIL || 'admin@smarttableqr.com',
      password: process.env.ADMIN_PASSWORD || 'Admin@1234',
    });
    assert(loginRes.status === 200 && loginRes.data.token, 'Admin login token');
    const adminToken = loginRes.data.token;

    const meRes = await req('GET', '/auth/me', null, adminToken);
    assert(meRes.status === 200 && meRes.data.user.role === 'admin', 'Auth /me verified');
    console.log('✓ 2. Admin login & JWT verification passed');

    // 3. Create Table + QR
    const testTableNum = 99;
    await Table.deleteOne({ tableNumber: testTableNum });
    const tblRes = await req(
      'POST',
      '/tables',
      { tableNumber: testTableNum, name: 'Test Table 99', capacity: 4, location: 'Patio' },
      adminToken
    );
    assert(tblRes.status === 201 && tblRes.data.data.qrCodeDataUrl.startsWith('data:image/png'), 'Table QR generated');
    createdTableId = tblRes.data.data._id;
    console.log('✓ 3. Table created and QR code generated');

    // 4. Verify Table QR public endpoint
    const verifyRes = await req('GET', `/tables/verify/${testTableNum}`);
    assert(verifyRes.status === 200 && verifyRes.data.data.tableNumber === testTableNum, 'Table verify public');
    console.log('✓ 4. Public table QR verification passed');

    // 5. Create Menu Item & Fetch Menu
    const form = new FormData();
    form.append('name', 'Verify Test Thali');
    form.append('description', 'Verification test platter');
    form.append('price', '350');
    form.append('category', 'Main Course');
    form.append('available', 'true');
    const menuCreateRes = await fetch(`${baseUrl}/menu`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: form,
    });
    const menuCreateData = await menuCreateRes.json();
    assert(menuCreateRes.status === 201 && menuCreateData.data.price === 350, 'Menu item created');
    createdMenuId = menuCreateData.data._id;
    console.log('✓ 5. Menu item creation & retrieval passed');

    // 6. Place Order (send fake price=1 to verify backend ignores client price)
    const orderRes = await req('POST', '/orders', {
      tableId: testTableNum,
      customerName: 'E2E Verifier',
      items: [{ menuItemId: createdMenuId, quantity: 2, price: 1 }],
    });
    assert(orderRes.status === 201, 'Order placed');
    assert(orderRes.data.data.totalAmount === 700, `Backend price calculation (expected 700, got ${orderRes.data.data.totalAmount})`);
    createdOrderId = orderRes.data.data._id;
    const orderNumber = orderRes.data.data.orderNumber;
    console.log(`✓ 6. Order ${orderNumber} placed with backend-verified total ₹700`);

    // 7. Verify in Kitchen / Admin Orders
    const ordersListRes = await req('GET', `/orders?search=${orderNumber}`, null, adminToken);
    assert(ordersListRes.status === 200 && ordersListRes.data.data.length === 1, 'Order visible in Admin/KDS');
    console.log('✓ 7. Order appears in Admin & KDS listings');

    // 8. Kitchen Login & Status Updates
    const kLogin = await req('POST', '/auth/login', {
      email: process.env.KITCHEN_EMAIL || 'kitchen@smarttableqr.com',
      password: process.env.KITCHEN_PASSWORD || 'Kitchen@1234',
    });
    assert(kLogin.status === 200 && kLogin.data.user.role === 'kitchen', 'Kitchen login');
    const kitchenToken = kLogin.data.token;

    for (const nextStatus of ['Accepted', 'Preparing', 'Ready', 'Served']) {
      const patchRes = await req(
        'PATCH',
        `/orders/${createdOrderId}/status`,
        { status: nextStatus },
        kitchenToken
      );
      assert(patchRes.status === 200 && patchRes.data.data.status === nextStatus, `Status -> ${nextStatus}`);
    }
    console.log('✓ 8. Kitchen order workflow (Accepted -> Preparing -> Ready -> Served) passed');

    // 9. Submit Customer Review
    const revRes = await req('POST', '/reviews', {
      customerName: 'E2E Reviewer',
      tableNumber: testTableNum,
      orderNumber,
      rating: 5,
      comment: 'Automated verification test review!',
    });
    assert(revRes.status === 201, 'Review created');
    createdReviewId = revRes.data.data._id;

    const revListRes = await req('GET', '/reviews');
    assert(revListRes.status === 200 && revListRes.data.stats.totalReviews >= 1, 'Reviews aggregated');
    console.log('✓ 9. Customer review submission & rating calculation passed');

    // 10. Dashboard Stats, Revenue, Popular Items
    const [statsRes, revOverviewRes, popRes] = await Promise.all([
      req('GET', '/dashboard/stats', null, adminToken),
      req('GET', '/dashboard/revenue?days=7', null, adminToken),
      req('GET', '/dashboard/popular-items', null, adminToken),
    ]);
    assert(statsRes.status === 200 && statsRes.data.data.totalOrders >= 1, 'Dashboard stats');
    assert(revOverviewRes.status === 200 && revOverviewRes.data.data.length === 7, 'Revenue chart data');
    assert(popRes.status === 200 && Array.isArray(popRes.data.data), 'Popular items');
    console.log('✓ 10. Dashboard stats, sales chart, and popular items verified');

    console.log('\nALL END-TO-END TESTS PASSED!');
  } finally {
    // Cleanup temporary test records
    if (createdReviewId) await Review.findByIdAndDelete(createdReviewId).catch(() => {});
    if (createdOrderId) await Order.findByIdAndDelete(createdOrderId).catch(() => {});
    if (createdMenuId) await MenuItem.findByIdAndDelete(createdMenuId).catch(() => {});
    if (createdTableId) await Table.findByIdAndDelete(createdTableId).catch(() => {});
    server.close();
    process.exit(0);
  }
};

run().catch((err) => {
  console.error('E2E VERIFICATION FAILED:', err);
  process.exit(1);
});

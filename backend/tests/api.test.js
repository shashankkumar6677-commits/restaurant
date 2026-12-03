import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { MenuItem } from '../src/models/MenuItem.js';
import { seedDatabase } from '../src/seed/seedData.js';

let mongod;
let app;

const LOCAL_MONGOD = 'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe';

test.before(async () => {
  process.env.JWT_SECRET = 'test-secret-for-malabar-counter';
  process.env.SKIP_DNS_MX = 'true';
  process.env.EXPOSE_DEV_OTP = 'true';
  const binaryOpts = fs.existsSync(LOCAL_MONGOD) ? { systemBinary: LOCAL_MONGOD } : {};
  mongod = await MongoMemoryServer.create({ binary: binaryOpts });
  await mongoose.connect(mongod.getUri(), { dbName: 'food' });
  await seedDatabase({ resetMenu: true });
  app = createApp();
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
});

test('health endpoint reports food database and menu_data collection', async () => {
  const res = await request(app).get('/api/health').expect(200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.database, 'food');
  assert.equal(res.body.collection, 'menu_data');
  assert.equal(MenuItem.collection.collectionName, 'menu_data');
});

test('public menu retrieval returns 14 seeded items and supports filtering', async () => {
  const allRes = await request(app).get('/api/menu').expect(200);
  assert.equal(allRes.body.items.length, 14);
  assert.equal(allRes.body.counts.total, 14);

  const vegRes = await request(app).get('/api/menu?dietary=veg').expect(200);
  assert.ok(vegRes.body.items.every((item) => item.dietary === 'veg'));

  const searchRes = await request(app).get('/api/menu?q=Appam').expect(200);
  assert.equal(searchRes.body.items.length, 1);
  assert.equal(searchRes.body.items[0].name, 'Appam & Coconut Stew');
});

test('customer registration requires real email + OTP, supports profile edit/delete & order total', async () => {
  // Reject disposable / fake email domains
  const fakeRes = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Fake Diner',
      email: 'fake@mailinator.com',
      password: 'Password123',
    })
    .expect(400);
  assert.ok(fakeRes.body.fields?.email);

  const regRes = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Karthik Rao',
      email: 'karthik@gmail.com',
      password: 'Password123',
      role: 'staff', // Must be ignored on registration
    })
    .expect(201);

  assert.equal(regRes.body.requiresVerification, true);
  assert.match(regRes.body.devOtp, /^\d{6}$/);

  // Unverified user cannot log in yet
  await request(app)
    .post('/api/auth/login')
    .send({ email: 'karthik@gmail.com', password: 'Password123' })
    .expect(403);

  // Verify OTP issues token and activates customer role
  const verifyRes = await request(app)
    .post('/api/auth/verify-otp')
    .send({ email: 'karthik@gmail.com', otp: regRes.body.devOtp })
    .expect(200);

  assert.equal(verifyRes.body.user.role, 'customer');
  assert.equal(verifyRes.body.user.isVerified, true);
  assert.ok(verifyRes.body.token);

  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'karthik@gmail.com', password: 'Password123' })
    .expect(200);

  const customerToken = loginRes.body.token;

  // Profile edit updates name cleanly
  const patchRes = await request(app)
    .patch('/api/auth/profile')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({ name: 'Karthik Nair' })
    .expect(200);
  assert.equal(patchRes.body.user.name, 'Karthik Nair');

  const menuRes = await request(app).get('/api/menu').expect(200);
  const appam = menuRes.body.items.find((i) => i.name === 'Appam & Coconut Stew');
  assert.ok(appam);

  // Customer cannot insert into menu_data
  await request(app)
    .post('/api/menu')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({
      name: 'Unauthorized Dish',
      description: 'Should be blocked for customer role',
      price: 150,
      category: 'Tiffin & Starters',
      dietary: 'veg',
    })
    .expect(403);

  // Customer can place an order
  const orderRes = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({
      items: [{ menuItemId: appam._id, quantity: 2 }],
      notes: 'Less spice please',
    })
    .expect(201);

  assert.equal(orderRes.body.order.totalAmount, appam.price * 2);
  assert.equal(orderRes.body.order.status, 'placed');

  const ordersRes = await request(app)
    .get('/api/orders')
    .set('Authorization', `Bearer ${customerToken}`)
    .expect(200);
  assert.equal(ordersRes.body.orders.length, 1);
});

test('staff login can validate, insert, retrieve, and delete menu_data records', async () => {
  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: process.env.STAFF_EMAIL || 'admin@malabarcounter.in', password: 'StaffPass@2026' })
    .expect(200);

  assert.equal(loginRes.body.user.role, 'staff');
  const staffToken = loginRes.body.token;

  // Mongoose validation rejects invalid payload
  const badRes = await request(app)
    .post('/api/menu')
    .set('Authorization', `Bearer ${staffToken}`)
    .send({ name: 'X', price: -5 })
    .expect(400);
  assert.ok(badRes.body.fields.name);
  assert.ok(badRes.body.fields.price);

  // Valid insertion into menu_data
  const createRes = await request(app)
    .post('/api/menu')
    .set('Authorization', `Bearer ${staffToken}`)
    .send({
      name: 'Karimeen Pollichathu',
      description: 'Pearl spot fish roasted in banana leaf with spiced shallot masala.',
      price: 440,
      category: 'Coastal Mains',
      dietary: 'non-veg',
      imageUrl: '/images/dishes/kerala-fish-curry.jpg',
      prepTimeMinutes: 25,
    })
    .expect(201);

  const createdId = createRes.body.item._id;
  assert.ok(createdId);

  const getRes = await request(app).get(`/api/menu/${createdId}`).expect(200);
  assert.equal(getRes.body.item.name, 'Karimeen Pollichathu');

  const patchRes = await request(app)
    .patch(`/api/menu/${createdId}`)
    .set('Authorization', `Bearer ${staffToken}`)
    .send({ price: 460, prepTimeMinutes: 28 })
    .expect(200);
  assert.equal(patchRes.body.item.price, 460);
  assert.equal(patchRes.body.item.prepTimeMinutes, 28);

  await request(app)
    .delete(`/api/menu/${createdId}`)
    .set('Authorization', `Bearer ${staffToken}`)
    .expect(200);

  await request(app).get(`/api/menu/${createdId}`).expect(404);
});

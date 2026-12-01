import test from 'node:test';
import assert from 'node:assert/strict';
import { createOrder } from '../controllers/orderController.js';
import { createProduct } from '../controllers/productController.js';
import { createCategory } from '../controllers/categoryController.js';
import { updateSettings } from '../controllers/settingsController.js';

function makeResponse() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    }
  };
}

test('createOrder rejects null or malformed order items with 400', async () => {
  const req = {
    body: {
      customerName: 'Sara',
      phone: '+201152889375',
      city: 'Cairo',
      area: 'Maadi',
      address: '10 Street 9',
      items: [null]
    }
  };
  const res = makeResponse();

  await createOrder(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, 'Each order item must have a valid product and quantity.');
});

test('createOrder rejects non-string optional delivery fields', async () => {
  const req = {
    body: {
      customerName: 'Sara',
      phone: '+201152889375',
      alternatePhone: { bad: true },
      city: 'Cairo',
      area: 'Maadi',
      address: '10 Street 9',
      items: [{ productId: '507f1f77bcf86cd799439011', quantity: 1 }]
    }
  };
  const res = makeResponse();

  await createOrder(req, res);

  assert.equal(res.statusCode, 400);
});

test('createProduct rejects blank price, null quantity, and unsafe image URLs', async () => {
  const base = {
    name: 'Desk Lamp',
    categoryId: '507f1f77bcf86cd799439011',
    price: 100,
    quantity: 5
  };

  for (const patch of [
    { price: '' },
    { price: null },
    { quantity: '' },
    { quantity: 1.5 },
    { image: 'javascript:alert(1)' }
  ]) {
    const res = makeResponse();
    await createProduct({ body: { ...base, ...patch } }, res);
    assert.equal(res.statusCode, 400);
  }
});

test('createCategory rejects non-string description', async () => {
  const res = makeResponse();
  await createCategory({ body: { name: 'Office', description: { $gt: '' } } }, res);
  assert.equal(res.statusCode, 400);
});

test('updateSettings rejects NaN deliveryFee and missing storeName', async () => {
  const resMissingName = makeResponse();
  await updateSettings({ body: { storeName: '  ', storePhone: '+20100', deliveryFee: 0, lowStockThreshold: 5 } }, resMissingName);
  assert.equal(resMissingName.statusCode, 400);

  const resBadFee = makeResponse();
  await updateSettings({ body: { storeName: 'Nova', storePhone: '+20100', deliveryFee: 'abc', lowStockThreshold: 5 } }, resBadFee);
  assert.equal(resBadFee.statusCode, 400);
});

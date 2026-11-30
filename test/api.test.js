const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../backend/server');

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('Semua halaman HTML tersedia dan memiliki footer copyright wajib', async () => {
  const pages = ['index.html', 'detail.html', 'login.html', 'register.html', 'beranda.html'];
  const expectedFooter = '@Copyright by 24552011325_MUHAMAD NAUFAL ABDILAH_TIF RP 24B CID';

  for (const page of pages) {
    const res = await fetch(`${baseUrl}/${page}`);
    assert.equal(res.status, 200, `Halaman ${page} harus mengembalikan HTTP 200`);
    const html = await res.text();
    assert.ok(html.includes(expectedFooter), `Halaman ${page} harus mencantumkan footer wajib`);
    assert.ok(html.includes('bootstrap@5.3.3'), `Halaman ${page} harus menggunakan Bootstrap 5`);
  }
});

test('CRUD API /api/informasi', async () => {
  // READ ALL
  const listRes = await fetch(`${baseUrl}/api/informasi`);
  const listJson = await listRes.json();
  assert.equal(listRes.status, 200);
  assert.equal(listJson.success, true);
  assert.ok(listJson.data.length >= 6);

  // CREATE
  const createRes = await fetch(`${baseUrl}/api/informasi`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      judul: 'Informasi Uji Coba',
      kategori: 'Testing',
      ringkasan: 'Ringkasan uji coba',
      konten: 'Konten lengkap uji coba',
      ikon: 'bi-info-circle'
    })
  });
  const createJson = await createRes.json();
  assert.equal(createRes.status, 201);
  const newId = createJson.data.id;

  // READ ONE
  const oneRes = await fetch(`${baseUrl}/api/informasi/${newId}`);
  const oneJson = await oneRes.json();
  assert.equal(oneRes.status, 200);
  assert.equal(oneJson.data.judul, 'Informasi Uji Coba');

  // UPDATE
  const updateRes = await fetch(`${baseUrl}/api/informasi/${newId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ judul: 'Informasi Diperbarui' })
  });
  const updateJson = await updateRes.json();
  assert.equal(updateRes.status, 200);
  assert.equal(updateJson.data.judul, 'Informasi Diperbarui');

  // DELETE
  const delRes = await fetch(`${baseUrl}/api/informasi/${newId}`, { method: 'DELETE' });
  assert.equal(delRes.status, 200);

  const checkRes = await fetch(`${baseUrl}/api/informasi/${newId}`);
  assert.equal(checkRes.status, 404);
});

test('CRUD API /api/paket', async () => {
  const createRes = await fetch(`${baseUrl}/api/paket`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nama_paket: 'Gate-IN Uji',
      kecepatan: '75 Mbps',
      harga: 350000,
      kuota: 'Unlimited',
      deskripsi: 'Paket sementara untuk pengujian'
    })
  });
  const createJson = await createRes.json();
  assert.equal(createRes.status, 201);
  const paketId = createJson.data.id;

  const updateRes = await fetch(`${baseUrl}/api/paket/${paketId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ harga: 360000 })
  });
  const updateJson = await updateRes.json();
  assert.equal(updateRes.status, 200);
  assert.equal(updateJson.data.harga, 360000);

  const delRes = await fetch(`${baseUrl}/api/paket/${paketId}`, { method: 'DELETE' });
  assert.equal(delRes.status, 200);
});

test('CRUD API /api/register, /api/login, /api/users, dan /api/tagihan', async () => {
  const uniqueSuffix = Date.now();
  // REGISTER (Create user + initial tagihan)
  const regRes = await fetch(`${baseUrl}/api/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nama: 'Mahasiswa Uji',
      username: `uji_${uniqueSuffix}`,
      email: `uji_${uniqueSuffix}@gatein.id`,
      password: 'password123',
      no_hp: '081299998888',
      alamat: 'Jl. Kampus No. 1',
      paket_id: 2
    })
  });
  const regJson = await regRes.json();
  assert.equal(regRes.status, 201);
  const userId = regJson.data.id;

  // LOGIN SUKSES
  const loginOkRes = await fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: `uji_${uniqueSuffix}`, password: 'password123' })
  });
  const loginOkJson = await loginOkRes.json();
  assert.equal(loginOkRes.status, 200);
  assert.equal(loginOkJson.success, true);

  // LOGIN GAGAL
  const loginFailRes = await fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: `uji_${uniqueSuffix}`, password: 'salah' })
  });
  const loginFailJson = await loginFailRes.json();
  assert.equal(loginFailRes.status, 401);
  assert.equal(loginFailJson.success, false);

  // READ TAGIHAN USER
  const billRes = await fetch(`${baseUrl}/api/tagihan?user_id=${userId}`);
  const billJson = await billRes.json();
  assert.equal(billRes.status, 200);
  assert.equal(billJson.data.length, 1);
  const tagihanId = billJson.data[0].id;

  // UPDATE TAGIHAN -> LUNAS
  const payRes = await fetch(`${baseUrl}/api/tagihan/${tagihanId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status_bayar: 'Lunas' })
  });
  const payJson = await payRes.json();
  assert.equal(payRes.status, 200);
  assert.equal(payJson.data.status_bayar, 'Lunas');

  // DELETE USER (cascade deletes tagihan)
  const delUserRes = await fetch(`${baseUrl}/api/users/${userId}`, { method: 'DELETE' });
  assert.equal(delUserRes.status, 200);
});

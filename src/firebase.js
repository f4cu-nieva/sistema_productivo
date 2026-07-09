import { initializeApp } from 'firebase/app';
import { getDatabase, ref, get, set, remove } from 'firebase/database';

const firebaseConfig = {
  apiKey: 'AIzaSyBvA4wJIi03ZdjJthgAefbrLy1_-IBc4zg',
  authDomain: 'sistema-productivo.firebaseapp.com',
  databaseURL: 'https://sistema-productivo-default-rtdb.firebaseio.com',
  projectId: 'sistema-productivo',
  storageBucket: 'sistema-productivo.firebasestorage.app',
  messagingSenderId: '838825555307',
  appId: '1:838825555307:web:d7b28f68678fe3d3b7c82e',
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// Identificador fijo: mientras sea el mismo en todos tus dispositivos, ves los mismos datos
const USUARIO = 'facu';

const rutaDe = (key) =>
  ref(db, `usuarios/${USUARIO}/${key.replace(/[.#$/\[\]]/g, '_')}`);

window.storage = {
  async get(key) {
    const snap = await get(rutaDe(key));
    if (!snap.exists()) throw new Error('clave inexistente');
    return { key, value: snap.val() };
  },
  async set(key, value) {
    await set(rutaDe(key), value);
    return { key, value };
  },
  async delete(key) {
    await remove(rutaDe(key));
    return { key, deleted: true };
  },
};

// Firebase configuration and data-access layer for Titanstarline / Oceanic Supply
// Loaded as a module. Falls back to local-only mode (browser storage) if not configured.

    import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
    import {
      getFirestore, collection, doc, getDoc, getDocs, setDoc, addDoc,
      updateDoc, deleteDoc, onSnapshot, serverTimestamp, query, orderBy, limit
    } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
    import {
      getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged,
      EmailAuthProvider, reauthenticateWithCredential, updatePassword
    } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
    import {
      getStorage, ref, uploadBytes, getDownloadURL
    } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

    const firebaseConfig = {
      apiKey: "AIzaSyBMJGywTIWRAU58e-REeHz0aX_wDNBCa44",
      authDomain: "titanstarline.firebaseapp.com",
      projectId: "titanstarline",
      storageBucket: "titanstarline.firebasestorage.app",
      messagingSenderId: "587938627046",
      appId: "1:587938627046:web:203267c7f665139f7eaa27"
    };

    const isConfigured = firebaseConfig.apiKey !== "YOUR_API_KEY_HERE";
    let fb = { configured: false };

    if (isConfigured) {
      try {
        const app = initializeApp(firebaseConfig);
        const db = getFirestore(app);
        const auth = getAuth(app);
        const storage = getStorage(app);

        fb = {
          configured: true, db, auth, storage,

          // ── Products (real-time) ──────────────────────────
          subscribeProducts(cb) {
            return onSnapshot(collection(db, 'products'), snap => {
              const items = [];
              snap.forEach(d => items.push({ id: d.id, ...d.data() }));
              items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
              cb(items);
            }, err => console.warn('Firestore products listener error:', err));
          },
          async saveProduct(id, data) {
            if (id) return updateDoc(doc(db, 'products', id), data);
            return addDoc(collection(db, 'products'), data);
          },
          async deleteProduct(id) { return deleteDoc(doc(db, 'products', id)); },

          // ── Site settings (hero photo, logo) ──────────────
          subscribeSettings(cb) {
            return onSnapshot(doc(db, 'settings', 'site'), snap => cb(snap.exists() ? snap.data() : {}),
              err => console.warn('Firestore settings listener error:', err));
          },
          async saveSettings(data) { return setDoc(doc(db, 'settings', 'site'), data, { merge: true }); },

          // ── Image uploads → Storage, returns a public URL ─
          async uploadImage(file, path) {
            const r = ref(storage, path + '_' + Date.now() + '_' + file.name);
            await uploadBytes(r, file);
            return getDownloadURL(r);
          },

          // ── Lead capture (wholesale + general enquiry forms) ─
          async submitLead(colName, data) {
            return addDoc(collection(db, colName), { ...data, submittedAt: serverTimestamp() });
          },
          // ── Reports tab — live lists of submitted leads ──────
          subscribeLeads(colName, cb) {
            const q = query(collection(db, colName), orderBy('submittedAt', 'desc'), limit(100));
            return onSnapshot(q, snap => {
              const items = [];
              snap.forEach(d => items.push({ id: d.id, ...d.data() }));
              cb(items);
            }, err => console.warn('Firestore ' + colName + ' listener error:', err));
          },
          async deleteLead(colName, id) { return deleteDoc(doc(db, colName, id)); },

          // ── Lightweight engagement analytics ──────────────────
          async logEvent(name, meta) {
            return addDoc(collection(db, 'analyticsEvents'), {
              event: name, meta: meta || null, ts: serverTimestamp(),
            });
          },
          subscribeEvents(cb) {
            const q = query(collection(db, 'analyticsEvents'), orderBy('ts', 'desc'), limit(500));
            return onSnapshot(q, snap => {
              const items = [];
              snap.forEach(d => items.push(d.data()));
              cb(items);
            }, err => console.warn('Firestore analyticsEvents listener error:', err));
          },

          // ── Admin auth ─────────────────────────────────────
          async signIn(email, password) { return signInWithEmailAndPassword(auth, email, password); },
          async signOutAdmin() { return signOut(auth); },
          onAuthChange(cb) { return onAuthStateChanged(auth, cb); },
          // Changes the password of whoever is currently logged in.
          // Firebase requires a recent login for this, so it reauthenticates
          // with the current password first, then applies the new one.
          async changePassword(currentPassword, newPassword) {
            const user = auth.currentUser;
            if (!user) throw new Error('Not logged in.');
            const cred = EmailAuthProvider.credential(user.email, currentPassword);
            await reauthenticateWithCredential(user, cred);
            return updatePassword(user, newPassword);
          },
        };
      } catch (err) {
        console.error('Firebase failed to initialize — falling back to local mode.', err);
        fb = { configured: false };
      }
    }

    window.fb = fb;
    window.__firebaseReady = true;
    window.dispatchEvent(new CustomEvent('firebase-ready'));

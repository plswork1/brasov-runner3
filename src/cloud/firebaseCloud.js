/**
 * Firebase Authentication (Google or email) and Firestore saves.
 * Implements the two interfaces of account.js.
 *
 * Cloud layout: one document per account, `saves/{uid}` = {data: <the save document as JSON text>,
 * rev: <revision>, updatedAt: <server time>}. With the rules from the README only the owner can
 * read or write it. Whatever comes back is validated by `sanitizeState` like every other save.
 *
 * The shared leaderboard is one document per account, `scores/{uid}` = {name, score, updatedAt}:
 * everybody may read them, only the owner may write his own, with the name of his account and
 * only with a higher score (rules in the README).
 *
 * NOTE: this file has not been run against the real project with a real sign-in yet (a sign-in
 * needs the owner's Google account). The logic around it (account.js, scoreboard.js) is tested
 * with the mock; test this part once with your own account (README, "Conturi").
 */
export async function createFirebaseCloud(config, providers) {
  const [{ initializeApp }, A, F] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore/lite')]);
  const app = initializeApp(config);
  return firebaseServices(A, F, app, providers);
}

// Keep SDK calls injectable so the real adapter can be tested without opening a popup.
export function firebaseServices(A, F, app, providers) {
  // A standalone HTML file only needs password auth.
  const auth = globalThis.location?.protocol === 'file:' && !providers.includes('google')
    ? A.initializeAuth(app, { persistence: [A.browserLocalPersistence, A.inMemoryPersistence] })
    : A.getAuth(app);
  auth.languageCode = 'ro';
  const db = F.getFirestore(app);
  const ref = (uid) => F.doc(db, 'saves', uid);
  const scoreRef = (uid) => F.doc(db, 'scores', uid);
  // (never the e-mail address: the name is shown to everybody in the leaderboard)
  const toUser = (u) => {
    if (!u) return null;
    const provider = u.providerData?.find(p => p.providerId === 'google.com')?.providerId || u.providerData?.[0]?.providerId || '';
    return { uid: u.uid, name: u.displayName || 'Jucător', provider: provider === 'password' ? 'email' : provider.replace('.com', '') };
  };
  const makeProvider = (id) => {
    if (id === 'google') {
      const provider = new A.GoogleAuthProvider();
      provider.setCustomParameters?.({ prompt: 'select_account' });
      return provider;
    }
    if (id === 'apple') {
      const p = new A.OAuthProvider('apple.com');
      p.addScope('name');
      return p;
    }
    return null;
  };
  const reasonOf = (code) => ({
    'auth/popup-closed-by-user': 'cancelled',
    'auth/cancelled-popup-request': 'cancelled',
    'auth/user-cancelled': 'cancelled',
    'auth/network-request-failed': 'offline',
    'auth/popup-blocked': 'popup',
    'auth/operation-not-supported-in-this-environment': 'browser',
    'auth/account-exists-with-different-credential': 'other-provider',
    'auth/user-disabled': 'disabled',
    'auth/invalid-api-key': 'configuration',
    'auth/configuration-not-found': 'configuration',
    'auth/app-not-authorized': 'configuration',
    'auth/invalid-login-credentials': 'credentials',
    'auth/missing-password': 'credentials',
    'auth/unauthorized-domain': 'domain',
    'auth/operation-not-allowed': 'unavailable',
    'auth/invalid-email': 'address',
    'auth/invalid-credential': 'credentials',
    'auth/user-not-found': 'credentials',
    'auth/wrong-password': 'credentials',
    'auth/weak-password': 'weak',
    'auth/password-does-not-meet-requirements': 'weak',
    'auth/email-already-in-use': 'registration',
    'auth/too-many-requests': 'wait',
    'auth/web-storage-unsupported': 'storage',
  })[code] || 'error';

  return {
    auth: {
      providers,
      async init() {
        await auth.authStateReady?.();
      },
      onChange(cb) {
        // Wait for the first auth event before opening the welcome dialog. Do not
        // wait on a Firestore round trip, which can be slow on a mobile connection.
        return new Promise((resolve, reject) => {
          A.onAuthStateChanged(auth, (u) => {
            cb(toUser(u));
            resolve();
          }, reject);
        });
      },
      async signIn(id, credentials) {
        if (!providers.includes(id)) return { ok: false, reason: 'unavailable' };
        if (globalThis.navigator?.onLine === false) return { ok: false, reason: 'offline' };
        try {
          if (id === 'email') {
            const { password, mode } = credentials ?? {};
            const email = credentials?.email?.trim();
            if (!email) return { ok: false, reason: 'address' };
            if (mode === 'reset') {
              await A.sendPasswordResetEmail(auth, email);
            } else if (!password) {
              return { ok: false, reason: 'credentials' };
            } else if (mode === 'register') {
              const { user } = await A.createUserWithEmailAndPassword(auth, email, password);
              // Avoid using the address on the public leaderboard.
              // The account is already created. A profile sync failure must not prompt another signup.
              try {
                await A.updateProfile(user, { displayName: 'Jucător' });
                await user.getIdToken(true);
              } catch { /* Retry before the first score submission. */ }
            } else if (mode === 'login') {
              await A.signInWithEmailAndPassword(auth, email, password);
            } else {
              return { ok: false, reason: 'unavailable' };
            }
          } else {
            const provider = makeProvider(id);
            if (!provider) return { ok: false, reason: 'unavailable' };
            // Open synchronously from the tap. Cross-site redirect storage is blocked on iOS.
            await A.signInWithPopup(auth, provider);
          }
          return { ok: true };
        } catch (e) {
          if (credentials?.mode === 'reset' && e?.code === 'auth/user-not-found') return { ok: true };
          return { ok: false, reason: reasonOf(e?.code) };
        }
      },
      async signOut() {
        await A.signOut(auth);
      },
    },
    cloud: {
      async load(uid) {
        const snap = await F.getDoc(ref(uid));
        if (!snap.exists()) return null;
        try {
          const doc = JSON.parse(snap.data().data);
          return doc && typeof doc === 'object' ? doc : null;
        } catch {
          return null; // unreadable cloud copy: treated as "no save yet"
        }
      },
      async save(uid, doc) {
        const rev = Number.isFinite(doc?.sync?.rev) ? doc.sync.rev : 0;
        return F.runTransaction(db, async (tx) => {
          const snap = await tx.get(ref(uid));
          if (snap.exists() && (snap.data().rev || 0) > rev) {
            try {
              return { ok: false, conflict: JSON.parse(snap.data().data) };
            } catch {
              /* broken remote copy: overwrite it */
            }
          }
          tx.set(ref(uid), { data: JSON.stringify(doc), rev, updatedAt: F.serverTimestamp() });
          return { ok: true };
        });
      },
      // the shared leaderboard (see scoreboard.js)
      async topScores(n) {
        const snap = await F.getDocs(F.query(F.collection(db, 'scores'), F.orderBy('score', 'desc'), F.limit(n)));
        return snap.docs.map((d) => ({ uid: d.id, name: d.data().name, score: d.data().score }));
      },
      async submitScore(uid, { score }) {
        // The server rules require the row to carry exactly the name of the signed-in account.
        const current = auth.currentUser;
        if (current?.uid === uid && !current.displayName && current.providerData.some(p => p.providerId === 'password')) {
          await A.updateProfile(current, { displayName: 'Jucător' });
          await current.getIdToken(true);
        }
        const name = auth.currentUser?.uid === uid ? auth.currentUser.displayName : null;
        if (!name) throw new Error('no account name');
        return F.runTransaction(db, async (tx) => {
          const snap = await tx.get(scoreRef(uid));
          const old = snap.exists() ? Number(snap.data().score) || 0 : -1;
          if (score <= old) return { ok: false, best: old };
          tx.set(scoreRef(uid), { name, score, updatedAt: F.serverTimestamp() });
          return { ok: true, best: score };
        });
      },
    },
  };
}

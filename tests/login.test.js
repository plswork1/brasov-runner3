import test from 'node:test';
import assert from 'node:assert/strict';
import { AccountUI } from '../src/ui/accountScreen.js';
import { Account } from '../src/cloud/account.js';

test('Login modes pass the intended fields, reset without password and clear on exit', async () => {
  const calls = [];
  const node = () => ({
    classList:{toggle(){}}, hidden:false, textContent:'', value:'', events:{},
    appendChild(){}, setAttribute(){}, focus(){}, blur(){},
    addEventListener(name, fn){this.events[name]=fn;},
  });
  const nodes = new Map();
  const get = id => {
    if (!nodes.has(id)) nodes.set(id,node());
    return nodes.get(id);
  };
  const doc = globalThis.document;
  globalThis.document={createElement:node,getElementById:get};
  const form = get('email-form');
  form.elements={email:node(),password:node()};
  form.reset=()=>{form.elements.email.value='';form.elements.password.value='';};
  const auth={providers:['google','email'], signIn:async (provider,data)=>{
    calls.push([provider,data]);
    return {ok:true};
  }};
  try {
    const store={setSession(s){this.session=s;}};
    const account=new Account({store,auth,cloud:{}});
    const ui=new AccountUI({account,ui:{h:{}}});
    for (const mode of ['login','register','reset']) {
      ui.show(true);
      ui.setEmailMode(mode);
      assert.equal(form.elements.password.disabled,mode==='reset');
      assert.equal(get('btn-login-guest').hidden,false);
      form.elements.email.value='  test@example.invalid ';
      if(mode!=='reset') form.elements.password.value='TestOnly123';
      form.events.submit({preventDefault(){}});
      await new Promise(resolve=>setImmediate(resolve));
      assert.deepEqual(calls.at(-1),['email',{mode,email:'test@example.invalid',password:mode==='reset'?'':'TestOnly123'}]);
      assert.equal(form.elements.password.value,'');
      assert.equal(ui.open,mode==='reset');
    }
    await ui.signIn('google');
    assert.deepEqual(calls.at(-1),['google',undefined]);
    account.playAsGuest();
    assert.deepEqual(store.session,{welcomed:true});
  } finally { globalThis.document=doc; }
});
import { firebaseServices } from '../src/cloud/firebaseCloud.js';

function fakeSdk() {
  const calls = [];
  const auth = { currentUser: null };
  let listener;
  const sdk = {
    getAuth: () => auth,
    onAuthStateChanged(_auth, next) { listener = next; },
    GoogleAuthProvider: class {},
    async signInWithPopup(client, provider) { calls.push(['google', client === auth, provider instanceof sdk.GoogleAuthProvider]); },
    async sendPasswordResetEmail(_auth, email) { calls.push(['reset', email]); },
    async signInWithEmailAndPassword(_auth, email, password) { calls.push(['login', email, password]); },
    async createUserWithEmailAndPassword(_auth, email) {
      calls.push(['register', email]);
      return { user: { getIdToken: async force => calls.push(['refresh', force]) } };
    },
    async updateProfile(_user, profile) { calls.push(['profile', profile.displayName]); },
  };
  return { calls, sdk, emit: (u) => listener(u), cloud: firebaseServices(sdk, {getFirestore(){}}, {}, ['google', 'email']) };
}

test('Firebase waits for restored phone session and never uses an email as a default display name', async () => {
  const { cloud, emit } = fakeSdk();
  const events = [];
  const restoring = cloud.auth.onChange(user => events.push(user));
  emit({ uid: 'abc', email: 'private@example.invalid', providerData: [{providerId:'password'}] });
  await restoring;
  emit(null);
  assert.deepEqual(events,[{uid:'abc',provider:'email',name:'Jucător'},null]);
});

test('Firebase opens Google popup in the tap callback, selects the requested password method, and rejects hidden providers', async () => {
  const { cloud, calls } = fakeSdk();
  const google = cloud.auth.signIn('google');
  assert.deepEqual(calls, [['google', true, true]]);
  assert.ok((await google).ok);
  for (const mode of ['login','register','reset']) {
    assert.ok((await cloud.auth.signIn('email', {mode,email:'  test@example.invalid ',password:'placeholder'})).ok);
  }
  assert.deepEqual(calls.slice(1),[
    ['login','test@example.invalid','placeholder'],
    ['register','test@example.invalid'],
    ['profile','Jucător'],
    ['refresh',true],
    ['reset','test@example.invalid'],
  ]);
  assert.deepEqual(await cloud.auth.signIn('apple'),{ok:false,reason:'unavailable'});
});

test('Blocked popups, provider configuration, bad credentials and reset errors have safe outcomes', async () => {
  const { cloud, sdk } = fakeSdk();
  for (const [code, reason] of [['auth/popup-blocked','popup'],['auth/unauthorized-domain','domain'],['auth/operation-not-allowed','unavailable']]) {
    sdk.signInWithPopup = async () => { throw { code }; };
    assert.deepEqual(await cloud.auth.signIn('google'),{ok:false,reason});
  }
  const credentials = { mode:'login',email:'test@example.invalid',password:'placeholder' };
  sdk.signInWithEmailAndPassword = async () => { throw {code:'auth/invalid-credential'}; };
  assert.deepEqual(await cloud.auth.signIn('email', credentials),{ok:false,reason:'credentials'});
  sdk.sendPasswordResetEmail = async () => { throw {code:'auth/user-not-found'}; };
  assert.deepEqual(await cloud.auth.signIn('email',{...credentials,mode:'reset'}),{ok:true});
});

test('Guest-only mode opens a separate profile when an old signed-in save is present', async () => {
  const store = {
    profile:'u.prev',
    switchProfile(id) {this.profile=id;},
    setSession(s) {this.session=s;},
  };
  const account = new Account({store,auth:null,cloud:null});
  await account.start();
  assert.equal(store.profile,'guest');
  assert.equal(store.session.name,'');
});

import { loginProviders } from '../src/cloud/config.js';
test('login methods follow launch context and never offer passwords on insecure LAN pages', () => {
  assert.deepEqual(loginProviders({protocol:'file:',secure:true}),['email']);
  assert.deepEqual(loginProviders({protocol:'https:',secure:true}),['google','email']);
  assert.deepEqual(loginProviders({protocol:'http:',secure:true}),['google','email']);
  assert.deepEqual(loginProviders({protocol:'http:',secure:false}),[]);
  assert.deepEqual(loginProviders({protocol:'https:',secure:true,native:true}),['email']);
  assert.deepEqual(loginProviders({protocol:'file:',noauth:true}),[]);
});

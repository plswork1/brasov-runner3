import { PROVIDER_NAMES } from '../cloud/config.js';
import { h, onTap } from './dom.js';

/**
 * The sign-in screen (Google, e-mail or guest), the account panel (who is
 * signed in, is the progress in the account, sign out) and the small account button of the menu.
 *
 * @param o.account  Account (cloud/account.js)
 * @param o.ui       UI (toasts)
 * @param o.demo     true when the fake test accounts are used (?mockauth)
 */
const REASONS = {
  domain: 'Acest site nu este încă autorizat pentru Google. Încearcă prin e-mail sau joacă drept invitat.',
  browser: 'Deschide jocul direct în Safari sau Chrome pentru conectare.',
  configuration: 'Conectarea nu este configurată pentru acest site. Poți continua ca invitat.',
  'other-provider': 'Adresa are deja un cont. Folosește metoda cu care te-ai conectat prima dată.',
  disabled: 'Acest cont este dezactivat.',
  logout: 'Deconectarea a eșuat. Contul tău este încă deschis. Încearcă din nou.',
  address: 'Verifică adresa de e-mail.',
  credentials: 'Verifică e-mailul și parola sau cere resetarea parolei.',
  weak: 'Alege o parolă mai puternică, de cel puțin 6 caractere.',
  registration: 'Nu am putut crea contul. Încearcă să te conectezi sau să resetezi parola.',
  wait: 'Prea multe încercări. Revino în câteva minute.',
  storage: 'Permite stocarea datelor pentru acest site sau joacă drept invitat.',
  cancelled: 'Conectarea a fost anulată.',
  offline: 'Nu există conexiune la internet. Poți juca și ca invitat.',
  popup: 'Fereastra Google a fost blocată. Deschide jocul în Safari sau Chrome și permite ferestrele pop-up pentru acest site.',
  unavailable: 'Această metodă de conectare nu este activată încă.',
  busy: 'O conectare este deja în curs.',
  error: 'Conectarea nu a reușit. Încearcă din nou.',
};
const STATUS = {
  syncing: 'Se sincronizează cu contul…',
  synced: 'Progresul este salvat în cont ✓',
  offline: 'Sincronizarea nu este disponibilă. Progresul rămâne pe dispozitiv.',
  guest: '',
};

export class AccountUI {
  constructor({ account, ui, sfx, demo = false }) {
    this.account = account;
    this.ui = ui;
    this.sfx = sfx;
    this.demo = demo;
    const $ = (id) => document.getElementById(id);
    this.el = {
      start: $('screen-start'),
      screen: $('screen-login'),
      back: $('btn-login-back'),
      title: $('login-title'),
      text: $('login-text'),
      buttons: $('login-buttons'),
      form: $('email-form'),
      passwordLabel: $('password-label'),
      submit: $('email-submit'),
      switchMode: $('email-switch'),
      reset: $('email-reset'),
      guest: $('btn-login-guest'),
      box: $('account-box'),
      name: $('account-name'),
      status: $('account-status'),
      logout: $('btn-logout'),
      note: $('login-note'),
      msg: $('login-msg'),
      chip: $('btn-account'),
      chipText: $('account-chip-text'),
    };
    this.open = false;
    this.emailMode = null;
    this.localFile = globalThis.location?.protocol === 'file:';
    this.showUnavailable = !new URLSearchParams(globalThis.location?.search).has('noauth');
    const { form, switchMode, reset } = this.el;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (this.account.busy || !this.emailMode) return;
      this.signIn('email', {
        email: form.elements.email.value.trim(),
        password: this.emailMode === 'reset' ? '' : form.elements.password.value,
        mode: this.emailMode,
      });
    });
    onTap(switchMode, () => this.setEmailMode(this.emailMode === 'login' ? 'register' : 'login'));
    onTap(reset, () => this.setEmailMode('reset'));
    this.providerButtons = account.providers.map((id) => {
      const b = h('button', { class: `btn login-btn ${id}`, attrs: { type: 'button', 'data-provider': id } }, [
        h('span', { class: 'login-ico', text: (PROVIDER_NAMES[id] ?? id).charAt(0) }),
        h('span', { text: `Continuă cu ${PROVIDER_NAMES[id] ?? id}` }),
      ]);
      onTap(b, () => id === 'email' ? this.setEmailMode('login') : this.signIn(id));
      this.el.buttons.appendChild(b);
      return b;
    });
    onTap(this.el.guest, () => {
      this.account.playAsGuest();
      this.close();
    });
    onTap(this.el.back, () => this.emailMode ? this.setEmailMode(null) : this.close());
    onTap(this.el.logout, () => this.signOut());
    onTap(this.el.chip, () => this.show());
    this.refresh();
  }

  /** Open the screen. `welcome`: first start (no back button, "how do you want to play?"). */
  show(welcome = false) {
    this.sfx?.tap?.();
    this.welcome = welcome;
    this.open = true;
    this.el.msg.hidden = true;
    this.el.start.hidden = true;
    this.el.screen.hidden = false;
    this.refresh();
  }

  setEmailMode(mode) {
    this.emailMode = mode;
    const e = this.el;
    e.msg.hidden = true;
    e.form.hidden = !mode;
    const password = e.form.elements.password;
    password.value = '';
    password.disabled = mode === 'reset';
    password.minLength = mode === 'register' ? 6 : 1;
    password.autocomplete = mode === 'register' ? 'new-password' : 'current-password';
    password.placeholder = mode === 'register' ? 'Minimum 6 caractere' : '';
    e.passwordLabel.hidden = mode === 'reset';
    e.submit.textContent = mode === 'reset' ? 'Trimite linkul' : mode === 'register' ? 'Creează contul' : 'Conectează-te';
    e.switchMode.textContent = mode === 'login' ? 'Creează un cont' : 'Am deja cont';
    e.reset.hidden = mode !== 'login';
    this.refresh();
    if (mode) e.form.elements.email.focus();
  }

  close() {
    if (!this.open) return;
    this.open = false;
    this.el.form.reset();
    this.setEmailMode(null);
    this.el.screen.hidden = true;
    this.el.start.hidden = false;
    this.ui.h.onMenuShown?.();
  }

  /** A run starts etc.: just get out of the way. */
  closeSilently() {
    this.open = false;
    this.el.form.reset();
    this.setEmailMode(null);
    this.el.screen.hidden = true;
  }

  async signIn(provider, credentials) {
    if (this.account.busy) return;
    this.setBusy(true);
    this.el.form.elements.password.blur();
    this.el.form.elements.email.blur();
    const res = await this.account.signIn(provider, credentials);
    this.setBusy(false);
    if (!res.ok) {
      this.sfx?.deny?.();
      this.el.form.elements.password.value = '';
      this.el.msg.textContent = REASONS[res.reason] ?? REASONS.error;
      this.el.msg.hidden = false;
      this.el.msg.scrollIntoView?.({ block: 'nearest' });
      return;
    }
    if (credentials?.mode === 'reset') {
      this.setEmailMode('login');
      this.el.form.elements.email.blur();
      this.el.msg.textContent = 'Dacă există un cont, vei primi un link de resetare. Verifică și Spam.';
      this.el.msg.hidden = false;
      return;
    }
    this.close(); // the result (progress loaded / carried over) is announced by a toast
  }

  async signOut() {
    this.setBusy(true);
    const result = await this.account.signOut();
    this.setBusy(false);
    this.refresh();
    if (!result.ok) {
      this.el.msg.textContent = REASONS[result.reason] ?? REASONS.logout;
      this.el.msg.hidden = false;
    }
  }

  setBusy(busy) {
    for (const b of [...this.providerButtons, this.el.submit, this.el.switchMode, this.el.reset, this.el.guest, this.el.logout, this.el.back]) b.disabled = busy;
    if (busy) {
      this.el.msg.textContent = 'Se conectează…';
      this.el.msg.hidden = false;
    } else if (this.el.msg.textContent === 'Se conectează…') this.el.msg.hidden = true;
  }

  /** Bring the screen and the menu button in line with who is signed in. */
  refresh() {
    const a = this.account;
    const e = this.el;
    const user = a.user;
    // menu button
    e.chip.hidden = !a.available && !this.showUnavailable;
    e.chipText.textContent = user ? user.name : a.available ? 'Invitat · Conectează-te' : 'Invitat';
    e.chip.classList.toggle('in', !!user);
    e.chip.classList.toggle('warn', !!user && a.status === 'offline');
    if (!this.open) return;
    e.back.hidden = this.welcome && !user && !this.emailMode;
    e.form.hidden = !!user || !this.emailMode;
    e.buttons.hidden = !!user || !!this.emailMode || !a.available;
    e.guest.hidden = !!user;
    e.box.hidden = !user;
    if (user) {
      e.title.textContent = 'Contul tău';
      e.text.textContent = '';
      e.name.textContent = `${user.name}${PROVIDER_NAMES[user.provider] ? ` · ${PROVIDER_NAMES[user.provider]}` : ''}`;
      e.status.textContent = STATUS[a.status] ?? '';
    } else if (!a.available) {
      e.title.textContent = 'Mod invitat';
      e.text.textContent = this.localFile
        ? 'Pentru conectare pe PC, deschide Porneste-Brasov-Runner.cmd din folderul jocului.'
        : 'Conectarea cere o conexiune securizată. Folosește HTTPS sau localhost pe PC.';
    } else {
      e.title.textContent = this.welcome ? 'Bine ai venit!' : 'Conectează-te';
      e.text.textContent = 'Cu un cont poți continua pe alt dispozitiv. Dacă ai un cont nou, copiem în el progresul de invitat.';
    }
    if (this.localFile && a.available && !user && !this.emailMode && !this.demo) {
      e.text.textContent = 'Te poți conecta prin e-mail aici. Pentru Google pe PC, deschide Porneste-Brasov-Runner.cmd din folderul jocului.';
    }
    if (!user && this.emailMode) {
      e.title.textContent = this.emailMode === 'register' ? 'Cont nou' : this.emailMode === 'reset' ? 'Resetare parolă' : 'E-mail';
      e.text.textContent = this.emailMode === 'reset' ? 'Introdu adresa contului tău.' : '';
    }
    e.note.textContent = this.demo
      ? 'Mod demonstrativ: acestea sunt conturi de test, nimic nu părăsește dispozitivul.'
      : user ? 'Numele și recordul tău apar în clasament.' : 'Ca invitat, progresul rămâne pe acest dispozitiv.';
  }
}

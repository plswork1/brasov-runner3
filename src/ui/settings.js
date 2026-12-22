import './settings.css';
import { h, onTap } from './dom.js';
import { TEST_ACTIONS } from '../logic/testAccount.js';
import { isAdmin } from '../logic/admin.js';

/**
 * The settings screen (from the menu or from the pause screen). The markup is in index.html.
 * @param o.apply       () => void: the sound and the game follow the saved settings
 * @param o.onAccount   open the sign-in screen
 * @param o.runTest     (action) => void: apply a prepared account (admin only)
 */
export class SettingsScreen {
  constructor({ meta, ui, sfx, apply, onAccount, runTest }) {
    Object.assign(this, { meta, ui, sfx, apply, runTest });
    const $ = (id) => document.getElementById(id);
    this.$ = $;
    this.screen = $('screen-settings');
    this.from = null; // the screen under this one: start or pause
    onTap($('btn-settings'), () => this.show($('screen-start')));
    onTap($('btn-settings-pause'), () => this.show($('screen-pause')));
    onTap($('btn-settings-back'), () => this.close());
    onTap($('btn-settings-account'), () => { this.close(); onAccount(); });
    onTap($('btn-settings-hints'), () => {
      this.meta.setSetting('hints', 0);
      this.ui.toast('Indicațiile apar din nou în următoarele curse.', 'good');
    });
    for (const [id, key] of [['set-music', 'musicVol'], ['set-sfx', 'sfxVol']]) {
      const input = $(id);
      // heard while dragging, written once at the end
      input.addEventListener('input', () => {
        $(`${id}-out`).textContent = `${input.value}%`;
        this.sfx.setVolume(key === 'musicVol' ? 'music' : 'sfx', input.value / 100);
      });
      input.addEventListener('change', () => {
        this.meta.setSetting(key, Number(input.value));
        if (key === 'sfxVol') this.sfx.claim();
      });
    }
    for (const [id, key] of [['set-vibrate', 'vibrate'], ['set-battery', 'battery']]) {
      onTap($(id), () => {
        this.meta.setSetting(key, !this.meta.settings[key]);
        this.sfx.tap();
        this.apply();
        this.refresh();
      });
    }
    $('set-vibrate-note').hidden = typeof navigator.vibrate === 'function';

    // Esc goes back one step (it must not resume the run under this screen)
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || this.screen.hidden) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      this.close();
    }, true);

    const form = $('admin-form');
    onTap($('btn-admin'), () => {
      form.hidden = !form.hidden;
      if (!form.hidden) form.scrollIntoView({ block: 'center' });
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (this.checking) return;
      this.checking = true;
      const { user, pin } = form.elements;
      const ok = await isAdmin(user.value, pin.value).catch(() => false);
      this.checking = false;
      pin.value = '';
      if (this.screen.hidden || this.from !== $('screen-start')) return;
      $('admin-msg').hidden = ok;
      if (!ok) return this.sfx.deny();
      form.reset();
      form.hidden = true;
      this.meta.setSetting('admin', true);
      this.runTest(TEST_ACTIONS.all);
    });
    for (const action of Object.values(TEST_ACTIONS)) {
      $('admin-actions').append(onTap(h('button', { attrs: { type: 'button' } }, [h('b', { text: action.name }), h('small', { text: action.note })]), () => this.runTest(action)));
    }
  }

  show(from) {
    this.sfx.tap();
    this.from = from;
    from.hidden = true;
    this.screen.hidden = false;
    this.refresh();
    this.screen.firstElementChild.scrollTop = 0;
  }

  close() {
    if (this.screen.hidden) return;
    this.closeSilently();
    this.from.hidden = false;
    if (this.from.id === 'screen-start') this.ui.h.onMenuShown?.();
  }

  closeSilently() {
    const { $ } = this;
    this.screen.hidden = true;
    $('admin-form').reset();
    $('admin-form').hidden = $('admin-msg').hidden = true;
  }

  refresh() {
    const { $ } = this;
    const s = this.meta.settings;
    for (const [id, value] of [['set-music', s.musicVol], ['set-sfx', s.sfxVol]]) {
      $(id).value = value;
      $(`${id}-out`).textContent = `${value}%`;
    }
    $('set-vibrate').setAttribute('aria-checked', String(s.vibrate));
    $('set-battery').setAttribute('aria-checked', String(s.battery));
    // the account and the prepared states never change during a run
    const menu = this.from?.id === 'screen-start';
    $('settings-account').hidden = !menu || $('btn-account').hidden;
    $('settings-account-name').textContent = $('account-chip-text').textContent;
    $('btn-admin').hidden = !menu || s.admin;
    $('settings-admin').hidden = !menu || !s.admin;
  }
}

import { TEST_ACTIONS } from '../logic/testAccount.js';
import { h, onTap } from './dom.js';

/** Applies a prepared account to the current profile (test edition, or the admin key in the settings). */
export function testRunner({ ui, store, meta, game }) {
  return action => {
    meta.sync();
    store.update(action.run);
    meta.sync();
    game.applyCosmetics();
    game.toMenu();
    ui.toast(`Test: ${action.name}. Gata!`, 'good');
  };
}

/** Test edition only: a button on the menu with prepared accounts. */
export function addTestPanel({ ui, store, meta, game }) {
  const apply = testRunner({ ui, store, meta, game });
  if (store.status.loaded === 'fresh') { store.update(TEST_ACTIONS.all.run); game.applyCosmetics(); game.toMenu(); }
  const list = h('div', { class:'test-list' });
  list.hidden = true;
  for (const action of Object.values(TEST_ACTIONS)) {
    list.append(onTap(h('button', { attrs:{ type:'button' } }, [h('b', { text:action.name }), h('small', { text:action.note })]), () => {
      list.hidden = true;
      apply(action);
    }));
  }
  const open = onTap(h('button', { class:'test-open', text:'TEST', attrs:{ type:'button' } }), () => { list.hidden = !list.hidden; });
  ui.el.start.append(h('div', { class:'test-panel' }, [open, list]));
}

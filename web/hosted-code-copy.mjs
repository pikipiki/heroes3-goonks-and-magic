import {createUIElement, createUIField} from './ui/material-components.mjs';

export function createHostedCodeCopy(french) {
  const element = document.createElement('div');
  element.className = 'hosted-personal-code';
  const button = createUIElement('button');
  button.type = 'button';
  button.dataset.nativeClick = '';
  button.textContent = french ? 'Copier mon code personnel' : 'Copy my personal code';

  const help = document.createElement('small');
  help.textContent = french ? 'Pour reprendre ta place sur un autre appareil. Garde ce code pour toi.' :
    'Use this to resume your seat on another device. Keep this code private.';

  const status = document.createElement('small');
  status.setAttribute('role', 'status');
  element.append(button, help, status);

  let code = '', revision = 0;
  let fallback;
  function removeFallback() {
    if (!fallback) return;
    fallback.input.value = '';
    fallback.element.remove();
    fallback = undefined;
  }
  function showFallback() {
    if (!fallback) {
      fallback = createUIField({type:'text'});
      const {input} = fallback;
      input.readOnly = true;
      input.spellcheck = false;
      input.autocomplete = 'off';
      input.dir = 'ltr';
      input.setAttribute('aria-label', french ? 'Code personnel de reprise' : 'Personal resume code');
      element.insertBefore(fallback.element, status);
    }
    fallback.input.value = code;
    fallback.input.focus();
    fallback.input.select();
  }

  function setCode(value = '') {
    if (value === code) return;
    code = value;
    revision++;
    status.textContent = '';
    removeFallback();
  }
  async function copy() {
    if (!code) return;
    const attempt = ++revision;
    try {
      await navigator.clipboard.writeText(code);
      if (attempt !== revision) return;
      removeFallback();
      status.textContent = french ? 'Code personnel copié.' : 'Personal code copied.';
    } catch {
      if (attempt !== revision || !element.isConnected) return;
      showFallback();
      status.textContent = french ? 'Copie le code sélectionné.' : 'Copy the selected code.';
    }
  }

  return {element, button, setCode, copy};
}

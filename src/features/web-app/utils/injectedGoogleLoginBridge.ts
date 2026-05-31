export const GOOGLE_SIGN_IN_BUTTON_SELECTOR = '.google-signin-button';

export const injectedGoogleLoginBridge = `
(function () {
  var sourceSelector = '${GOOGLE_SIGN_IN_BUTTON_SELECTOR}';
  var nativeButtonId = 'aistudyroom-native-google-login-button';
  var styleId = 'aistudyroom-native-google-login-style';

  function postLoginPressed() {
    window.ReactNativeWebView.postMessage(JSON.stringify({
      type: 'NATIVE_GOOGLE_LOGIN_PRESSED'
    }));
  }

  function ensureStyles() {
    if (document.getElementById(styleId)) {
      return;
    }

    var style = document.createElement('style');
    style.id = styleId;
    style.textContent = [
      '#' + nativeButtonId + ' {',
      '  align-items: center;',
      '  background: #ffffff;',
      '  border: 1px solid #cbd5e1;',
      '  border-radius: 8px;',
      '  color: #0f172a;',
      '  cursor: pointer;',
      '  display: flex;',
      '  font: 600 15px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '  justify-content: center;',
      '  min-height: 44px;',
      '  padding: 0 16px;',
      '  width: 100%;',
      '}',
      '#' + nativeButtonId + ':active { background: #f1f5f9; }',
      '#' + nativeButtonId + '[disabled] { cursor: wait; opacity: 0.7; }'
    ].join('\\n');
    document.head.appendChild(style);
  }

  function mountNativeButton() {
    var webButton = document.querySelector(sourceSelector);

    if (!webButton || document.getElementById(nativeButtonId)) {
      return;
    }

    ensureStyles();

    var nativeButton = document.createElement('button');
    nativeButton.id = nativeButtonId;
    nativeButton.type = 'button';
    nativeButton.textContent = webButton.textContent && webButton.textContent.trim()
      ? webButton.textContent.trim()
      : 'Continue with Google';
    nativeButton.addEventListener('click', postLoginPressed);

    webButton.setAttribute('aria-hidden', 'true');
    webButton.style.display = 'none';
    webButton.parentNode.insertBefore(nativeButton, webButton);
  }

  mountNativeButton();

  if (!window.__aiStudyRoomGoogleLoginObserver) {
    window.__aiStudyRoomGoogleLoginObserver = new MutationObserver(mountNativeButton);
    window.__aiStudyRoomGoogleLoginObserver.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }
})();
true;
`;

export function createGoogleLoginButtonStateScript(params: {
  disabled: boolean;
  hidden: boolean;
  label: string;
}): string {
  return `
(function () {
  var button = document.getElementById('aistudyroom-native-google-login-button');
  if (!button) {
    true;
    return;
  }

  button.disabled = ${JSON.stringify(params.disabled)};
  button.style.display = ${JSON.stringify(params.hidden ? 'none' : 'flex')};
  button.textContent = ${JSON.stringify(params.label)};
})();
true;
`;
}

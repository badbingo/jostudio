(function () {
  'use strict';

  var root = document.documentElement;
  var langButton = document.getElementById('lang-switch');
  var defaultMeta = {
    zh: {
      title: 'Wheel of Life · 把呼吸留给自己',
      description: 'Wheel of Life 是你的日常冥想与宠物陪伴空间。用 1、3、5 分钟练习回到当下，和小光一起成长。',
      close: '关闭截图'
    },
    en: {
      title: 'Wheel of Life · A moment back to yourself',
      description: 'Wheel of Life brings everyday meditation and a growing companion together. Practice for one, three, or five minutes and return to the present.',
      close: 'Close screenshot'
    }
  };

  function storedLanguage() {
    try {
      var saved = window.localStorage.getItem('wol-site-language');
      if (saved === 'zh' || saved === 'en') return saved;
    } catch (error) {
      // Storage may be unavailable in private or embedded browsers.
    }
    return navigator.language && navigator.language.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
  }

  function setLanguage(language, persist) {
    var isEnglish = language === 'en';
    root.lang = isEnglish ? 'en' : 'zh-CN';

    document.querySelectorAll('[data-zh][data-en]').forEach(function (element) {
      var value = element.getAttribute(isEnglish ? 'data-en' : 'data-zh');
      if (value === null) return;
      var lines = value.split(/\\n|\n/);
      if (lines.length > 1) {
        element.replaceChildren();
        lines.forEach(function (part, index) {
          if (index > 0) element.appendChild(document.createElement('br'));
          element.appendChild(document.createTextNode(part));
        });
      } else {
        element.textContent = value;
      }
    });

    document.querySelectorAll('[data-aria-zh][data-aria-en]').forEach(function (element) {
      var label = element.getAttribute(isEnglish ? 'data-aria-en' : 'data-aria-zh');
      if (label !== null) element.setAttribute('aria-label', label);
    });

    langButton.textContent = isEnglish ? '中' : 'EN';
    langButton.setAttribute('aria-label', isEnglish ? '切换到中文' : 'Switch to English');
    langButton.setAttribute('title', isEnglish ? '切换到中文' : 'Switch to English');
    document.title = defaultMeta[language].title;
    var metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) metaDescription.setAttribute('content', defaultMeta[language].description);

    var closeButton = document.getElementById('dialog-close');
    if (closeButton) closeButton.setAttribute('aria-label', defaultMeta[language].close);

    var activeTrigger = document.querySelector('.screen-open[aria-expanded="true"]');
    if (activeTrigger) updateDialogCaption(activeTrigger);

    if (persist) {
      try {
        window.localStorage.setItem('wol-site-language', language);
      } catch (error) {
        // The language still applies for this page view.
      }
    }
  }

  langButton.addEventListener('click', function () {
    setLanguage(root.lang === 'en' ? 'zh' : 'en', true);
  });

  var dialog = document.getElementById('shot-dialog');
  var dialogImage = document.getElementById('dialog-image');
  var dialogCaption = document.getElementById('shot-caption');
  var dialogClose = document.getElementById('dialog-close');
  var activeScreenTrigger = null;

  function updateDialogCaption(trigger) {
    var language = root.lang === 'en' ? 'en' : 'zh';
    var caption = trigger.getAttribute('data-caption-' + language) || '';
    dialogCaption.textContent = caption;
    dialogImage.alt = caption;
  }

  document.querySelectorAll('.screen-open').forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      activeScreenTrigger = trigger;
      dialogImage.src = trigger.getAttribute('data-image');
      updateDialogCaption(trigger);
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        window.location.href = trigger.getAttribute('data-image');
      }
    });
  });

  dialogClose.addEventListener('click', function () {
    dialog.close();
  });

  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) {
      var rect = dialog.getBoundingClientRect();
      var outside = event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom;
      if (outside) dialog.close();
    }
  });

  dialog.addEventListener('close', function () {
    dialogImage.removeAttribute('src');
    if (activeScreenTrigger) activeScreenTrigger.focus();
  });

  setLanguage(storedLanguage(), false);
})();

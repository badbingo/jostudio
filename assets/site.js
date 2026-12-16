(function () {
  "use strict";

  var root = document.documentElement;
  var langButton = document.querySelector("[data-lang-switch]");
  var storageKey = "jo-site-language";

  function getLanguage() {
    try {
      var saved = localStorage.getItem(storageKey);
      if (saved === "zh" || saved === "en") return saved;
    } catch (error) { /* Storage can be unavailable in private browsing. */ }
    return navigator.language && navigator.language.toLowerCase().indexOf("zh") === 0 ? "zh" : "en";
  }

  function applyLanguage(language, persist) {
    var isEnglish = language === "en";
    root.lang = isEnglish ? "en" : "zh-CN";
    if (langButton) {
      langButton.textContent = isEnglish ? "中" : "EN";
      langButton.setAttribute("aria-label", isEnglish ? "切换到中文" : "Switch to English");
      langButton.title = isEnglish ? "切换到中文" : "Switch to English";
    }

    document.querySelectorAll("[data-title-zh]").forEach(function (node) {
      var title = node.getAttribute(isEnglish ? "data-title-en" : "data-title-zh");
      if (title) document.title = title;
    });
    document.querySelectorAll("meta[data-description-zh]").forEach(function (node) {
      var description = node.getAttribute(isEnglish ? "data-description-en" : "data-description-zh");
      if (description) node.setAttribute("content", description);
    });
    document.querySelectorAll("[data-alt-zh]").forEach(function (node) {
      var alt = node.getAttribute(isEnglish ? "data-alt-en" : "data-alt-zh");
      if (alt !== null) node.setAttribute("alt", alt);
    });
    document.querySelectorAll("[data-aria-zh]").forEach(function (node) {
      var label = node.getAttribute(isEnglish ? "data-aria-en" : "data-aria-zh");
      if (label !== null) node.setAttribute("aria-label", label);
    });

    if (persist) {
      try { localStorage.setItem(storageKey, language); } catch (error) { /* Non-persistent fallback. */ }
    }
  }

  if (langButton) {
    langButton.addEventListener("click", function () {
      applyLanguage(root.lang === "en" ? "zh" : "en", true);
    });
  }
  applyLanguage(getLanguage(), false);

  var dialog = document.getElementById("shot-dialog");
  if (dialog) {
    var dialogImage = dialog.querySelector("img");
    var dialogCaption = dialog.querySelector("figcaption");
    var dialogClose = dialog.querySelector(".dialog-close");
    var activeTrigger = null;

    function captionFor(trigger) {
      var language = root.lang === "en" ? "en" : "zh";
      return trigger.getAttribute("data-caption-" + language) || "";
    }

    document.querySelectorAll("[data-lightbox]").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        activeTrigger = trigger;
        var full = trigger.getAttribute("data-full") || trigger.querySelector("img").src;
        var caption = captionFor(trigger);
        dialogImage.src = full;
        dialogImage.alt = caption;
        dialogCaption.textContent = caption;
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          window.location.href = full;
        }
      });
    });

    if (dialogClose) {
      dialogClose.addEventListener("click", function () { dialog.close(); });
    }
    dialog.addEventListener("click", function (event) {
      if (event.target !== dialog) return;
      var rect = dialog.getBoundingClientRect();
      var outside = event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom;
      if (outside) dialog.close();
    });
    dialog.addEventListener("close", function () {
      dialogImage.removeAttribute("src");
      if (activeTrigger) activeTrigger.focus();
    });
  }
})();

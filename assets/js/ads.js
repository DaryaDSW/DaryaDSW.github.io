/* Diz studio webkos — страница «Разместить рекламу»:
   переключение прайса «Частным лицам / Рекламным агентствам» и отправка заявки */
(function () {
  'use strict';

  var EMAIL = 'daxadronova@yandex.ru';
  var ENDPOINT = 'https://formsubmit.co/ajax/' + EMAIL;
  var METRIKA_ID = 115173753;

  function reachGoal(name) {
    if (typeof window.ym === 'function') {
      try { window.ym(METRIKA_ID, 'reachGoal', name); } catch (e) {}
    }
  }

  /* ---------- Табы прайса + синхронизация с вопросом «Кто вы?» ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-price-tab]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[data-price-panel]'));
  var radios = Array.prototype.slice.call(document.querySelectorAll('input[name="who"]'));

  function showPanel(kind) {
    tabs.forEach(function (tab) {
      var on = tab.getAttribute('data-price-tab') === kind;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
    });
    panels.forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-price-panel') !== kind;
    });
  }

  function syncRadio(kind) {
    radios.forEach(function (radio) {
      var isPerson = radio.value === 'Частное лицо';
      radio.checked = kind === 'person' ? isPerson : !isPerson;
    });
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var kind = tab.getAttribute('data-price-tab');
      showPanel(kind);
      syncRadio(kind);
    });
  });
  radios.forEach(function (radio) {
    radio.addEventListener('change', function () {
      if (!radio.checked) return;
      showPanel(radio.value === 'Частное лицо' ? 'person' : 'agency');
    });
  });

  /* ---------- Форма заявки ---------- */
  var form = document.getElementById('lead-form');
  if (!form) return;

  var successBox = document.getElementById('form-success');
  var resetBtn = document.getElementById('reset-form');
  var errorBox = document.getElementById('form-error');
  var submitBtn = document.getElementById('submit-btn');
  var mailtoLink = document.getElementById('mailto-fallback');

  var nameInput = form.elements.name;
  var contactInput = form.elements.contact;
  var cityInput = form.elements.city;
  var messageInput = form.elements.message;
  var consentInput = form.elements.consent;

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
  }

  function isValidPhone(value) {
    if (!/^[+\d\s()\-]+$/.test(value)) return false;
    var digits = value.replace(/\D/g, '');
    if (digits.length === 11 && (digits.charAt(0) === '7' || digits.charAt(0) === '8')) return true;
    if (digits.length === 10 && /^[3489]/.test(digits)) return true;
    return false;
  }

  /* Маска телефона: +7 (999) 123-45-67. Если в поле вводят e-mail — не трогаем. */
  function formatPhone(value) {
    var digits = value.replace(/\D/g, '');
    if (!digits) return '';
    if (digits.charAt(0) === '8') digits = '7' + digits.slice(1);
    if (digits.charAt(0) !== '7') digits = '7' + digits;
    digits = digits.slice(0, 11);
    var out = '+7';
    if (digits.length > 1) out += ' (' + digits.slice(1, 4);
    if (digits.length >= 5) out += ') ' + digits.slice(4, 7);
    if (digits.length >= 8) out += '-' + digits.slice(7, 9);
    if (digits.length >= 10) out += '-' + digits.slice(9, 11);
    return out;
  }

  function applyPhoneMask() {
    var raw = contactInput.value;
    if (!raw.trim() || !/^[+\d\s()\-]+$/.test(raw)) return;
    var formatted = formatPhone(raw);
    if (formatted === raw) return;
    contactInput.value = formatted;
    try { contactInput.setSelectionRange(formatted.length, formatted.length); } catch (e) {}
  }

  function setError(text) {
    if (text) {
      errorBox.textContent = text;
      errorBox.hidden = false;
    } else {
      errorBox.textContent = '';
      errorBox.hidden = true;
    }
  }

  function clearInvalid() {
    [nameInput, contactInput, consentInput].forEach(function (el) {
      if (el) el.classList.remove('is-invalid');
    });
  }

  function currentWho() {
    var checked = form.querySelector('input[name="who"]:checked');
    return checked ? checked.value : 'Частное лицо';
  }

  function buildMailto(data) {
    var subject = 'Заявка на размещение рекламы — ' + data.who + ' — ' + data.name;
    var body = [
      'Заявка на размещение рекламы',
      'Кто вы: ' + data.who,
      'Имя: ' + data.name,
      'Телефон или e-mail: ' + data.contact,
      'Город или адрес МФЦ: ' + (data.city || '—'),
      'Комментарий: ' + (data.message || '—'),
      '',
      'Отправлено с сайта ' + location.hostname + location.pathname
    ].join('\r\n');
    return 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  function showFallback(mailto) {
    setError('Не удалось отправить заявку автоматически. Нажмите «Открыть письмо» — откроется почтовая программа с готовым письмом на ' + EMAIL + ', или напишите в Telegram / MAX.');
    mailtoLink.href = mailto;
    mailtoLink.hidden = false;
  }

  function showSuccess() {
    form.hidden = true;
    successBox.hidden = false;
    setError('');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearInvalid();
    setError('');
    mailtoLink.hidden = true;

    var data = {
      who: currentWho(),
      name: nameInput.value.trim(),
      contact: contactInput.value.trim(),
      city: cityInput.value.trim(),
      message: messageInput.value.trim()
    };

    if (!data.name) {
      nameInput.classList.add('is-invalid');
      nameInput.focus();
      setError('Пожалуйста, укажите имя.');
      return;
    }
    if (!data.contact) {
      contactInput.classList.add('is-invalid');
      contactInput.focus();
      setError('Укажите телефон или e-mail для связи.');
      return;
    }
    if (!isValidEmail(data.contact) && !isValidPhone(data.contact)) {
      contactInput.classList.add('is-invalid');
      contactInput.focus();
      setError('Укажите корректный телефон (например, +7 900 000-00-00) или e-mail (например, name@mail.ru).');
      return;
    }
    if (!consentInput.checked) {
      consentInput.classList.add('is-invalid');
      consentInput.focus();
      setError('Необходимо согласие на обработку персональных данных.');
      return;
    }

    var mailto = buildMailto(data);
    var payload = {
      'Кто вы': data.who,
      'Имя': data.name,
      'Телефон или e-mail': data.contact,
      'Город или адрес МФЦ': data.city || '—',
      'Комментарий': data.message || '—',
      '_subject': 'Заявка на размещение рекламы — ' + data.who + ' — ' + data.name,
      '_template': 'table',
      '_captcha': 'false',
      '_autoresponse': [
        'Здравствуйте!',
        '',
        'Ваша заявка на размещение рекламы в МФЦ «Мои документы» получена. Специалист студии Diz studio webkos свяжется с вами в ближайшее время.',
        '',
        'Это письмо отправлено автоматически, отвечать на него не нужно.',
        '',
        'С уважением,',
        'Diz studio webkos'
      ].join('\n')
    };

    var originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Отправляем…';

    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 20000) : null;

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        return res.json().catch(function () { return { success: res.ok }; });
      })
      .then(function (json) {
        if (timer) clearTimeout(timer);
        var ok = json && (json.success === true || json.success === 'true' || json.success === 'True');
        if (ok) {
          reachGoal('zayavka');
          showSuccess();
        } else {
          showFallback(mailto);
        }
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        showFallback(mailto);
      })
      .then(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      });
  });

  contactInput.addEventListener('input', function () {
    contactInput.classList.remove('is-invalid');
    applyPhoneMask();
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      form.reset();
      clearInvalid();
      setError('');
      mailtoLink.hidden = true;
      form.hidden = false;
      successBox.hidden = true;
      showPanel('person');
    });
  }
})();

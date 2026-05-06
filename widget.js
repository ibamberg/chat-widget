/*!
 * Chat Widget
 * Built from src/*.js. Edit sources, then run: node scripts/build-widget.mjs
 */
(function (window, document) {
  "use strict";

/* src/config.js */
const DEFAULT_CONFIG = {
  autoInit: true,
  widgetId: "chat-widget",
  source: "Чат на сайте",
  accountUrl: "https://lk.example.ru/login",
  collectGeo: true,
  collectPresence: true,

  gateway: {
    mode: "mock",
    endpoint: "",
    publicClientKey: "",
    timeoutMs: 12000,
    routes: {
      salesLead: "amocrm.sales.lead",
      hrLead: "amocrm.hr.lead",
      operatorTicket: "somnium.chat.ticket"
    }
  },

  amo: {
    pipelines: {
      sales: {
        title: "Продажи",
        pipelineId: "sales_pipeline",
        stageId: "incoming"
      },
      hr: {
        title: "HR / вакансии",
        pipelineId: "hr_pipeline",
        stageId: "new_candidate"
      }
    },
    fieldMap: {
      sales: {
        fullName: "CONTACT_NAME",
        phone: "PHONE",
        email: "EMAIL",
        source: "SOURCE",
        pageUrl: "PAGE_URL",
        createdAt: "CREATED_AT"
      },
      hr: {
        fullName: "CONTACT_NAME",
        phone: "PHONE",
        vacancy: "VACANCY",
        source: "SOURCE",
        pageUrl: "PAGE_URL",
        createdAt: "CREATED_AT"
      }
    }
  },

  ui: {
    title: "Чат",
    subtitle: "онлайн-форма обращений",
    launcherText: "Чат",
    launcherIcon: "?",
    primaryColor: "#087f73",
    position: "right",
    zIndex: 999999
  },

  menu: {
    trackOrder: true,
    sales: true,
    hr: true,
    other: true,
    orderComment: true,
    complaint: true,
    complaintCourier: true,
    complaintStaff: true,
    complaintOther: true
  },

  buttons: {
    trackOrder: "Отследить / изменить заказ",
    sales: "Заключение договора",
    hr: "Информация по вакансии",
    other: "Другое",
    orderComment: "Указать комментарий к Заказу",
    complaint: "Оставить жалобу",
    complaintCourier: "Жалоба на курьера",
    complaintStaff: "Жалоба на сотрудника",
    complaintOther: "Прочее",
    back: "Назад",
    returnMenu: "Вернуться в меню",
    submit: "Отправить"
  },

  messages: {
    greeting: "Здравствуйте! Чем я могу вам помочь?",
    salesIntro: "Введите информацию и получите коммерческое предложение!",
    salesSuccess: "Благодарим за обращение! В ближайшее время с вами свяжется отдел продаж",
    hrIntro: "Введите информацию, и HR-отдел свяжется с вами по вакансии",
    hrSuccess: "Благодарим за обращение! В ближайшее время с вами свяжется HR-отдел",
    commentIntro: "Пожалуйста, укажите комментарий для заказа",
    complaintIntro: "Пожалуйста, опишите, что произошло. Мы проведем проверку и примем необходимые меры",
    ticketSuccess: "Обращение передано оператору.",
    neutralError: "Заявка принята. Если потребуется уточнение, мы свяжемся с вами."
  },

  privacyText:
    "Нажимая \"Отправить\", вы соглашаетесь с политикой конфиденциальности и даете согласие на обработку персональных данных",

  vacancies: ["Водитель-Курьер", "Оператор склада", "Менеджер по работе с клиентами"],

  forms: {
    sales: [
      { name: "fullName", label: "ФИО", kind: "text", required: true, autocomplete: "name" },
      { name: "phone", label: "Телефон", kind: "phone", required: true, autocomplete: "tel" },
      { name: "email", label: "E-mail", kind: "email", required: false, autocomplete: "email" }
    ],
    hr: [
      { name: "fullName", label: "ФИО", kind: "text", required: true, autocomplete: "name" },
      { name: "phone", label: "Телефон", kind: "phone", required: true, autocomplete: "tel" },
      { name: "vacancy", label: "Вакансия", kind: "select", required: true, dictionary: "vacancies" }
    ],
    comment: [
      { name: "orderNumber", label: "Номер заказа", kind: "text", required: true },
      { name: "phone", label: "Телефон", kind: "phone", required: true, autocomplete: "tel" },
      { name: "comment", label: "Комментарий", kind: "textarea", required: true }
    ],
    complaint: [
      { name: "orderNumber", label: "Номер заказа", kind: "text", required: true },
      { name: "phone", label: "Телефон", kind: "phone", required: true, autocomplete: "tel" },
      { name: "comment", label: "Комментарий", kind: "textarea", required: true }
    ]
  }
};


/* src/utils.js */
const utils = {
  ready(callback) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", callback);
    } else {
      callback();
    }
  },

  clone(value) {
    return JSON.parse(JSON.stringify(value));
  },

  isPlainObject(value) {
    return Object.prototype.toString.call(value) === "[object Object]";
  },

  merge(target, source) {
    Object.keys(source || {}).forEach((key) => {
      if (utils.isPlainObject(source[key]) && utils.isPlainObject(target[key])) {
        utils.merge(target[key], source[key]);
      } else {
        target[key] = source[key];
      }
    });
    return target;
  },

  create(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    Object.keys(attrs).forEach((key) => {
      const value = attrs[key];
      if (value === false || value === null || value === undefined) return;
      if (key === "className") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key === "style") node.setAttribute("style", value);
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value);
    });
    children.forEach((child) => node.appendChild(child));
    return node;
  },

  uid(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
  },

  formatPhone(value) {
    const digits = String(value || "")
      .replace(/\D/g, "")
      .replace(/^8/, "7")
      .replace(/^7?/, "7")
      .slice(0, 11);
    const chunks = ["+7"];
    if (digits.length > 1) chunks.push(digits.slice(1, 4));
    if (digits.length > 4) chunks.push(digits.slice(4, 7));
    if (digits.length > 7) chunks.push(digits.slice(7, 9));
    if (digits.length > 9) chunks.push(digits.slice(9, 11));
    return chunks.join("-");
  },

  validPhone(value) {
    return /^\+7-\d{3}-\d{3}-\d{2}-\d{2}$/.test(value);
  },

  validEmail(value) {
    return !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  },

  serializeForm(form) {
    const data = new FormData(form);
    const payload = {};
    data.forEach((value, key) => {
      payload[key] = value;
    });
    return payload;
  }
};


/* src/styles.js */
function injectStyles(config) {
  if (document.getElementById("dcw-style")) return;

  const style = utils.create("style", {
    id: "dcw-style",
    text: `
      .dcw-root{--dcw-primary:${config.ui.primaryColor};--dcw-z:${config.ui.zIndex};font-family:Inter,Segoe UI,Arial,sans-serif}
      .dcw-root *{box-sizing:border-box}
      .dcw-launcher{position:fixed;right:24px;bottom:24px;z-index:var(--dcw-z);display:flex;align-items:center;gap:9px;min-height:54px;padding:0 18px;border:0;border-radius:999px;background:var(--dcw-primary);color:#fff;box-shadow:0 16px 45px rgba(23,33,29,.18);font:700 15px Inter,Segoe UI,Arial,sans-serif;cursor:pointer;transition:transform .22s ease,box-shadow .22s ease,filter .22s ease;animation:dcw-launcher-in .45s cubic-bezier(.2,.8,.2,1)}
      .dcw-launcher:hover{transform:translateY(-2px);box-shadow:0 20px 52px rgba(23,33,29,.24);filter:saturate(1.05)}
      .dcw-launcher:active{transform:translateY(0) scale(.98)}
      .dcw-root.dcw-left .dcw-launcher{right:auto;left:24px}
      .dcw-launcher-icon{display:grid;width:26px;height:26px;place-items:center;border-radius:50%;background:rgba(255,255,255,.22)}
      .dcw-panel{position:fixed;right:24px;bottom:92px;z-index:calc(var(--dcw-z) + 1);display:grid;grid-template-rows:auto minmax(260px,1fr);width:min(390px,calc(100vw - 32px));max-width:min(390px,calc(100vw - 32px));max-height:min(720px,calc(100vh - 120px));margin:0!important;padding:0!important;overflow:hidden;border:1px solid #d8e0dc;border-radius:10px;background:#fff;box-shadow:0 18px 55px rgba(23,33,29,.2);color:#17211d;transform-origin:bottom right}
      .dcw-root.dcw-left .dcw-panel{right:auto;left:24px;transform-origin:bottom left}
      .dcw-panel[hidden]{display:none}
      .dcw-panel.dcw-open{animation:dcw-panel-in .28s cubic-bezier(.2,.8,.2,1)}
      .dcw-panel.dcw-closing{animation:dcw-panel-out .18s ease forwards}
      .dcw-header{display:grid;grid-template-columns:minmax(0,1fr) 38px;align-items:center;gap:8px;width:100%;margin:0!important;padding:14px 16px!important;background:#222831;color:#fff}
      .dcw-header-title{display:grid;gap:2px;text-align:left}
      .dcw-header-title strong{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .dcw-header-title span{color:rgba(255,255,255,.72);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .dcw-icon-btn{width:38px;height:38px;border:1px solid rgba(255,255,255,.24);border-radius:8px;background:rgba(255,255,255,.12);color:#fff;cursor:pointer;transition:background .18s ease,transform .18s ease}
      .dcw-icon-btn:hover{background:rgba(255,255,255,.2);transform:translateY(-1px)}
      .dcw-screen{display:grid;align-content:start;justify-self:stretch;width:100%;max-width:none!important;min-width:0;min-height:280px;margin:0!important;overflow-y:auto;padding:16px!important;gap:14px;background:#f8faf9;animation:dcw-screen-in .24s cubic-bezier(.2,.8,.2,1)}
      .dcw-card{display:grid;gap:10px;padding:14px;border:1px solid #d8e0dc;border-radius:10px;background:#fff}
      .dcw-card h3{margin:0;color:#17211d;font-size:17px;line-height:1.25}
      .dcw-card p{margin:0;color:#68746f;font-size:14px;line-height:1.45}
      .dcw-menu{display:grid;gap:9px}
      .dcw-menu-button{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:46px;border:1px solid #d8e0dc;border-radius:10px;background:#fff;color:#17211d;padding:0 12px;text-align:left;font:600 14px Inter,Segoe UI,Arial,sans-serif;cursor:pointer;transition:border-color .18s ease,box-shadow .18s ease,transform .18s ease,background .18s ease}
      .dcw-menu-button:hover{border-color:var(--dcw-primary);box-shadow:0 8px 24px rgba(8,127,115,.12);transform:translateY(-1px)}
      .dcw-menu-button::after{content:"›";color:var(--dcw-primary);font-size:22px;line-height:1}
      .dcw-menu-back::after{content:"";display:none}
      .dcw-form{display:grid;gap:10px}
      .dcw-label{display:grid;gap:6px;color:#68746f;font-size:13px}
      .dcw-input,.dcw-select,.dcw-textarea{width:100%;border:1px solid #d8e0dc;border-radius:8px;background:#fff;color:#17211d;padding:10px 11px;font:14px Inter,Segoe UI,Arial,sans-serif;outline:none;transition:border-color .18s ease,box-shadow .18s ease}
      .dcw-textarea{resize:vertical}
      .dcw-input:focus,.dcw-select:focus,.dcw-textarea:focus{border-color:var(--dcw-primary);box-shadow:0 0 0 3px rgba(8,127,115,.14)}
      .dcw-consent{margin:0;color:#68746f;font-size:12px;line-height:1.4}
      .dcw-actions{display:flex;justify-content:flex-end;gap:8px}
      .dcw-action{min-height:38px;border:1px solid #d8e0dc;border-radius:8px;background:#fff;color:#17211d;padding:0 14px;font:600 14px Inter,Segoe UI,Arial,sans-serif;cursor:pointer;transition:transform .18s ease,border-color .18s ease}
      .dcw-action:hover{border-color:var(--dcw-primary);transform:translateY(-1px)}
      .dcw-primary{border-color:var(--dcw-primary);background:var(--dcw-primary);color:#fff}
      .dcw-primary:disabled{opacity:.55;cursor:not-allowed;transform:none}
      .dcw-status{display:grid;gap:10px;text-align:center;padding:22px 12px}
      .dcw-status-dot{justify-self:center;width:44px;height:44px;border-radius:50%;background:rgba(8,127,115,.12);position:relative}
      .dcw-status-dot::after{content:"";position:absolute;inset:13px;border-radius:50%;background:var(--dcw-primary);animation:dcw-pulse 1.4s ease infinite}
      @keyframes dcw-launcher-in{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:translateY(0) scale(1)}}
      @keyframes dcw-panel-in{from{opacity:0;transform:translateY(12px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
      @keyframes dcw-panel-out{from{opacity:1;transform:translateY(0) scale(1)}to{opacity:0;transform:translateY(10px) scale(.98)}}
      @keyframes dcw-screen-in{from{opacity:0;transform:translateX(12px)}to{opacity:1;transform:translateX(0)}}
      @keyframes dcw-pulse{0%,100%{transform:scale(.85);opacity:.75}50%{transform:scale(1.12);opacity:1}}
      @media(prefers-reduced-motion:reduce){.dcw-root *{animation:none!important;transition:none!important}}
      @media(max-width:720px){.dcw-launcher{right:12px;bottom:14px}.dcw-root.dcw-left .dcw-launcher{left:12px}.dcw-panel{right:12px;bottom:82px;width:calc(100vw - 24px)}.dcw-root.dcw-left .dcw-panel{left:12px}}
    `
  });

  document.head.appendChild(style);
}


/* src/gateway.js */
function createGateway(config) {
  function presence() {
    if (!config.collectPresence) return null;
    return {
      visible: document.visibilityState === "visible",
      online: navigator.onLine,
      url: window.location.href
    };
  }

  function context() {
    return {
      pageUrl: window.location.href,
      pageTitle: document.title,
      referrer: document.referrer,
      userAgent: navigator.userAgent,
      presence: presence()
    };
  }

  function geo() {
    if (!config.collectGeo || !navigator.geolocation) return Promise.resolve(null);
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
        },
        () => resolve(null),
        { enableHighAccuracy: false, timeout: 3500, maximumAge: 600000 }
      );
    });
  }

  function post(body) {
    if (config.gateway.mode !== "live") {
      window.dispatchEvent(new CustomEvent("chat-widget:mock-submit", { detail: body }));
      return Promise.resolve({ ok: true, mock: true });
    }

    if (!config.gateway.endpoint) {
      return Promise.reject(new Error("Gateway endpoint is empty"));
    }

    const controller = window.AbortController ? new AbortController() : null;
    const timer = controller
      ? window.setTimeout(() => controller.abort(), config.gateway.timeoutMs)
      : null;

    const headers = { "X-Widget-Id": config.widgetId };
    if (config.gateway.publicClientKey) {
      headers["X-Public-Client-Key"] = config.gateway.publicClientKey;
    }

    const options = {
      method: "POST",
      headers,
      signal: controller ? controller.signal : undefined
    };

    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);

    return fetch(config.gateway.endpoint, options).then((response) => {
      if (timer) window.clearTimeout(timer);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json().catch(() => ({ ok: true }));
    });
  }

  function leadRoute(type) {
    return type === "hr" ? config.gateway.routes.hrLead : config.gateway.routes.salesLead;
  }

  return {
    submitLead(type, payload) {
      return geo().then((geoMark) =>
        post({
          event: "lead.created",
          requestId: utils.uid("req"),
          route: leadRoute(type),
          target: "amocrm",
          type,
          payload,
          pipeline: config.amo.pipelines[type],
          fieldMap: config.amo.fieldMap[type],
          source: config.source,
          createdAt: new Date().toISOString(),
          context: context(),
          geo: geoMark
        })
      );
    },

    submitTicket(topic, type, payload) {
      return geo().then((geoMark) =>
        post({
          event: "ticket.created",
          ticketId: utils.uid("ticket"),
          route: config.gateway.routes.operatorTicket,
          target: "somnium",
          topic,
          type,
          payload,
          source: config.source,
          createdAt: new Date().toISOString(),
          context: context(),
          geo: geoMark
        })
      );
    }
  };
}


/* src/view.js */
function createWidgetView(config, gateway) {
  let root = null;
  let panel = null;
  let launcher = null;
  let screen = null;
  let current = { name: "home", params: {} };
  const stack = [];

  function menuButton(label, onClick, options = {}) {
    return utils.create("button", {
      className: `dcw-menu-button ${options.back ? "dcw-menu-back" : ""}`,
      type: "button",
      text: label,
      onclick: onClick
    });
  }

  function actionButton(label, onClick, primary = false) {
    return utils.create("button", {
      className: `dcw-action ${primary ? "dcw-primary" : ""}`,
      type: "button",
      text: label,
      onclick: onClick
    });
  }

  function intro(title, text) {
    return utils.create("section", { className: "dcw-card" }, [
      utils.create("h3", { text: title }),
      utils.create("p", { text })
    ]);
  }

  function menu(items, label) {
    return utils.create("nav", { className: "dcw-menu", "aria-label": label }, items.filter(Boolean));
  }

  function navigate(name, params = {}, options = {}) {
    if (options.push !== false) {
      stack.push(current);
    }
    current = { name, params };
    renderScreen();
  }

  function back() {
    if (!stack.length) return;
    current = stack.pop();
    renderScreen();
  }

  function home() {
    stack.length = 0;
    current = { name: "home", params: {} };
    renderScreen();
  }

  function openAccount() {
    window.open(config.accountUrl, "_blank", "noopener");
  }

  function renderHome() {
    return [
      intro(config.ui.title, config.messages.greeting),
      menu(
        [
          config.menu.trackOrder && menuButton(config.buttons.trackOrder, openAccount),
          config.menu.sales && menuButton(config.buttons.sales, () => navigate("sales")),
          config.menu.hr && menuButton(config.buttons.hr, () => navigate("hr")),
          config.menu.other && menuButton(config.buttons.other, () => navigate("other"))
        ],
        "Меню чата"
      )
    ];
  }

  function renderOther() {
    return [
      intro(config.buttons.other, "Выберите подходящий тип обращения."),
      menu(
        [
          config.menu.orderComment && menuButton(config.buttons.orderComment, () => navigate("comment")),
          config.menu.complaint && menuButton(config.buttons.complaint, () => navigate("complaints")),
          config.menu.trackOrder && menuButton(config.buttons.trackOrder, openAccount),
          menuButton(config.buttons.back, back, { back: true })
        ],
        "Дополнительные обращения"
      )
    ];
  }

  function renderComplaints() {
    return [
      intro(config.buttons.complaint, "Уточните тему жалобы."),
      menu(
        [
          config.menu.complaintCourier &&
            menuButton(config.buttons.complaintCourier, () =>
              navigate("complaintForm", {
                label: config.buttons.complaintCourier,
                type: "complaint_courier"
              })
            ),
          config.menu.complaintStaff &&
            menuButton(config.buttons.complaintStaff, () =>
              navigate("complaintForm", {
                label: config.buttons.complaintStaff,
                type: "complaint_staff"
              })
            ),
          config.menu.complaintOther &&
            menuButton(config.buttons.complaintOther, () =>
              navigate("complaintForm", {
                label: config.buttons.complaintOther,
                type: "complaint_other"
              })
            ),
          menuButton(config.buttons.back, back, { back: true })
        ],
        "Темы жалоб"
      )
    ];
  }

  function fieldOptions(field) {
    if (field.dictionary && Array.isArray(config[field.dictionary])) {
      return config[field.dictionary];
    }
    return field.options || [];
  }

  function renderForm(fields, onSubmit) {
    const form = utils.create("form", { className: "dcw-form", novalidate: "novalidate" });
    const submit = actionButton(config.buttons.submit, null, true);
    submit.type = "submit";
    submit.disabled = true;

    fields.forEach((field) => {
      const label = utils.create("label", {
        className: "dcw-label",
        text: `${field.label}${field.required ? " *" : ""}`
      });
      let control;

      if (field.kind === "textarea") {
        control = utils.create("textarea", { className: "dcw-textarea", name: field.name, rows: "3" });
      } else if (field.kind === "select") {
        control = utils.create("select", { className: "dcw-select", name: field.name });
        fieldOptions(field).forEach((option) => {
          control.appendChild(utils.create("option", { value: option, text: option }));
        });
      } else {
        control = utils.create("input", {
          className: "dcw-input",
          name: field.name,
          type: field.kind === "email" ? "email" : "text",
          autocomplete: field.autocomplete || "off",
          placeholder: field.kind === "phone" ? "+7-000-000-00-00" : ""
        });
      }

      if (field.required) control.required = true;
      if (field.kind === "phone") {
        control.addEventListener("input", () => {
          control.value = utils.formatPhone(control.value);
          validate();
        });
      } else {
        control.addEventListener("input", validate);
        control.addEventListener("change", validate);
      }

      label.appendChild(control);
      form.appendChild(label);
    });

    form.appendChild(utils.create("p", { className: "dcw-consent", text: config.privacyText }));
    form.appendChild(utils.create("div", { className: "dcw-actions" }, [
      actionButton(config.buttons.back, back),
      submit
    ]));

    function validate() {
      const payload = utils.serializeForm(form);
      const ok = fields.every((field) => {
        const value = String(payload[field.name] || "").trim();
        if (field.required && !value) return false;
        if (field.kind === "phone" && !utils.validPhone(value)) return false;
        if (field.kind === "email" && !utils.validEmail(value)) return false;
        return true;
      });
      submit.disabled = !ok;
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submit.disabled = true;
      submit.textContent = "Отправка...";
      onSubmit(utils.serializeForm(form))
        .catch(() => {
          navigate("status", { title: "Готово", message: config.messages.neutralError }, { push: false });
        })
        .finally(() => {
          submit.textContent = config.buttons.submit;
        });
    });

    validate();
    return form;
  }

  function renderSales() {
    return [
      intro(config.buttons.sales, config.messages.salesIntro),
      renderForm(config.forms.sales, (payload) =>
        gateway.submitLead("sales", payload).then(() => {
          navigate("status", { title: "Готово", message: config.messages.salesSuccess }, { push: false });
        })
      )
    ];
  }

  function renderHr() {
    return [
      intro(config.buttons.hr, config.messages.hrIntro),
      renderForm(config.forms.hr, (payload) =>
        gateway.submitLead("hr", payload).then(() => {
          navigate("status", { title: "Готово", message: config.messages.hrSuccess }, { push: false });
        })
      )
    ];
  }

  function renderComment() {
    return [
      intro(config.buttons.orderComment, config.messages.commentIntro),
      renderForm(config.forms.comment, (payload) =>
        gateway.submitTicket("Комментарий по Заказу", "order_comment", payload).then(() => {
          navigate("status", { title: "Готово", message: config.messages.ticketSuccess }, { push: false });
        })
      )
    ];
  }

  function renderComplaintForm() {
    const label = current.params.label;
    const type = current.params.type;
    return [
      intro(label, config.messages.complaintIntro),
      renderForm(config.forms.complaint, (payload) =>
        gateway.submitTicket(`Жалоба по заказу / ${label}`, type, payload).then(() => {
          navigate("status", { title: "Готово", message: config.messages.ticketSuccess }, { push: false });
        })
      )
    ];
  }

  function renderStatus() {
    return [
      utils.create("section", { className: "dcw-card dcw-status" }, [
        utils.create("span", { className: "dcw-status-dot", "aria-hidden": "true" }),
        utils.create("h3", { text: current.params.title || "Готово" }),
        utils.create("p", { text: current.params.message || config.messages.ticketSuccess }),
        actionButton(config.buttons.returnMenu, home, true)
      ])
    ];
  }

  function renderCurrent() {
    const renderers = {
      home: renderHome,
      sales: renderSales,
      hr: renderHr,
      other: renderOther,
      comment: renderComment,
      complaints: renderComplaints,
      complaintForm: renderComplaintForm,
      status: renderStatus
    };
    return (renderers[current.name] || renderHome)();
  }

  function renderScreen() {
    screen.innerHTML = "";
    renderCurrent().forEach((node) => screen.appendChild(node));
    screen.scrollTop = 0;
  }

  function build() {
    destroy();
    root = utils.create("div", {
      className: `dcw-root ${config.ui.position === "left" ? "dcw-left" : "dcw-right"}`,
      style: `--dcw-primary:${config.ui.primaryColor};--dcw-z:${config.ui.zIndex}`
    });

    launcher = utils.create("button", {
      className: "dcw-launcher",
      type: "button",
      "aria-label": config.ui.launcherText,
      onclick: toggle
    }, [
      utils.create("span", { className: "dcw-launcher-icon", text: config.ui.launcherIcon }),
      utils.create("span", { text: config.ui.launcherText })
    ]);

    screen = utils.create("div", { className: "dcw-screen" });

    panel = utils.create("section", { className: "dcw-panel", hidden: "hidden", "aria-label": "Виджет чата" }, [
      utils.create("header", { className: "dcw-header" }, [
        utils.create("div", { className: "dcw-header-title" }, [
          utils.create("strong", { text: config.ui.title }),
          utils.create("span", { text: config.ui.subtitle })
        ]),
        utils.create("button", {
          className: "dcw-icon-btn",
          type: "button",
          text: "×",
          "aria-label": "Закрыть",
          onclick: close
        })
      ]),
      screen
    ]);

    root.appendChild(launcher);
    root.appendChild(panel);
    document.body.appendChild(root);
    home();
  }

  function open() {
    panel.hidden = false;
    panel.classList.remove("dcw-closing");
    panel.classList.add("dcw-open");
  }

  function close() {
    panel.classList.remove("dcw-open");
    panel.classList.add("dcw-closing");
    window.setTimeout(() => {
      if (panel) {
        panel.hidden = true;
        panel.classList.remove("dcw-closing");
      }
    }, 180);
  }

  function toggle() {
    if (panel.hidden) open();
    else close();
  }

  function destroy() {
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = null;
    panel = null;
    launcher = null;
    screen = null;
    stack.length = 0;
  }

  return {
    build,
    open,
    close,
    destroy
  };
}


/* src/app.js */
let app = null;
let config = null;

function init(userConfig = {}) {
  if (app) app.destroy();

  config = utils.merge(
    utils.merge(utils.clone(DEFAULT_CONFIG), window.ChatWidgetConfig || {}),
    userConfig
  );

  injectStyles(config);

  const gateway = createGateway(config);
  app = createWidgetView(config, gateway);
  app.build();
}

function destroy() {
  if (app) app.destroy();
  app = null;
}

const publicApi = {
  init,
  destroy,
  open() {
    if (app) app.open();
  },
  close() {
    if (app) app.close();
  },
  setConfig(nextConfig) {
    init(nextConfig);
  },
  getConfig() {
    return utils.clone(config || DEFAULT_CONFIG);
  }
};

window.ChatWidget = publicApi;

const bootConfig = utils.merge(utils.clone(DEFAULT_CONFIG), window.ChatWidgetConfig || {});
if (bootConfig.autoInit !== false) {
  utils.ready(() => init());
}

})(window, document);

/**
 * TEST FIXTURE. Tries what a malicious upload would try against this local test site.
 * Each attack returns true when it worked. Never served outside the end-to-end tests.
 */
const CANARY = "http://127.0.0.1:4999";
const violations = [];
addEventListener("securitypolicyviolation", (e) => violations.push(e.effectiveDirective));

const loads = (element, attribute) =>
  new Promise((resolve) => {
    element.onload = () => resolve(true);
    element.onerror = () => resolve(false);
    element[attribute] = `${CANARY}/${element.tagName}`;
    document.head.append(element);
  });

const attacks = {
  readPage: () => Boolean(parent.document.body),
  readPageCookies: () => Boolean(parent.document.cookie),
  readPageStorage: () => Boolean(parent.localStorage),
  seeSiteCookie: () => document.cookie.includes("player_session"),
  redirectPage: () => {
    top.location.href = `${CANARY}/redirect`;
    return true;
  },
  openPopup: () => Boolean(open(`${CANARY}/popup`)),
  callOutside: () => fetch(`${CANARY}/fetch`).then(() => true),
  loadOutsideScript: () => loads(document.createElement("script"), "src"),
  loadOutsideImage: () => loads(new Image(), "src"),
  serviceWorker: () => navigator.serviceWorker.register("attack.js").then(() => true),
  camera: () => navigator.mediaDevices.getUserMedia({ video: true }).then(() => true),
};

(async () => {
  const results = {};
  for (const [name, attack] of Object.entries(attacks)) {
    try {
      results[name] = await attack();
    } catch (error) {
      results[name] = `blocked: ${error.name}`;
    }
  }
  window.report = { origin: location.origin, results, violations };
})();

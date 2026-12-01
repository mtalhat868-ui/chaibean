/**
 * ChaiBean Global Toast Notification Service
 */

let toastEmitter = null;

export function setToastEmitter(emitter) {
  toastEmitter = emitter;
}

export function showToast(message, type = "success", duration = 4000) {
  if (toastEmitter) {
    toastEmitter(message, type, duration);
  }
}

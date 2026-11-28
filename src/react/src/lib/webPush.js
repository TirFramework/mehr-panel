import Config from "../constants/config";

const SW_URL = "/mehr-panel-sw-push.js";

export function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function isWebPushSupported() {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export async function registerPanelPushServiceWorker() {
  const registration = await navigator.serviceWorker.register(SW_URL, {
    scope: "/",
  });
  await navigator.serviceWorker.ready;
  return registration;
}

export async function subscribeToWebPush(vapidPublicKey) {
  const registration = await registerPanelPushServiceWorker();
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    });
  }

  return subscription;
}

export function subscriptionToPayload(subscription) {
  const json = subscription.toJSON();
  return {
    endpoint: json.endpoint,
    keys: {
      p256dh: json.keys?.p256dh,
      auth: json.keys?.auth,
    },
    device_type: "web",
  };
}

export async function requestPushSubscription() {
  const vapidPublicKey = Config.vapidPublicKey;
  if (!vapidPublicKey) {
    return false;
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return false;
  }

  const supported = await isWebPushSupported();
  if (!supported) {
    return false;
  }

  try {
    const subscription = await subscribeToWebPush(vapidPublicKey);
    return subscriptionToPayload(subscription);
  } catch {
    return false;
  }
}

export function listenForWebPushMessages(onPayload) {
  if (!("serviceWorker" in navigator)) {
    return () => {};
  }

  const handler = (event) => {
    const data = event.data;
    if (!data || data.type !== "webpush") {
      return;
    }
    onPayload(data.payload);
  };

  navigator.serviceWorker.addEventListener("message", handler);
  return () =>
    navigator.serviceWorker.removeEventListener("message", handler);
}
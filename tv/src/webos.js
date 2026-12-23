// The few things that need the TV itself. Everything here does nothing in a normal browser.
const system = () => window.webOSSystem ?? window.PalmSystem;

/** Leaves the app the way each webOS version expects: an exit prompt or the Home screen. */
export function platformBack() {
  system()?.platformBack?.();
}

const bridges = new Set(); // keeps pending calls from being garbage collected
function luna(uri, params, onReply) {
  if (!window.PalmServiceBridge) return;
  const bridge = new window.PalmServiceBridge();
  bridges.add(bridge);
  bridge.onservicecallback = (text) => {
    if (!params.subscribe) bridges.delete(bridge);
    try { onReply?.(JSON.parse(text)); } catch { /* not a reply for us */ }
  };
  bridge.call(uri, JSON.stringify(params));
}

/**
 * The TV sees no remote input while people play on their phones, so its screensaver would
 * cover the table. The TV asks before starting it, and we object while `busy()` is true.
 * LG does not document this service and lists no ACG group for it, so newer TVs may refuse
 * the call. Then the screensaver simply appears, and any remote button dismisses it.
 */
export function holdScreensaver(busy) {
  const clientName = 'botch';
  const service = 'luna://com.webos.service.tvpower/power';
  luna(`${service}/registerScreenSaverRequest`, { subscribe: true, clientName }, ({ state, timestamp }) => {
    if (state !== 'Active' || !timestamp) return;
    luna(`${service}/responseScreenSaverRequest`, { clientName, ack: !busy(), timestamp });
  });
}

export function hapticLight() {
  try {
    if (navigator.vibrate) navigator.vibrate(10);
  } catch {
    // ignore unsupported environments
  }
}

export function hapticMedium() {
  try {
    if (navigator.vibrate) navigator.vibrate(18);
  } catch {
    // ignore
  }
}

export function hapticSuccess() {
  try {
    if (navigator.vibrate) navigator.vibrate([12, 28, 16]);
  } catch {
    // ignore
  }
}

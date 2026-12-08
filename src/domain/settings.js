// Validate the numeric and currency fields of the settings form.
// The form sends strings; the browser does not restrict the steps, so all checks live here.

/**
 * @param {{hourlyRate?: unknown, incrementHours?: unknown, currency?: unknown}} payload
 * @returns {{ok: true, hourlyRate: number, incrementHours: number, currency: string} | {ok: false, error: string}}
 */
export function parseBillingFields(payload) {
  const hourlyRate = toNumber(payload.hourlyRate);
  if (hourlyRate === null || hourlyRate < 0 || hourlyRate > 100000) return { ok: false, error: 'Hourly rate must be a number.' };
  const incrementHours = toNumber(payload.incrementHours);
  if (incrementHours === null || incrementHours <= 0 || incrementHours > 8) return { ok: false, error: 'Billing step must be between 0 and 8 hours.' };
  const currency = String(payload.currency ?? 'USD').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) return { ok: false, error: 'Currency must be a 3-letter code such as USD or KRW.' };
  return { ok: true, hourlyRate, incrementHours, currency };
}

function toNumber(value) {
  const text = String(value ?? '').trim();
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  return Number(text);
}

const escapeIcsText = (value = '') =>
  String(value)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');

const foldLine = (line) => {
  if (line.length <= 73) return line;
  const chunks = [];
  let current = line;
  while (current.length > 73) {
    chunks.push(current.slice(0, 73));
    current = current.slice(73);
  }
  chunks.push(current);
  return chunks.join('\r\n ');
};

const toIcsDate = (date) => {
  const d = new Date(date);
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(
    d.getUTCDate()
  ).padStart(2, '0')}T${String(d.getUTCHours()).padStart(2, '0')}${String(d.getUTCMinutes()).padStart(
    2,
    '0'
  )}${String(d.getUTCSeconds()).padStart(2, '0')}Z`;
};

const combineDateTime = (date, time = '09:00') => {
  const d = new Date(date);
  const [h, m] = (time || '09:00').split(':').map(Number);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h, m, 0));
};

export const buildCalendar = (events, calendarName = 'Voyager Trip') => {
  const now = toIcsDate(new Date());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Voyager Wellness Travel//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
    'X-WR-TIMEZONE:UTC',
  ];

  events.forEach((event, index) => {
    const start = combineDateTime(event.date, event.startTime);
    const end = event.endTime
      ? combineDateTime(event.date, event.endTime)
      : new Date(start.getTime() + (event.durationMinutes || 90) * 60000);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:voyager-${event.id || index}-${start.getTime()}@voyager.example`);
    lines.push(`DTSTAMP:${now}`);
    lines.push(`DTSTART:${toIcsDate(start)}`);
    lines.push(`DTEND:${toIcsDate(end)}`);
    lines.push(foldLine(`SUMMARY:${escapeIcsText(event.title)}`));
    if (event.location) lines.push(foldLine(`LOCATION:${escapeIcsText(event.location)}`));
    if (event.description) lines.push(foldLine(`DESCRIPTION:${escapeIcsText(event.description)}`));
    if (event.status) lines.push(`STATUS:${event.status === 'cancelled' ? 'CANCELLED' : 'CONFIRMED'}`);
    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
};

// ─── Agenda con Tommy — Google Apps Script Backend ───────────────────────────
// Deploy as Web App: Execute as "Me", access "Anyone, even anonymous"

function doPost(e) {
  var output = ContentService.createTextOutput();
  output.setMimeType(ContentService.MimeType.JSON);

  try {
    if (!e || !e.postData || !e.postData.contents) {
      output.setContent(JSON.stringify({ success: false, message: 'Solicitud inválida.' }));
      return output;
    }

    var payload = JSON.parse(e.postData.contents);

    var name        = String(payload.name        || '').trim();
    var email       = String(payload.email       || '').trim();
    var phone       = String(payload.phone       || '').trim();
    var topic       = String(payload.topic       || '').trim();
    var meetingType = String(payload.meetingType || 'Virtual').trim();
    var location    = String(payload.location    || '').trim();
    var dateStr     = String(payload.date        || '').trim(); // "YYYY-MM-DD"
    var startTime   = String(payload.startTime   || '').trim(); // "HH:MM"
    var duration    = parseInt(payload.duration, 10);
    var notes       = String(payload.notes       || '').trim();

    // ── Server-side validation ────────────────────────────────────────────────
    if (!name || !email || !phone || !topic || !dateStr || !startTime) {
      output.setContent(JSON.stringify({ success: false, message: 'Faltan campos requeridos.' }));
      return output;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      output.setContent(JSON.stringify({ success: false, message: 'El email no es válido.' }));
      return output;
    }

    if (isNaN(duration) || duration < 15 || duration > 480) {
      duration = 60; // fallback to 1 hour
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(startTime)) {
      output.setContent(JSON.stringify({ success: false, message: 'Fecha u hora inválida.' }));
      return output;
    }

    // ── Build Date objects ────────────────────────────────────────────────────
    var parts     = dateStr.split('-').map(Number);   // [yyyy, mm, dd]
    var timeParts = startTime.split(':').map(Number); // [hh, mm]

    var startDT  = new Date(parts[0], parts[1] - 1, parts[2], timeParts[0], timeParts[1], 0);
    var endDT    = new Date(startDT.getTime() + duration * 60 * 1000);
    var bufferDT = new Date(endDT.getTime() + 10 * 60 * 1000); // +10 min buffer for conflict check

    if (isNaN(startDT.getTime())) {
      output.setContent(JSON.stringify({ success: false, message: 'Fecha u hora inválida.' }));
      return output;
    }

    // Reject if booking is in the past or less than 1 hour from now
    var now = new Date();
    if (startDT.getTime() < now.getTime() + 60 * 60 * 1000) {
      output.setContent(JSON.stringify({ success: false, message: 'La fecha/hora seleccionada ya pasó o es demasiado pronto. Por favor elige otro horario.' }));
      return output;
    }

    // ── Conflict check ────────────────────────────────────────────────────────
    var calendar       = CalendarApp.getDefaultCalendar();
    var existingEvents = calendar.getEvents(startDT, bufferDT);

    if (existingEvents.length > 0) {
      output.setContent(JSON.stringify({
        success: false,
        message: 'Ese horario no está disponible. Por favor elige otro.'
      }));
      return output;
    }

    // ── Build calendar event ──────────────────────────────────────────────────
    var description = '📋 REUNIÓN SOLICITADA\n\n'
      + 'Nombre: '   + name        + '\n'
      + 'Email: '    + email       + '\n'
      + 'Teléfono: ' + phone       + '\n'
      + 'Tema: '     + topic       + '\n'
      + 'Tipo: '     + meetingType + '\n'
      + (meetingType === 'Presencial' ? 'Lugar: ' + location + '\n' : '')
      + (notes ? '\nNotas: ' + notes + '\n' : '');

    var eventLocation = meetingType === 'Presencial' ? location : 'Virtual (por confirmar)';
    var eventTitle    = topic + ' — ' + name;

    calendar.createEvent(eventTitle, startDT, endDT, {
      description: description,
      location:    eventLocation
    });

    // ── Format date/time in Spanish ───────────────────────────────────────────
    var monthNames = ['enero','febrero','marzo','abril','mayo','junio',
                      'julio','agosto','septiembre','octubre','noviembre','diciembre'];
    var dayNames   = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];

    var dayName       = dayNames[startDT.getDay()];
    var dayNum        = startDT.getDate();
    var monthName     = monthNames[startDT.getMonth()];
    var yearNum       = startDT.getFullYear();
    var startHour     = startDT.getHours();
    var startMin      = String(startDT.getMinutes()).padStart(2, '0');
    var ampm          = startHour < 12 ? 'AM' : 'PM';
    var hour12        = startHour === 0 ? 12 : startHour > 12 ? startHour - 12 : startHour;
    var timeFormatted = hour12 + ':' + startMin + ' ' + ampm;
    var dateFormatted = dayName + ', ' + dayNum + ' de ' + monthName + ' de ' + yearNum;

    var durationLabel = duration === 30  ? '30 minutos'
                      : duration === 45  ? '45 minutos'
                      : duration === 60  ? '1 hora'
                      : duration === 90  ? '1.5 horas'
                      : duration === 120 ? '2 horas'
                      : duration + ' minutos';

    // ── HTML email (with proper escaping) ─────────────────────────────────────
    function esc(s) {
      return String(s)
        .replace(/&/g,'&amp;')
        .replace(/</g,'&lt;')
        .replace(/>/g,'&gt;')
        .replace(/"/g,'&quot;');
    }

    var emailSubject = 'Reunión confirmada ✓ — ' + dateFormatted + ' a las ' + timeFormatted;

    var locationLine = meetingType === 'Presencial' && location
      ? ' · ' + esc(location)
      : '';

    var notesSection = notes
      ? '<div class="detail-row"><div class="detail-icon">📝</div><div>'
        + '<div class="detail-label">Notas</div>'
        + '<div class="detail-value">' + esc(notes) + '</div></div></div>'
      : '';

    var emailBody =
      '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"/>'
      + '<meta name="viewport" content="width=device-width,initial-scale=1"/>'
      + '<style>'
      + 'body{margin:0;padding:32px 16px;background:#f1f5f9;font-family:\'Helvetica Neue\',Arial,sans-serif;}'
      + '.w{max-width:520px;margin:0 auto;}'
      + '.card{background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.09);}'
      + '.hdr{background:linear-gradient(135deg,#1e3a5f 0%,#2563eb 100%);padding:30px 32px;text-align:center;}'
      + '.hdr h1{color:#fff;font-size:1.25rem;margin:0 0 4px;font-weight:700;line-height:1.3;}'
      + '.hdr p{color:rgba(255,255,255,.78);font-size:.85rem;margin:0;}'
      + '.ck{width:50px;height:50px;background:rgba(255,255,255,.18);border-radius:50%;display:inline-flex;'
        + 'align-items:center;justify-content:center;margin-bottom:14px;font-size:22px;}'
      + '.bdy{padding:28px 32px;}'
      + '.gr{font-size:.95rem;color:#0f172a;margin-bottom:18px;line-height:1.6;}'
      + '.box{background:#f8fafc;border-radius:10px;padding:18px 22px;margin-bottom:20px;border:1px solid #e2e8f0;}'
      + '.dr{display:flex;align-items:flex-start;gap:10px;margin-bottom:10px;}'
      + '.dr:last-child{margin-bottom:0;}'
      + '.di{font-size:15px;width:20px;flex-shrink:0;margin-top:2px;text-align:center;}'
      + '.dl{font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:#64748b;margin-bottom:2px;}'
      + '.dv{font-size:.88rem;color:#0f172a;font-weight:500;line-height:1.4;}'
      + '.note{font-size:.84rem;color:#475569;line-height:1.6;border-left:3px solid #2563eb;padding-left:14px;margin-bottom:22px;}'
      + '.ft{text-align:center;padding:18px;color:#94a3b8;font-size:.72rem;border-top:1px solid #f1f5f9;}'
      + '</style></head><body>'
      + '<div class="w"><div class="card">'
      + '<div class="hdr"><div class="ck">✓</div>'
      + '<h1>¡Reunión confirmada!</h1>'
      + '<p>' + esc(dateFormatted) + ' · ' + esc(timeFormatted) + '</p></div>'
      + '<div class="bdy">'
      + '<p class="gr">Hola <strong>' + esc(name) + '</strong>,'
        + ' tu reunión fue agendada exitosamente. Aquí tienes el resumen:</p>'
      + '<div class="box">'
      + '<div class="dr"><div class="di">📅</div><div>'
        + '<div class="dl">Fecha y hora</div>'
        + '<div class="dv">' + esc(dateFormatted) + ', ' + esc(timeFormatted) + ' (' + esc(durationLabel) + ')</div>'
        + '</div></div>'
      + '<div class="dr"><div class="di">💬</div><div>'
        + '<div class="dl">Tema</div>'
        + '<div class="dv">' + esc(topic) + '</div>'
        + '</div></div>'
      + '<div class="dr"><div class="di">' + (meetingType === 'Virtual' ? '💻' : '📍') + '</div><div>'
        + '<div class="dl">Tipo</div>'
        + '<div class="dv">' + esc(meetingType) + locationLine + '</div>'
        + '</div></div>'
      + notesSection
      + '</div>'
      + '<p class="note">Tommy estará en contacto contigo con los detalles de conexión o ubicación antes de la reunión.</p>'
      + '</div>'
      + '<div class="ft">Agenda con Tommy &nbsp;·&nbsp; Mensaje automático</div>'
      + '</div></div></body></html>';

    MailApp.sendEmail({
      to:       email,
      subject:  emailSubject,
      htmlBody: emailBody,
      name:     'Agenda con Tommy'
    });

    output.setContent(JSON.stringify({ success: true }));
    return output;

  } catch (err) {
    output.setContent(JSON.stringify({
      success: false,
      message: 'Error interno. Por favor intenta de nuevo.'
    }));
    return output;
  }
}

// ── Health check ──────────────────────────────────────────────────────────────
function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'ok', app: 'Agenda con Tommy' }))
    .setMimeType(ContentService.MimeType.JSON);
}

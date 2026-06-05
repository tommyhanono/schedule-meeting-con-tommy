// ─── Agenda con Tommy — Google Apps Script Backend ───────────────────────────
// Deploy as Web App: Execute as "Me", access "Anyone, even anonymous"

function doPost(e) {
  // CORS headers (required for GitHub Pages → Apps Script requests)
  var output = ContentService.createTextOutput();
  output.setMimeType(ContentService.MimeType.JSON);

  try {
    var payload = JSON.parse(e.postData.contents);

    var name        = payload.name        || '';
    var email       = payload.email       || '';
    var phone       = payload.phone       || '';
    var topic       = payload.topic       || '';
    var meetingType = payload.meetingType || 'Virtual';
    var location    = payload.location    || '';
    var dateStr     = payload.date        || '';       // "YYYY-MM-DD"
    var startTime   = payload.startTime   || '';       // "HH:MM"
    var duration    = parseInt(payload.duration) || 60; // minutes
    var notes       = payload.notes       || '';

    // ── Build start and end Date objects ──────────────────────────────────────
    var parts     = dateStr.split('-').map(Number);   // [yyyy, mm, dd]
    var timeParts = startTime.split(':').map(Number); // [hh, mm]

    var startDT = new Date(parts[0], parts[1] - 1, parts[2], timeParts[0], timeParts[1], 0);
    var endDT   = new Date(startDT.getTime() + duration * 60 * 1000);
    var bufferDT = new Date(endDT.getTime() + 10 * 60 * 1000); // +10 min buffer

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

    // ── Build event description ───────────────────────────────────────────────
    var description = '📋 REUNIÓN SOLICITADA\n\n'
      + 'Nombre: '    + name        + '\n'
      + 'Email: '     + email       + '\n'
      + 'Teléfono: '  + phone       + '\n'
      + 'Tema: '      + topic       + '\n'
      + 'Tipo: '      + meetingType + '\n'
      + (meetingType === 'Presencial' ? 'Lugar: ' + location + '\n' : '')
      + (notes ? 'Notas: ' + notes + '\n' : '');

    var eventLocation = meetingType === 'Presencial' ? location : 'Virtual';
    var eventTitle    = topic + ' — ' + name;

    // ── Create calendar event ─────────────────────────────────────────────────
    calendar.createEvent(eventTitle, startDT, endDT, {
      description: description,
      location:    eventLocation
    });

    // ── Format date/time in Spanish for email ─────────────────────────────────
    var monthNames = [
      'enero','febrero','marzo','abril','mayo','junio',
      'julio','agosto','septiembre','octubre','noviembre','diciembre'
    ];
    var dayNames = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];

    var dayName   = dayNames[startDT.getDay()];
    var dayNum    = startDT.getDate();
    var monthName = monthNames[startDT.getMonth()];
    var yearNum   = startDT.getFullYear();

    var hh    = startDT.getHours();
    var mm    = String(startDT.getMinutes()).padStart(2, '0');
    var ampm  = hh < 12 ? 'AM' : 'PM';
    var h12   = hh === 0 ? 12 : hh > 12 ? hh - 12 : hh;
    var timeFormatted = h12 + ':' + mm + ' ' + ampm;

    var dateFormatted = dayName + ', ' + dayNum + ' de ' + monthName + ' de ' + yearNum;

    var durationLabel = duration === 30  ? '30 minutos'
                      : duration === 45  ? '45 minutos'
                      : duration === 60  ? '1 hora'
                      : duration === 90  ? '1.5 horas'
                      : duration === 120 ? '2 horas'
                      : duration + ' minutos';

    // ── Send confirmation email ───────────────────────────────────────────────
    var emailSubject = 'Reunión confirmada ✓ — ' + dateFormatted + ' a las ' + timeFormatted;

    var emailBody = '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"/>'
      + '<style>'
      + 'body{font-family:\'Helvetica Neue\',Arial,sans-serif;background:#f1f5f9;margin:0;padding:40px 16px;}'
      + '.wrapper{max-width:520px;margin:0 auto;}'
      + '.card{background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.08);}'
      + '.header{background:linear-gradient(135deg,#1e3a5f 0%,#2563eb 100%);padding:32px 36px;text-align:center;}'
      + '.header h1{color:#fff;font-size:1.3rem;margin:0 0 4px;font-weight:700;}'
      + '.header p{color:rgba(255,255,255,.75);font-size:.85rem;margin:0;}'
      + '.check{width:52px;height:52px;background:rgba(255,255,255,.2);border-radius:50%;display:flex;align-items:center;'
      + 'justify-content:center;margin:0 auto 16px;font-size:24px;}'
      + '.body{padding:32px 36px;}'
      + '.greeting{font-size:1rem;color:#0f172a;margin-bottom:20px;line-height:1.6;}'
      + '.details{background:#f8fafc;border-radius:10px;padding:20px 24px;margin-bottom:24px;}'
      + '.detail-row{display:flex;align-items:flex-start;gap:12px;margin-bottom:12px;}'
      + '.detail-row:last-child{margin-bottom:0;}'
      + '.detail-icon{font-size:16px;width:22px;text-align:center;flex-shrink:0;margin-top:1px;}'
      + '.detail-label{font-size:.75rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#64748b;margin-bottom:2px;}'
      + '.detail-value{font-size:.9rem;color:#0f172a;font-weight:500;}'
      + '.note{font-size:.85rem;color:#475569;line-height:1.6;border-left:3px solid #2563eb;padding-left:14px;margin-bottom:24px;}'
      + '.footer{text-align:center;padding:20px;color:#94a3b8;font-size:.75rem;border-top:1px solid #f1f5f9;}'
      + '</style></head><body>'
      + '<div class="wrapper"><div class="card">'
      + '<div class="header"><div class="check">✓</div>'
      + '<h1>¡Reunión confirmada!</h1>'
      + '<p>' + dateFormatted + ' · ' + timeFormatted + '</p>'
      + '</div>'
      + '<div class="body">'
      + '<p class="greeting">Hola <strong>' + name + '</strong>, tu reunión fue agendada exitosamente. Aquí tienes el resumen:</p>'
      + '<div class="details">'
      + '<div class="detail-row"><div class="detail-icon">📅</div><div><div class="detail-label">Fecha y hora</div>'
      + '<div class="detail-value">' + dateFormatted + ', ' + timeFormatted + ' (' + durationLabel + ')</div></div></div>'
      + '<div class="detail-row"><div class="detail-icon">💬</div><div><div class="detail-label">Tema</div>'
      + '<div class="detail-value">' + topic + '</div></div></div>'
      + '<div class="detail-row"><div class="detail-icon">' + (meetingType === 'Virtual' ? '💻' : '📍') + '</div><div>'
      + '<div class="detail-label">Tipo</div>'
      + '<div class="detail-value">' + meetingType + (meetingType === 'Presencial' && location ? ' · ' + location : '') + '</div></div></div>'
      + '</div>'
      + '<p class="note">Tommy estará en contacto con los detalles de conexión / ubicación antes de la reunión.</p>'
      + '</div>'
      + '<div class="footer">Agenda con Tommy · Este es un mensaje automático</div>'
      + '</div></div></body></html>';

    MailApp.sendEmail({
      to:       email,
      subject:  emailSubject,
      htmlBody: emailBody
    });

    output.setContent(JSON.stringify({ success: true }));
    return output;

  } catch (err) {
    output.setContent(JSON.stringify({
      success: false,
      message: 'Error interno. Intenta de nuevo. (' + err.message + ')'
    }));
    return output;
  }
}

// ── Handle GET requests (health check) ────────────────────────────────────────
function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'ok', app: 'Agenda con Tommy' }))
    .setMimeType(ContentService.MimeType.JSON);
}

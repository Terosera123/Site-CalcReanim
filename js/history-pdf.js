/* Local, offline PDF export. Canvas preserves Cyrillic without a font download.
 * Pages are images; add embedded-font text if searchable PDFs become necessary. */
(function () {
  'use strict';
  var WIDTH = 1240, HEIGHT = 1754, MARGIN = 90, LINE = 32;

  function makePdf(images) {
    var chunks = [], offsets = [0], length = 0;
    function append(value) {
      var bytes = typeof value === 'string' ? new TextEncoder().encode(value) : value;
      chunks.push(bytes); length += bytes.length;
    }
    function object(id, content) {
      offsets[id] = length;
      append(id + ' 0 obj\n'); append(content); append('\nendobj\n');
    }
    append('%PDF-1.4\n');
    object(1, '<< /Type /Catalog /Pages 2 0 R >>');
    object(2, '<< /Type /Pages /Count ' + images.length + ' /Kids [' + images.map(function (_, i) { return (3 + i * 3) + ' 0 R'; }).join(' ') + '] >>');
    images.forEach(function (jpeg, i) {
      var page = 3 + i * 3, image = page + 1, stream = page + 2;
      object(page, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /PageImage ' + image + ' 0 R >> >> /Contents ' + stream + ' 0 R >>');
      offsets[image] = length;
      append(image + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + WIDTH + ' /Height ' + HEIGHT + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>\nstream\n');
      append(jpeg); append('\nendstream\nendobj\n');
      var commands = 'q 595.28 0 0 841.89 0 0 cm /PageImage Do Q';
      object(stream, '<< /Length ' + commands.length + ' >>\nstream\n' + commands + '\nendstream');
    });
    var xref = length;
    append('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
    offsets.slice(1).forEach(function (offset) { append(String(offset).padStart(10, '0') + ' 00000 n \n'); });
    append('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(chunks, {type: 'application/pdf'});
  }

  window.Shkala.historyPdf = function (entries, labels) {
    if (!entries.length) throw new Error('empty-history');
    var canvas = document.createElement('canvas');
    canvas.width = WIDTH; canvas.height = HEIGHT;
    var ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas-unavailable');
    var images = [], y = MARGIN, pageOpen = false;
    function startPage() {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.textBaseline = 'top'; ctx.fillStyle = '#163d70'; ctx.font = 'bold 22px sans-serif';
      ctx.fillText(labels.title, MARGIN, 45, WIDTH - MARGIN * 2);
      ctx.fillStyle = '#1e293b'; y = MARGIN; pageOpen = true;
    }
    function finishPage() {
      if (!pageOpen) return;
      ctx.font = '18px sans-serif'; ctx.fillStyle = '#64748b';
      ctx.fillText(String(images.length + 1), WIDTH - MARGIN, HEIGHT - 55);
      var raw = atob(canvas.toDataURL('image/jpeg', 0.94).split(',')[1]);
      images.push(Uint8Array.from(raw, function (c) { return c.charCodeAt(0); }));
      pageOpen = false;
    }
    function line(text, bold) {
      if (y + LINE > HEIGHT - MARGIN) { finishPage(); startPage(); }
      ctx.font = (bold ? 'bold ' : '') + '24px sans-serif'; ctx.fillStyle = '#1e293b';
      ctx.fillText(text, MARGIN, y); y += LINE;
    }
    function paragraph(text, bold) {
      ctx.font = (bold ? 'bold ' : '') + '24px sans-serif';
      String(text || '').replace(/\r\n?/g, '\n').split('\n').forEach(function (part) {
        var current = '';
        // Prefer word boundaries; split long URLs only when a word cannot fit.
        part.split(/\s+/).forEach(function (word) {
          var candidate = current ? current + ' ' + word : word;
          if (ctx.measureText(candidate).width <= WIDTH - MARGIN * 2) { current = candidate; return; }
          if (current) { line(current, bold); current = ''; }
          Array.from(word).forEach(function (char) {
            if (current && ctx.measureText(current + char).width > WIDTH - MARGIN * 2) { line(current, bold); current = ''; }
            current += char;
          });
        });
        line(current, bold);
      });
      y += 14;
    }
    startPage();
    entries.forEach(function (entry, index) {
      // Keep a heading with its metadata and the start of its result.
      if (index && y + LINE * 7 > HEIGHT - MARGIN) { finishPage(); startPage(); }
      else if (index) {
        y += 14;
        ctx.strokeStyle = '#cbd5e1'; ctx.beginPath(); ctx.moveTo(MARGIN, y); ctx.lineTo(WIDTH - MARGIN, y); ctx.stroke();
        y += 24;
      }
      paragraph(entry.scale || labels.title, true);
      paragraph(window.Shkala.formatDate(entry.time, true));
      paragraph(labels.version + ': ' + (entry.calculationVersion || labels.unknown));
      paragraph(entry.body);
      if (entry.note) paragraph(labels.note + ': ' + entry.note);
    });
    finishPage();
    return makePdf(images);
  };
})();

// Export the visible event log as Markdown or a Word-compatible HTML document.
function bindEventLogDownloads(){
  document.getElementById('btnDownloadLogMd').addEventListener('click', () => exportEventLog('md'));
  document.getElementById('btnDownloadLogWord').addEventListener('click', () => exportEventLog('doc'));
}

function exportEventLog(format){
  if(format !== 'md' && format !== 'doc') throw new RangeError(`Unsupported event log format: ${format}`);
  const entries = Array.from(document.getElementById('log').children, item => {
    try{
      const parsed = JSON.parse(item.dataset.exportText || 'null');
      if(Array.isArray(parsed)) return parsed;
    }catch(error){
      throw new Error('Could not read an event log entry for export.', {cause:error});
    }
    return [item.textContent.trim()];
  }).reverse();
  const exportedAt = new Date();
  const timestamp = exportedAt.toLocaleString();
  const date = [exportedAt.getFullYear(), exportedAt.getMonth() + 1, exportedAt.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');
  const title = 'B035 Lab Safety Simulator - Event Log';
  const lines = entries.length ? entries : [['No events have been recorded.']];
  let content, mimeType, extension;

  if(format === 'md'){
    content = `# ${title}\n\nExported: ${timestamp}\n\n${lines.map(([summary, ...details], index) =>
      `${index + 1}. ${summary}${details.map(detail => `\n   - ${detail.replace(/\n/g, '\n     ')}`).join('')}`
    ).join('\n')}\n`;
    mimeType = 'text/markdown;charset=utf-8';
    extension = 'md';
  }else{
    const escapeHtml = text => text.replace(/[&<>"']/g, char => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    })[char]);
    content = `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head><body>` +
      `<h1>${title}</h1><p>Exported: ${escapeHtml(timestamp)}</p><ol>` +
      `${lines.map(([summary, ...details]) => `<li>${escapeHtml(summary)}` +
        (details.length ? `<ul>${details.map(detail => `<li>${escapeHtml(detail).replace(/\n/g, '<br>')}</li>`).join('')}</ul>` : '') +
        '</li>').join('')}</ol></body></html>`;
    mimeType = 'application/msword;charset=utf-8';
    extension = 'doc';
  }

  const url = URL.createObjectURL(new Blob([content], {type:mimeType}));
  const link = document.createElement('a');
  link.href = url;
  link.download = `b035-event-log-${date}.${extension}`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

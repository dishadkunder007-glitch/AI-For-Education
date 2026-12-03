import React from 'react';
import { Check, Download } from 'lucide-react';
import Button from '../../../components/common/Button';

/**
 * Triggers a standard browser file download for PDFs and study notes.
 */
export function DownloadButton({
  fileUrl,
  fileName = 'resource.pdf',
  isDownloaded = false,
  onDownloadStart,
}) {
  const handleDownload = () => {
    if (onDownloadStart) onDownloadStart();
    if (!fileUrl) return;

    const anchor = document.createElement('a');
    anchor.href = fileUrl;
    anchor.download = fileName;
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  return (
    <Button variant="secondary" size="sm" onClick={handleDownload} disabled={!fileUrl}>
      {isDownloaded ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Download className="h-3.5 w-3.5" />}
      {isDownloaded ? 'Downloaded' : 'Download PDF'}
    </Button>
  );
}

export default DownloadButton;

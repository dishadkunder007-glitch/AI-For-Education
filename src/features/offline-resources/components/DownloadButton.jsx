import React, { useState } from 'react';
import { Check, Download } from 'lucide-react';
import Button from '../../../components/common/Button';

/**
 * Triggers a verified standard browser file download for PDFs and study notes.
 * Verifies HTTP response and non-empty Blob before marking the resource downloaded.
 * Never stores PDF binaries in localStorage.
 */
export function DownloadButton({
  fileUrl,
  fileName = 'resource.pdf',
  isDownloaded = false,
  onDownloadStart,
}) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  const handleDownload = async () => {
    if (!fileUrl || downloading) return;
    setDownloading(true);
    setDownloadError('');

    try {
      const response = await fetch(fileUrl);
      if (!response.ok) {
        throw new Error(`Download failed (HTTP ${response.status}).`);
      }

      const blob = await response.blob();
      if (!blob || blob.size === 0) {
        throw new Error('Downloaded file was empty.');
      }

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = fileName;
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);

      if (onDownloadStart) onDownloadStart();
    } catch (err) {
      setDownloadError(err?.message || 'Download failed. Check your connection and try again.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant="secondary"
        size="sm"
        onClick={handleDownload}
        disabled={!fileUrl || downloading}
      >
        {isDownloaded ? (
          <Check className="h-3.5 w-3.5 text-emerald-600" />
        ) : (
          <Download className="h-3.5 w-3.5" />
        )}
        {downloading ? 'Downloading...' : isDownloaded ? 'Downloaded' : 'Download PDF'}
      </Button>
      {downloadError && (
        <span role="alert" className="text-xs text-rose-600">
          {downloadError}
        </span>
      )}
    </div>
  );
}

export default DownloadButton;

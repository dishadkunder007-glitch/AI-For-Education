import React from 'react';
import Card from '../../../components/common/Card';
import DownloadButton from './DownloadButton';

/**
 * Card displaying a downloadable study resource (PDF or notes).
 */
export function ResourceCard({
  title = 'Study Notes',
  subject = 'General',
  learningLevel = 'Primary',
  fileType = 'PDF',
  fileSizeLabel = '',
  fileUrl,
  fileName,
  isDownloaded = false,
  onDownloadStart,
}) {
  return (
    <Card
      title={title}
      subtitle={`${subject} • ${learningLevel} • ${fileType}${fileSizeLabel ? ` (${fileSizeLabel})` : ''}`}
      actions={
        <DownloadButton
          fileUrl={fileUrl}
          fileName={fileName}
          isDownloaded={isDownloaded}
          onDownloadStart={onDownloadStart}
        />
      }
    >
      <p className="text-sm text-slate-600">
        Download this file to your device to open and study without an internet connection.
      </p>
    </Card>
  );
}

export default ResourceCard;

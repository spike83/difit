import {
  ArrowUpToLine,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileDiff,
  FilePen,
  FilePlus,
  FileX,
  FoldVertical,
  MessageSquarePlus,
  Square,
  UnfoldVertical,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import type { DiffFile } from '../../types/diff';
import { copyTextToClipboard } from '../utils/clipboard';

import { CopyContentButton } from './CopyContentButton';

export interface FileContentSource {
  path: string;
  ref: string;
}

const fetchFileContent = async ({ path, ref }: FileContentSource) => {
  const response = await fetch(
    `/api/blob/${encodeURIComponent(path)}?ref=${encodeURIComponent(ref)}`,
  );
  if (!response.ok) {
    throw new Error(`Failed to fetch file content: ${response.statusText}`);
  }
  return response.text();
};

interface FullFileToggle {
  expanded: boolean;
  onToggle: () => void;
}

interface DiffViewerHeaderProps {
  file: DiffFile;
  contentSource?: FileContentSource | null;
  fullFileToggle?: FullFileToggle;
  isCollapsed: boolean;
  isFocused?: boolean;
  isReviewed: boolean;
  isChangedSinceViewed?: boolean;
  onToggleCollapsed: (path: string) => void;
  onToggleAllCollapsed: (shouldCollapse: boolean) => void;
  onToggleReviewed: (path: string) => void;
  onCommentFile?: () => void;
}

const getFileIcon = (status: DiffFile['status']) => {
  switch (status) {
    case 'added':
      return <FilePlus size={16} className="text-github-accent" />;
    case 'deleted':
      return <FileX size={16} className="text-github-danger" />;
    case 'renamed':
      return <FilePen size={16} className="text-github-warning" />;
    default:
      return <FileDiff size={16} className="text-github-text-secondary" />;
  }
};

export const DiffViewerHeader = ({
  file,
  contentSource,
  fullFileToggle,
  isCollapsed,
  isFocused = false,
  isReviewed,
  isChangedSinceViewed = false,
  onToggleCollapsed,
  onToggleAllCollapsed,
  onToggleReviewed,
  onCommentFile,
}: DiffViewerHeaderProps) => {
  const [isCopied, setIsCopied] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);
  const [isLongFile, setIsLongFile] = useState(false);

  // A file taller than the window gets a button back to its top
  useEffect(() => {
    const section = headerRef.current?.closest<HTMLElement>('[data-file-path]');
    if (!section || typeof ResizeObserver === 'undefined') return;
    const measure = () => setIsLongFile(section.offsetHeight > window.innerHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={headerRef}
      className={`bg-github-bg-secondary border-t-2 border-t-github-accent border-b border-github-border px-5 py-4 flex items-center justify-between flex-wrap gap-3 sticky top-0 z-10 ${
        isFocused ? 'keyboard-focused-file-header' : ''
      }`}
    >
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <button
          onClick={(e) => {
            if (e.altKey) {
              // When Alt+clicking, collapse all if this file is expanded, expand all if collapsed
              onToggleAllCollapsed(!isCollapsed);
            } else {
              onToggleCollapsed(file.path);
            }
          }}
          className="text-github-text-muted hover:text-github-text-primary transition-colors cursor-pointer"
          title={
            isCollapsed
              ? 'Expand file (Alt+Click to expand all)'
              : 'Collapse file (Alt+Click to collapse all)'
          }
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
        </button>
        {getFileIcon(file.status)}
        <h2 className="text-sm font-mono text-github-text-primary m-0 overflow-hidden text-ellipsis whitespace-nowrap">
          {file.path}
        </h2>
        <button
          className={`bg-transparent border-none cursor-pointer px-1.5 py-1 rounded text-sm transition-all hover:bg-github-bg-tertiary ${
            isCopied
              ? 'text-github-accent'
              : 'text-github-text-secondary hover:text-github-text-primary'
          }`}
          onClick={() => {
            void copyTextToClipboard(file.path)
              .then(() => {
                console.log('File path copied to clipboard:', file.path);
                setIsCopied(true);
                setTimeout(() => setIsCopied(false), 2000);
              })
              .catch((err) => {
                console.error('Failed to copy file path:', err);
              });
          }}
          title="Copy file path"
        >
          {isCopied ? <Check size={14} /> : <Copy size={14} />}
        </button>
        {file.oldPath && file.oldPath !== file.path && (
          <span className="text-xs text-github-text-muted italic">
            (renamed from {file.oldPath})
          </span>
        )}
        {file.crossDirectoryRename && (
          <span
            className="inline-flex h-6 items-center rounded-full border border-github-warning px-2.5 text-xs font-medium text-github-warning whitespace-nowrap"
            title="Git paired these files by similar content; turn off Detect Renames to see a deletion and an addition"
          >
            moved across directories
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        {isLongFile && !isCollapsed && (
          <button
            type="button"
            className="bg-transparent border-none cursor-pointer px-1.5 py-1 rounded text-sm transition-all hover:bg-github-bg-tertiary text-github-text-secondary hover:text-github-text-primary"
            onClick={() =>
              headerRef.current?.closest('[data-file-path]')?.scrollIntoView({ block: 'start' })
            }
            title="Scroll to top of file"
            aria-label="Scroll to top of file"
          >
            <ArrowUpToLine size={14} />
          </button>
        )}
        {file.lineEndings && (
          <span
            className="inline-flex h-6 items-center rounded-full border border-github-warning px-2.5 text-xs font-medium text-github-warning"
            title={
              file.lineEndings === 'crlf'
                ? 'Lines end in CRLF (Windows line endings)'
                : 'Lines end in a mix of CRLF and LF; line-ending-only changes look identical here'
            }
          >
            {file.lineEndings === 'crlf' ? 'CRLF' : 'Mixed line endings'}
          </span>
        )}
        {isChangedSinceViewed && !isReviewed && (
          <span
            className="inline-flex h-6 items-center rounded-full border border-github-warning px-2.5 text-xs font-medium text-github-warning"
            title="Updated since you last viewed this file"
            aria-label="Updated since you last viewed this file"
          >
            Updated
          </span>
        )}
        {onCommentFile && (
          <button
            type="button"
            className="bg-transparent border-none cursor-pointer px-1.5 py-1 rounded text-sm transition-all hover:bg-github-bg-tertiary text-github-text-secondary hover:text-github-text-primary"
            onClick={onCommentFile}
            title="Comment on file (Shift+F)"
            aria-label="Comment on file"
          >
            <MessageSquarePlus size={14} />
          </button>
        )}
        {contentSource && (
          <CopyContentButton
            getText={() => fetchFileContent(contentSource)}
            title="Copy file content"
          />
        )}
        {fullFileToggle && (
          <button
            type="button"
            className="bg-transparent border-none cursor-pointer px-1.5 py-1 rounded text-sm transition-all hover:bg-github-bg-tertiary text-github-text-secondary hover:text-github-text-primary"
            onClick={fullFileToggle.onToggle}
            title={fullFileToggle.expanded ? 'Collapse expanded lines' : 'Expand all lines'}
            aria-label={fullFileToggle.expanded ? 'Collapse expanded lines' : 'Expand all lines'}
          >
            {fullFileToggle.expanded ? <FoldVertical size={14} /> : <UnfoldVertical size={14} />}
          </button>
        )}
        <div className="flex items-center gap-2 text-xs">
          <span className="font-medium px-1 py-0.5 rounded text-github-accent bg-green-100/10">
            +{file.additions}
          </span>
          <span className="font-medium px-1 py-0.5 rounded text-github-danger bg-red-100/10">
            -{file.deletions}
          </span>
        </div>
        <button
          onClick={() => onToggleReviewed(file.path)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-200 ${
            isReviewed
              ? 'bg-github-accent text-white'
              : 'dark:bg-slate-600 dark:text-white dark:border-slate-500 dark:hover:bg-slate-500 dark:hover:border-slate-400 bg-github-bg-secondary text-github-text-primary border border-github-border hover:bg-github-bg-tertiary hover:border-github-text-muted'
          }`}
          title={isReviewed ? 'Mark as not reviewed' : 'Mark as reviewed'}
        >
          {isReviewed ? <Check size={14} /> : <Square size={14} />}
          Viewed
        </button>
      </div>
    </div>
  );
};

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { cleanSpeechText, splitIntoSentences } from '../utils/speechCleaner';
import PdfFloatingChatbot from '../components/PdfFloatingChatbot';

describe('speechCleaner utility', () => {
  it('strips HTML, JSON wrappers, cue timestamps, and metadata headers from speech text', () => {
    const dirty = [
      'WEBVTT',
      '00:00:01.000 --> 00:00:04.500',
      'Resource ID: 99',
      'Topic: Java Arrays',
      '<p>00:15 – An <strong>array</strong> stores elements of the same type.</p>',
      'Visit https://docs.oracle.com/javase/tutorial/ for details.',
    ].join('\n');

    const cleaned = cleanSpeechText(dirty);
    expect(cleaned).not.toContain('WEBVTT');
    expect(cleaned).not.toContain('-->');
    expect(cleaned).not.toContain('Resource ID');
    expect(cleaned).not.toContain('<strong>');
    expect(cleaned).not.toContain('00:15');
    expect(cleaned).not.toContain('https://');
    expect(cleaned).toContain('An array stores elements of the same type.');
  });

  it('splits cleaned paragraphs into readable sentences without leaving blank chunks', () => {
    const sentences = splitIntoSentences('Arrays have fixed size. Indexing begins at zero! What about loops?');
    expect(sentences).toEqual([
      'Arrays have fixed size.',
      'Indexing begins at zero!',
      'What about loops?',
    ]);
  });
});

describe('PdfFloatingChatbot component', () => {
  const baseProps = {
    resource: { id: 42, title: 'Handwritten Java Notes', subject: 'Java Programming', pageCount: 3, handwritten: true },
    pageNumber: 1,
    numPages: 3,
    open: false,
    onOpenChange: vi.fn(),
    minimised: false,
    onMinimisedChange: vi.fn(),
    expanded: false,
    onExpandedChange: vi.fn(),
    scopeMode: 'CURRENT_PAGE',
    onScopeModeChange: vi.fn(),
    targetLanguage: 'English',
    onTargetLanguageChange: vi.fn(),
    consentGranted: true,
    onGrantConsent: vi.fn(),
    selectedText: '',
    selectedImageDataUrl: '',
    onClearSelection: vi.fn(),
    messages: [
      {
        id: 'm1',
        role: 'ai',
        content: 'This page explains single-dimensional arrays in Java.',
        liveAi: true,
        modeLabel: 'Live AI PDF Assistant (Gemini)',
        citedPages: [1, 2],
        isHandwritingOcr: true,
        confidenceLabel: 'HIGH',
      },
    ],
    loading: false,
    error: '',
    pageTranscript: '1. Array stores multiple values.',
    translatedTranscript: '',
    onJumpToPage: vi.fn(),
    onSendAction: vi.fn(),
    onClearConversation: vi.fn(),
    onSpeakText: vi.fn(),
    onSaveToNotes: vi.fn().mockResolvedValue(true),
    onDownloadTranscript: vi.fn(),
  };

  it('renders a compact floating circular trigger button when closed and opens the PDF panel', () => {
    const onOpenChange = vi.fn();
    render(<PdfFloatingChatbot {...baseProps} onOpenChange={onOpenChange} />);

    const fab = screen.getByRole('button', { name: /ask ai about this pdf/i });
    expect(fab).toHaveClass('op-pdf-fab');
    fireEvent.click(fab);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('renders clickable Source Page citation pills and Transcript tab when open', () => {
    const onJumpToPage = vi.fn();
    const onDownloadTranscript = vi.fn();
    render(
      <PdfFloatingChatbot
        {...baseProps}
        open={true}
        onJumpToPage={onJumpToPage}
        onDownloadTranscript={onDownloadTranscript}
      />
    );

    expect(screen.getByText('Your PDF Study Assistant')).toBeInTheDocument();
    expect(screen.getByText('This page explains single-dimensional arrays in Java.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /convert handwriting to text/i })).toBeInTheDocument();

    const page2Citation = screen.getByRole('button', { name: /source: page 2/i });
    fireEvent.click(page2Citation);
    expect(onJumpToPage).toHaveBeenCalledWith(2);

    fireEvent.click(screen.getByRole('tab', { name: /^transcript$/i }));
    expect(screen.getByText('1. Array stores multiple values.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /download/i }));
    expect(onDownloadTranscript).toHaveBeenCalled();
  });
});

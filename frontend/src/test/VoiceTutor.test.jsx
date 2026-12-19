import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import VoiceModePanel from '../components/VoiceModePanel';
import PdfFloatingChatbot from '../components/PdfFloatingChatbot';
import VideoFloatingChatbot from '../components/VideoFloatingChatbot';
import { askVoiceTutor } from '../api/aiApi';

vi.mock('../api/aiApi', () => ({
  askVoiceTutor: vi.fn(),
}));

describe('Subject-Restricted Voice Tutor', () => {
  beforeEach(() => {
    askVoiceTutor.mockReset();
    window.speechSynthesis = {
      getVoices: () => [
        { lang: 'en-IN', voiceURI: 'en-in-1', name: 'English India' },
      ],
      speak: vi.fn((utt) => {
        setTimeout(() => utt.onend?.(), 10);
      }),
      cancel: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    window.SpeechSynthesisUtterance = function MockUtterance(text) {
      this.text = text;
      this.lang = 'en-IN';
      this.rate = 1;
    };
  });

  it('supports separate English input & Telugu output languages and displays honest unavailable voice notice', async () => {
    askVoiceTutor.mockResolvedValue({
      visualAnswer: 'జావాలో Array అనేది ఒకే డేటా రకం విలువలను వరుసగా నిల్వ చేస్తుంది. Source: Page 16',
      spokenAnswer: 'జావాలో Array అనేది ఒకే డేటా రకం విలువలను వరుసగా నిల్వ చేస్తుంది.',
      activeSubject: 'Java programming',
      onTopic: true,
      responseLanguage: 'Telugu',
      liveAi: true,
      modeLabel: 'Live Voice Tutor (gemini-3.1-flash-lite)',
      disclaimer: 'AI-generated explanation.',
      citedPages: [16],
    });

    const onExchangeComplete = vi.fn();
    let responseLang = 'Telugu';

    render(
      <VoiceModePanel
        activeSubjectLabel="Java programming"
        contextType="PDF"
        resourceId={10}
        pageNumber={16}
        responseLanguage={responseLang}
        onResponseLanguageChange={(v) => { responseLang = v; }}
        consentGranted={true}
        onExchangeComplete={onExchangeComplete}
        onCloseVoiceMode={vi.fn()}
      />
    );

    expect(screen.getByText(/Subject: Java programming/i)).toBeInTheDocument();
    expect(screen.getByText(/No native Telugu voice is installed/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Speak in/i), { target: { value: 'English' } });
    fireEvent.change(screen.getByPlaceholderText(/Ask Java programming question/i), {
      target: { value: 'Explain Java arrays in Telugu' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Ask$/i }));

    await waitFor(() => {
      expect(askVoiceTutor).toHaveBeenCalledWith(expect.objectContaining({
        resourceId: 10,
        pageNumber: 16,
        spokenLanguage: 'English',
        responseLanguage: 'Telugu',
        question: 'Explain Java arrays in Telugu',
      }));
      expect(onExchangeComplete).toHaveBeenCalled();
      expect(window.speechSynthesis.speak).toHaveBeenCalled();
    });
  });

  it('toggles Voice Mode from PdfFloatingChatbot and cleanly closes speech when closed', () => {
    render(
      <MemoryRouter>
        <PdfFloatingChatbot
          resource={{ id: 5, title: 'Java Notes', topic: 'Java Programming' }}
          pageNumber={1}
          numPages={50}
          open={true}
          onOpenChange={vi.fn()}
          minimised={false}
          onMinimisedChange={vi.fn()}
          expanded={false}
          onExpandedChange={vi.fn()}
          scopeMode="PAGE"
          onScopeModeChange={vi.fn()}
          targetLanguage="English"
          onTargetLanguageChange={vi.fn()}
          consentGranted={true}
          onGrantConsent={vi.fn()}
          selectedText=""
          selectedImageDataUrl={null}
          onClearSelection={vi.fn()}
          messages={[]}
          loading={false}
          error=""
          pageTranscript=""
          translatedTranscript=""
          onJumpToPage={vi.fn()}
          onSendAction={vi.fn()}
          onVoiceExchangeComplete={vi.fn()}
          onClearConversation={vi.fn()}
          onSpeakText={vi.fn()}
          onSaveToNotes={vi.fn()}
          onDownloadTranscript={vi.fn()}
        />
      </MemoryRouter>
    );

    const micToggle = screen.getByRole('button', { name: /Toggle Voice Tutor Mode/i });
    fireEvent.click(micToggle);
    expect(screen.getByLabelText(/Subject-Restricted Voice Tutor Mode/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /End voice & return to text/i }));
    expect(screen.queryByLabelText(/Subject-Restricted Voice Tutor Mode/i)).not.toBeInTheDocument();
    expect(window.speechSynthesis.cancel).toHaveBeenCalled();
  });

  it('pauses active video playback when microphone is pressed inside VideoFloatingChatbot', async () => {
    const onPauseVideo = vi.fn(() => true);
    render(
      <MemoryRouter>
        <VideoFloatingChatbot
          resource={{ id: 9, title: 'Java OOP 1', topic: 'Java Programming', chapterNumber: 5 }}
          currentTimeSeconds={95}
          open={true}
          onOpenChange={vi.fn()}
          minimised={false}
          onMinimisedChange={vi.fn()}
          targetLanguage="English"
          onTargetLanguageChange={vi.fn()}
          consentGranted={true}
          onGrantConsent={vi.fn()}
          selectedText=""
          onSelectedTextChange={vi.fn()}
          messages={[]}
          loading={false}
          error=""
          onSendAction={vi.fn()}
          onVoiceExchangeComplete={vi.fn()}
          onPauseVideo={onPauseVideo}
          onResumeVideo={vi.fn()}
          onClearConversation={vi.fn()}
          onSpeakText={vi.fn()}
          onSaveToNotes={vi.fn()}
        />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Toggle Voice Tutor Mode/i }));
    fireEvent.click(screen.getByRole('button', { name: /Tap to speak to Voice Tutor/i }));

    await waitFor(() => {
      expect(onPauseVideo).toHaveBeenCalled();
    });
  });
});

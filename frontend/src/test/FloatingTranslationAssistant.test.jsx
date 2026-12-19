import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as resourceApi from '../api/resourceApi';
import { TranslationAssistantProvider } from '../context/TranslationAssistantContext';
import FloatingTranslationAssistant from '../components/FloatingTranslationAssistant';
import TextSelectionMenu from '../components/TextSelectionMenu';
import * as AuthContext from '../context/AuthContext';

vi.mock('../api/aiApi');
vi.mock('../api/resourceApi');

function renderWithAuth(user, route = '/learner/resources/1') {
  vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
    isAuthenticated: Boolean(user),
    user,
  });

  return render(
    <MemoryRouter initialEntries={[route]}>
      <TranslationAssistantProvider>
        <div className="op-shell-main">
          <p id="study-text">An array in Java stores multiple elements using public class Demo.</p>
        </div>
        <TextSelectionMenu />
        <FloatingTranslationAssistant />
      </TranslationAssistantProvider>
    </MemoryRouter>
  );
}

describe('Floating AI Translation Assistant & Selection Menu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    resourceApi.getPreferences.mockResolvedValue({ preferredLanguage: 'Telugu' });
  });

  it('hides floating assistant for non-learner active roles', () => {
    renderWithAuth({ id: 2, role: 'CONTRIBUTOR', activeRole: 'CONTRIBUTOR', preferredLanguage: 'English' }, '/dashboard/contributor');
    expect(screen.queryByRole('button', { name: /open openpath ai translation assistant/i })).not.toBeInTheDocument();
  });

  it('opens panel for Learner, defaults to saved target language, swaps languages, and shows honest unconfigured key notice', async () => {
    aiApi.translateWithAi.mockResolvedValue({
      originalText: 'What is a variable?',
      detectedSourceLanguage: 'English',
      targetLanguage: 'Telugu',
      actionType: 'TRANSLATE',
      liveAi: false,
      aiConfigured: false,
      modeLabel: 'AI API key not configured',
      disclaimer: 'Live AI translation is unavailable because AI_API_KEY is not configured in the Spring Boot backend (.env).',
    });

    renderWithAuth({ id: 1, role: 'LEARNER', activeRole: 'LEARNER', preferredLanguage: 'Telugu' });

    const fab = screen.getByRole('button', { name: /open openpath ai translation assistant/i });
    fireEvent.click(fab);

    expect(screen.getByText('OpenPath AI')).toBeInTheDocument();
    expect(screen.getByText('Translation Assistant')).toBeInTheDocument();

    const targetSelect = screen.getByLabelText('Target language');
    expect(targetSelect.value).toBe('Telugu');

    // Verify swap from Auto-detect -> Telugu switches source to Telugu and target to English
    fireEvent.click(screen.getByRole('button', { name: /swap languages/i }));
    expect(screen.getByLabelText('Source language').value).toBe('Telugu');
    expect(screen.getByLabelText('Target language').value).toBe('English');

    // Switch back to Telugu and send text
    fireEvent.change(targetSelect, { target: { value: 'Telugu' } });
    fireEvent.change(screen.getByLabelText('Source language'), { target: { value: 'Auto' } });

    const textarea = screen.getByPlaceholderText(/paste text to translate/i);
    fireEvent.change(textarea, { target: { value: 'What is a variable?' } });
    fireEvent.click(screen.getByRole('button', { name: /send translation request/i }));

    await waitFor(() => {
      expect(screen.getByText('AI API key not configured')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    });
  });

  it('renders live response actions (Copy, Read aloud, Translate again, Change language, Explain simply)', async () => {
    aiApi.translateWithAi.mockResolvedValue({
      translatedOrExplainedText: 'Java లో array అంశాలను నిల్వ చేస్తుంది.',
      originalText: 'An array stores elements in Java.',
      detectedSourceLanguage: 'English',
      targetLanguage: 'Telugu',
      actionType: 'TRANSLATE',
      liveAi: true,
      aiConfigured: true,
      modeLabel: 'Live AI Translation (gemini-2.5-flash)',
      disclaimer: 'AI-generated and unverified. This translation is private to you and never alters approved OpenPath resources.',
    });

    renderWithAuth({ id: 1, role: 'LEARNER', activeRole: 'LEARNER', preferredLanguage: 'Telugu' });
    fireEvent.click(screen.getByRole('button', { name: /open openpath ai translation assistant/i }));

    fireEvent.change(screen.getByPlaceholderText(/paste text to translate/i), {
      target: { value: 'An array stores elements in Java.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send translation request/i }));

    await waitFor(() => {
      expect(screen.getByText(/Java లో array అంశాలను నిల్వ చేస్తుంది/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /copy/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /read aloud/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /translate again/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /change language/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /explain simply/i })).toBeInTheDocument();
    });
  });
});

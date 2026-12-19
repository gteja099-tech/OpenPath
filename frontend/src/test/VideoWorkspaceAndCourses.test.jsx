import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as resourceApi from '../api/resourceApi';
import CourseVideoWorkspace from '../components/CourseVideoWorkspace';
import VideoFloatingChatbot from '../components/VideoFloatingChatbot';
import * as AuthContext from '../context/AuthContext';
import { AccessibilityProvider } from '../context/AccessibilityContext';
import { TranslationAssistantProvider } from '../context/TranslationAssistantContext';

vi.mock('../api/aiApi');
vi.mock('../api/resourceApi');

describe('VideoFloatingChatbot component', () => {
  const baseProps = {
    resource: { id: 10, title: 'Python Loops Lecture', educatorName: 'CS50', chapterNumber: 3 },
    currentTimeSeconds: 750, // 12:30
    open: false,
    onOpenChange: vi.fn(),
    minimised: false,
    onMinimisedChange: vi.fn(),
    targetLanguage: 'Telugu',
    onTargetLanguageChange: vi.fn(),
    consentGranted: true,
    onGrantConsent: vi.fn(),
    selectedText: '',
    onSelectedTextChange: vi.fn(),
    messages: [],
    loading: false,
    error: '',
    onSendAction: vi.fn(),
    onClearConversation: vi.fn(),
    onSpeakText: vi.fn(),
    onSaveToNotes: vi.fn().mockResolvedValue(true),
  };

  it('shows 58px circular trigger when closed and opens video AI panel at live timestamp 12:30', () => {
    const onOpenChange = vi.fn();
    render(<VideoFloatingChatbot {...baseProps} onOpenChange={onOpenChange} />);

    const fab = screen.getByRole('button', { name: /ask ai about this lecture/i });
    expect(fab).toHaveClass('op-pdf-fab');
    fireEvent.click(fab);
    expect(onOpenChange).toHaveBeenCalledWith(true);

    render(<VideoFloatingChatbot {...baseProps} open={true} />);
    expect(screen.getByText(/Lecture Companion · 12:30/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /explain this timestamp/i })).toBeInTheDocument();
  });
});

describe('CourseVideoWorkspace integration view', () => {
  it('renders embedded video workspace, chapter curriculum, and 5 tabs without auto-redirecting externally', async () => {
    vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
      isAuthenticated: true,
      user: { id: 1, role: 'LEARNER', activeRole: 'LEARNER', preferredLanguage: 'Telugu' },
    });
    resourceApi.getPreferences.mockResolvedValue({ preferredLanguage: 'Telugu' });
    resourceApi.getVideoWorkspace.mockResolvedValue({
      courseTitle: 'Complete Python Programming Course',
      learningPathId: 2,
      notesResourceId: 50,
      notesResourceTitle: 'Complete Python Programming Notes',
      notesPageCount: 50,
      progressPercentage: 25,
      previousLectureId: null,
      nextLectureId: 11,
      watchProgress: { lastPositionSeconds: 90, durationSeconds: 600, manuallyCompleted: false },
      curriculum: [
        {
          resourceId: 10,
          title: 'Python Loops Lecture',
          chapterNumber: 3,
          chapterTitle: 'Loops & Pattern Programs',
          educatorName: 'CS50',
          language: 'English',
          estimatedDurationMinutes: 35,
          pdfPageStart: 11,
          pdfPageEnd: 15,
          completed: false,
          lastPositionSeconds: 90,
          durationSeconds: 600,
        },
        {
          resourceId: 11,
          title: 'Strings & Slicing',
          chapterNumber: 4,
          chapterTitle: 'Strings',
          educatorName: 'Corey Schafer',
          language: 'English',
          estimatedDurationMinutes: 20,
          pdfPageStart: 16,
          pdfPageEnd: 20,
          completed: false,
          lastPositionSeconds: 0,
          durationSeconds: 0,
        },
      ],
      chapterNotesPages: [
        { pageNumber: 11, extractedText: 'The for loop iterates over range(start, stop).' },
      ],
    });
    aiApi.getPersonalNotes.mockResolvedValue([]);

    render(
      <MemoryRouter>
        <AccessibilityProvider>
          <TranslationAssistantProvider>
            <CourseVideoWorkspace
              resource={{
                id: 10,
                title: 'Python Loops Lecture',
                description: 'Learn for and while loops.',
                resourceUrl: 'https://www.youtube.com/watch?v=-7xg8pGcP6w',
                educatorName: 'CS50',
                chapterNumber: 3,
                chapterTitle: 'Loops & Pattern Programs',
                pdfPageStart: 11,
                pdfPageEnd: 15,
                estimatedDurationMinutes: 35,
              }}
            />
          </TranslationAssistantProvider>
        </AccessibilityProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Course Curriculum')).toBeInTheDocument();
    });

    expect(screen.getByText('Resumed from 1:30')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /mark as completed/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /handwritten notes/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /handwritten notes/i }));
    expect(screen.getByText(/The for loop iterates over range/i)).toBeInTheDocument();
  });
});

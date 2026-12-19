import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  formatSecondsLabel,
  getYouTubeVideoId,
  parseTimeToSeconds,
  parseTranscriptSegments,
} from '../utils/transcriptParser';
import VideoTranscriptPlayer from '../components/VideoTranscriptPlayer';

describe('Phase 1 Transcript & Video Helpers', () => {
  it('parses WebVTT cues with timestamps accurately', () => {
    const vtt = [
      'WEBVTT',
      '',
      '00:00.000 --> 00:30.000',
      'Introduction to Java arrays',
      '',
      '00:30.000 --> 01:15.000',
      'Declaring and accessing array elements',
    ].join('\n');

    const parsed = parseTranscriptSegments(vtt, 'VTT');
    expect(parsed.hasTimestamps).toBe(true);
    expect(parsed.segments).toHaveLength(2);
    expect(parsed.segments[0].timestampLabel).toBe('00:00');
    expect(parsed.segments[1].startSeconds).toBe(30);
    expect(parsed.segments[1].text).toContain('array elements');
  });

  it('parses plain timestamped TXT transcripts and detects YouTube video IDs', () => {
    const txt = '00:00 - Intro\n01:15 - Arrays in depth';
    const parsed = parseTranscriptSegments(txt, 'TXT');
    expect(parsed.hasTimestamps).toBe(true);
    expect(parsed.segments[1].startSeconds).toBe(75);
    expect(formatSecondsLabel(75)).toBe('01:15');
    expect(parseTimeToSeconds('01:02:03')).toBe(3723);
    expect(getYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(getYouTubeVideoId('https://www.youtube.com/watch?v=abc123XYZ')).toBe('abc123XYZ');
  });
});

describe('VideoTranscriptPlayer interactive controls', () => {
  it('searches transcript segments, toggles visibility, and switches low-bandwidth mode', () => {
    const resource = {
      id: 99,
      title: 'Java Arrays Tutorial',
      format: 'VIDEO',
      language: 'English',
      resourceUrl: 'https://example.org/videos/java-arrays.mp4',
      hasTranscript: true,
      hasCaptions: true,
      lowBandwidthFriendly: true,
    };
    const transcripts = [
      {
        id: 1,
        language: 'English',
        fileFormat: 'TXT',
        sourceType: 'UPLOADED_CONTENT',
        content: '00:00 - Welcome to OpenPath\n00:30 - Declaring arrays in Java\n01:10 - Accessing elements by index',
      },
    ];
    const captions = [
      {
        id: 2,
        language: 'English',
        fileFormat: 'VTT',
        sourceType: 'UPLOADED_CONTENT',
        content: 'WEBVTT\n\n00:00.000 --> 00:25.000\nWelcome to OpenPath',
      },
    ];

    render(
      <VideoTranscriptPlayer
        resource={resource}
        transcripts={transcripts}
        captions={captions}
      />
    );

    const searchInput = screen.getByLabelText(/search inside transcript/i);
    fireEvent.change(searchInput, { target: { value: 'arrays' } });
    expect(screen.getByText('1 of 1')).toBeInTheDocument();

    const lowBwToggle = screen.getByLabelText(/low-bandwidth transcript-only mode/i);
    fireEvent.click(lowBwToggle);
    expect(screen.getByText(/low-bandwidth mode active/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /hide transcript/i }));
    expect(screen.queryByLabelText(/search inside transcript/i)).not.toBeInTheDocument();
  });
});

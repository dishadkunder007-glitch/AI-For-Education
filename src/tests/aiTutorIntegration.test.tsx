import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { AppProvider } from '../context/AppContext';
import { AiTutorStudio } from '../pages/AiTutorStudio';
import { FloatingAiAssistant } from '../components/FloatingAiAssistant';
import { SCHOOL_SUBJECTS } from '../data/curriculumData';
import {
  getBrowserSpeechRecognitionCtor,
  getSpeechLocaleForLanguage,
  getUnsupportedVoiceRecognitionMessage,
  isSpeechSynthesisAvailable,
  mapVoiceRecognitionError,
  resolveTutorLanguage,
} from '../utils/aiTutorSupport';

test('1. resolveTutorLanguage supports English and Kannada and falls back gracefully for unsupported languages', () => {
  const en = resolveTutorLanguage('English');
  assert.equal(en.language, 'English');
  assert.equal(en.speechLocale, 'en-IN');
  assert.equal(en.fallbackApplied, false);

  const kn = resolveTutorLanguage('Kannada');
  assert.equal(kn.language, 'Kannada');
  assert.equal(kn.speechLocale, 'kn-IN');
  assert.equal(kn.fallbackApplied, false);

  const knShort = resolveTutorLanguage('kn-IN');
  assert.equal(knShort.language, 'Kannada');
  assert.equal(knShort.fallbackApplied, false);

  const unsupported = resolveTutorLanguage('French');
  assert.equal(unsupported.language, 'English');
  assert.equal(unsupported.speechLocale, 'en-IN');
  assert.equal(unsupported.fallbackApplied, true);
  assert.equal(unsupported.requestedLanguage, 'French');
});

test('2. Voice helper maps browser capability and microphone permission errors cleanly', () => {
  assert.equal(getBrowserSpeechRecognitionCtor(undefined), null);
  assert.equal(getBrowserSpeechRecognitionCtor({}), null);
  assert.equal(isSpeechSynthesisAvailable(undefined), false);
  assert.equal(getSpeechLocaleForLanguage('Kannada'), 'kn-IN');
  assert.equal(getSpeechLocaleForLanguage('English'), 'en-IN');

  const deniedEn = mapVoiceRecognitionError('not-allowed', 'English');
  assert.ok(deniedEn.includes('Microphone permission denied'));

  const deniedKn = mapVoiceRecognitionError('service-not-allowed', 'Kannada');
  assert.ok(deniedKn.includes('ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ'));

  const missingMic = mapVoiceRecognitionError('audio-capture', 'English');
  assert.ok(missingMic.includes('No working microphone'));

  const unsupportedBrowser = getUnsupportedVoiceRecognitionMessage('Kannada');
  assert.ok(unsupportedBrowser.includes('not supported'));
});

test('3. AiTutorStudio renders workspace, EN/KN controls, voice input button, academic context, and no duplicate floating tutor', () => {
  const html = renderToStaticMarkup(
    React.createElement(
      AppProvider,
      null,
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/student-dashboard/ai-tutor'] },
        React.createElement(AiTutorStudio)
      )
    )
  );

  assert.ok(html.includes('AI Tutor Studio'));
  assert.ok(html.includes('Ask your tutor'));
  assert.ok(html.includes('Explain a concept'));
  assert.ok(html.includes('Practice questions'));
  assert.ok(html.includes('Chapter summary'));
  assert.ok(html.includes('English'));
  assert.ok(html.includes('ಕನ್ನಡ'));
  assert.ok(html.includes('Start voice input'));
  assert.ok(html.includes('Class 8'));
  assert.ok(!html.includes('Open Floating AI Learning Assistant'));
});

test('4. Existing FloatingAiAssistant stays preserved for dashboards', () => {
  const html = renderToStaticMarkup(
    React.createElement(
      AppProvider,
      null,
      React.createElement(FloatingAiAssistant, {
        studentLevelLabel: 'Class 8 • CBSE',
        subjects: SCHOOL_SUBJECTS,
      })
    )
  );

  assert.ok(html.includes('Open Floating AI Learning Assistant'));
});
